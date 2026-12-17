// Offline answers, used when the AI service is not configured or unavailable.
const DISCLAIMER =
  "\n\nThis is general information. For advice about your own health, please talk to a doctor or your local blood centre.";

const TOPICS = [
  // Most specific topics first: the first match wins.
  {
    keys: ["how often", "interval", "again", "frequen", "gap", "months"],
    answer:
      "Whole blood can usually be donated every 3–4 months (about 90 days for men and 120 days for women). Platelet donors may give more often under medical supervision.",
  },
  {
    keys: ["eligib", "who can", "can i donate", "how old", "years old", "weight", "qualif"],
    answer:
      "Most healthy adults can donate blood. Common guidelines in Bangladesh: you are 18–60 years old, weigh at least 50 kg, have a haemoglobin level of about 12.5 g/dL or more, and feel well on the day. A short health check at the blood centre confirms it.",
  },
  {
    keys: ["prepar", "before", "eat", "night before", "drink"],
    answer:
      "Before donating: sleep well, eat a healthy meal 2–3 hours before (avoid very fatty food), drink extra water, bring a photo ID, and wear a shirt with sleeves that roll up easily.",
  },
  {
    keys: ["after", "aftercare", "recover", "dizzy", "rest"],
    answer:
      "After donating: rest for 10–15 minutes and have the snack offered, drink plenty of fluids for 24 hours, avoid heavy lifting or hard exercise for the day, and keep the bandage on for a few hours. If you feel dizzy, lie down and raise your feet.",
  },
  {
    keys: ["process", "how long", "steps", "what happens", "procedure"],
    answer:
      "The donation takes about 45–60 minutes in total: registration, a short health check (pulse, blood pressure, haemoglobin), then the draw itself, which takes only 8–12 minutes for about 450 ml, followed by a short rest and refreshments.",
  },
  {
    keys: ["blood group", "blood type", "universal", "o-", "ab+", "compatib"],
    answer:
      "O‑negative red cells can be given to almost anyone, so O‑ donors are called universal donors. AB‑positive patients can receive red cells from any group, so they are universal recipients. Matching is always checked by the hospital before a transfusion.",
  },
  {
    keys: ["tattoo", "piercing", "medicine", "medication", "pregnan", "diabetes", "pressure", "malaria", "covid", "sick", "cold", "fever"],
    answer:
      "Some conditions mean waiting before you donate, for example a recent tattoo or piercing (often 6–12 months), fever or infection, pregnancy, or certain medicines. Controlled conditions like blood pressure may be fine. The doctor at the blood centre will decide for your case.",
  },
  {
    keys: ["safe", "hurt", "pain", "risk", "infection"],
    answer:
      "Donating blood is safe. A new, sterile needle is used for every donor and thrown away afterwards, so you cannot catch an infection from donating. Most people feel only a quick pinch.",
  },
  {
    keys: ["request", "lifedrop", "website", "app", "register", "find donor", "search"],
    answer:
      "On Lifedrop you can register as a donor, search donors by blood group and location on the Search page, browse open requests on the Donation Requests page, and create a request for a patient from your dashboard.",
  },
];

export function offlineAnswer(question = "") {
  const q = question.toLowerCase();
  const topic = TOPICS.find((t) => t.keys.some((k) => q.includes(k)));
  if (topic) return topic.answer + DISCLAIMER;
  return (
    "I can help with blood donation basics: who can donate, how to prepare, what happens during donation, aftercare, and how often you can give. What would you like to know?" +
    DISCLAIMER
  );
}
