import { Router } from "express";
import { chat } from "./chat.controller.js";

const router = Router();

router.post("/chat", chat);

export default router;
