import { Router } from "express";
import { allowRoles, verifyToken } from "../../middlewares/auth.js";
import { dashboardStats, publicStats } from "./stats.controller.js";

const router = Router();

router.get("/stats/public", publicStats);
router.get("/stats/dashboard", verifyToken, allowRoles("admin", "volunteer"), dashboardStats);

export default router;
