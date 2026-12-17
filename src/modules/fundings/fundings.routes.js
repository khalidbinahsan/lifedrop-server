import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.js";
import { createPaymentIntent, listFundings, saveFunding } from "./fundings.controller.js";

const router = Router();

router.post("/payments/create-intent", verifyToken, createPaymentIntent);
router.get("/fundings", verifyToken, listFundings);
router.post("/fundings", verifyToken, saveFunding);

export default router;
