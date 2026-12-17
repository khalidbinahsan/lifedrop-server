import "dotenv/config";

const required = ["MONGODB_URI", "CLIENT_URL"];
for (const key of required) {
  if (!process.env[key]) {
    console.warn(`[env] Missing environment variable: ${key}`);
  }
}

// CLIENT_URL may hold several comma-separated origins (e.g. local + production).
const clientOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  dbName: process.env.DB_NAME || "lifedrop",
  clientOrigins,
  // Where Better Auth (inside the Next.js app) publishes its public keys.
  jwksUrl: process.env.JWKS_URL || `${clientOrigins[0]}/api/auth/jwks`,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  chatModel: process.env.CHAT_MODEL || "claude-opus-5-5",
};
