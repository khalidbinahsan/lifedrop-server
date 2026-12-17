import Anthropic from "@anthropic-ai/sdk";
import { env } from "../../config/env.js";
import { HttpError } from "../../utils/http.js";
import { offlineAnswer } from "./knowledge.js";

const SYSTEM_PROMPT = `You are "Drop", the assistant on Lifedrop, a blood donation platform for Bangladesh.
Answer questions about blood donation: donor eligibility, preparation, the donation process, aftercare, blood groups and compatibility, and how to use Lifedrop (register, search donors by blood group/district/upazila, browse and create donation requests, give funds).
Write short, friendly answers in plain language: two to five sentences, or a short list when steps help. Answer in the language the user writes in.
You give general information only. When a question is about the user's own health, medicines, or a medical condition, say that they should ask a doctor or their local blood centre.
In an emergency, tell the user to contact the nearest hospital or call 999.
If a question is unrelated to blood donation or health, politely steer back to blood donation.`;

let client;
function getClient() {
  client ??= new Anthropic({ apiKey: env.anthropicApiKey });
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

  if (!env.anthropicApiKey) {
    return res.json({ reply: offlineAnswer(question), source: "offline" });
  }

  try {
    const response = await getClient().beta.messages.create({
      model: env.chatModel,
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") {
      return res.json({ reply: offlineAnswer(question), source: "offline" });
    }
    const reply = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();
    res.json({ reply: reply || offlineAnswer(question), source: "ai" });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.warn("[chat] rate limited");
    } else if (err instanceof Anthropic.APIError) {
      console.error("[chat] API error:", err.status, err.message);
    } else {
      console.error("[chat] unexpected error:", err);
    }
    res.json({ reply: offlineAnswer(question), source: "offline" });
  }
}
