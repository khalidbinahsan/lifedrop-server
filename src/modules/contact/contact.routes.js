import { Router } from "express";
import { collections } from "../../config/db.js";
import { HttpError, pickString } from "../../utils/http.js";

const router = Router();

router.post("/contact", async (req, res) => {
  const name = pickString(req.body?.name, 80);
  const email = pickString(req.body?.email, 120);
  const message = pickString(req.body?.message, 2000);
  if (!name || !message || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new HttpError(400, "Please provide your name, a valid email and a message");
  }
  const col = await collections.messages();
  await col.insertOne({ name, email, message, createdAt: new Date() });
  res.status(201).json({ ok: true });
});

export default router;
