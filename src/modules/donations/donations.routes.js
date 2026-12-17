import { Router } from "express";
import { allowRoles, requireActive, verifyToken } from "../../middlewares/auth.js";
import {
  createRequest,
  deleteRequest,
  donate,
  getRequest,
  listAll,
  listMine,
  listPending,
  updateRequest,
  updateStatus,
} from "./donations.controller.js";

const router = Router();

router.get("/donation-requests/public", listPending);

router.get("/donation-requests/mine", verifyToken, listMine);
router.get("/donation-requests", verifyToken, allowRoles("admin", "volunteer"), listAll);
router.post("/donation-requests", verifyToken, requireActive, createRequest);

router.get("/donation-requests/:id", verifyToken, getRequest);
router.put("/donation-requests/:id", verifyToken, updateRequest);
router.delete("/donation-requests/:id", verifyToken, deleteRequest);
router.patch("/donation-requests/:id/status", verifyToken, updateStatus);
router.patch("/donation-requests/:id/donate", verifyToken, requireActive, donate);

export default router;
