import Groq from "groq-sdk";
import { env } from "../../config/env.js";
import { HttpError } from "../../utils/http.js";
import { offlineAnswer } from "./knowledge.js";

const SYSTEM_PROMPT = `You are "Drop", the assistant on Lifedrop, a blood donation platform for Bangladesh.
Answer questions about blood donation: donor eligibility, preparation, the donation process, aftercare, blood groups and compatibility, and how to use Lifedrop (register, search donors by blood group/district/upazila, browse and create donation requests, give funds).
Write short, friendly answers in plain language: two to five sentences, or a short list when steps help. Reply in English. Only if the user writes in Bangla (Bengali script), reply in Bangla.
You give general information only. When a question is about the user's own health, medicines, or a medical condition, say that they should ask a doctor or their local blood centre.
In an emergency, tell the user to contact the nearest hospital or call 999.
If a question is unrelated to blood donation or health, politely steer back to blood donation.`;

let client;
function getClient() {
  client ??= new Groq({ apiKey: env.groqApiKey });
  return client;
}

/** Keeps the last turns, starting with a user message, text only. */
function cleanHistory(raw) {
  if (!Array.isArray(raw)) throw new HttpError(400, "messages must be an array");
  const messages = raw
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1000) }))
    .filter((m) => m.content)
    .slice(-10);
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages.at(-1).role !== "user") {
    throw new HttpError(400, "The last message must come from the user");
  }
  return messages;
}

export async function chat(req, res) {
  const messages = cleanHistory(req.body?.messages);
  const question = messages.at(-1).content;

  if (!env.groqApiKey) {
    return res.json({ reply: offlineAnswer(question), source: "offline" });
  }

  try {
    const completion = await getClient().chat.completions.create({
      model: env.chatModel,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_completion_tokens: 1500,
      reasoning_effort: "low",
      include_reasoning: false,
      temperature: 0.4,
    });
    const reply = completion.choices[0]?.message?.content?.trim();
    res.json({ reply: reply || offlineAnswer(question), source: "ai" });
  } catch (err) {
    if (err instanceof Groq.RateLimitError) {
      console.warn("[chat] rate limited");
    } else if (err instanceof Groq.APIError) {
      console.error("[chat] API error:", err.status, err.message);
    } else {
      console.error("[chat] unexpected error:", err);
    }
    res.json({ reply: offlineAnswer(question), source: "offline" });
  }
}
