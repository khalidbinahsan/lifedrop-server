import Stripe from "stripe";
import { collections } from "../../config/db.js";
import { env } from "../../config/env.js";
import { HttpError, getPagination, paged } from "../../utils/http.js";

let stripe;
function getStripe() {
  if (!env.stripeSecretKey) throw new HttpError(503, "Payments are not configured");
  stripe ??= new Stripe(env.stripeSecretKey);
  return stripe;
}

/** Creates a Stripe PaymentIntent. Amount arrives in whole dollars. */
export async function createPaymentIntent(req, res) {
  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount < 1 || amount > 10000) {
    throw new HttpError(400, "Amount must be between $1 and $10,000");
  }
  const intent = await getStripe().paymentIntents.create({
    amount: Math.round(amount * 100),
    currency: "usd",
    automatic_payment_methods: { enabled: true },
    metadata: { email: req.user.email, name: req.user.name },
    description: "Lifedrop community fund",
  });
  res.json({ clientSecret: intent.client_secret });
}

/** Records a fund after checking with Stripe that the payment succeeded. */
export async function saveFunding(req, res) {
  const paymentIntentId = req.body?.paymentIntentId;
  if (typeof paymentIntentId !== "string" || !paymentIntentId.startsWith("pi_")) {
    throw new HttpError(400, "Invalid payment id");
  }
  const intent = await getStripe().paymentIntents.retrieve(paymentIntentId);
  if (intent.status !== "succeeded") throw new HttpError(400, "Payment has not succeeded");
  if (intent.metadata?.email !== req.user.email) throw new HttpError(403, "Payment belongs to another user");

  const fundings = await collections.fundings();
  const doc = {
    paymentIntentId,
    userName: req.user.name,
    userEmail: req.user.email,
    userImage: req.user.image || "",
    amount: intent.amount_received / 100,
    currency: intent.currency,
    createdAt: new Date(intent.created * 1000),
  };
  // Upsert keeps the call idempotent if the client retries.
  await fundings.updateOne({ paymentIntentId }, { $setOnInsert: doc }, { upsert: true });
  res.status(201).json(doc);
}

export async function listFundings(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const fundings = await collections.fundings();
  const [items, total, sum] = await Promise.all([
    fundings
      .find({}, { projection: { paymentIntentId: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    fundings.countDocuments(),
    fundings.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]).toArray(),
  ]);
  res.json({ ...paged(items, total, { page, limit }), totalAmount: sum[0]?.total || 0 });
}
