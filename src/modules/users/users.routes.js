import { Router } from "express";
import { allowRoles, verifyToken } from "../../middlewares/auth.js";
import {
  getMe,
  listUsers,
  searchDonors,
  updateMe,
  updateUserRole,
  updateUserStatus,
} from "./users.controller.js";

const router = Router();

router.get("/donors/search", searchDonors);

router.get("/users/me", verifyToken, getMe);
router.patch("/users/me", verifyToken, updateMe);

router.get("/users", verifyToken, allowRoles("admin"), listUsers);
router.patch("/users/:id/status", verifyToken, allowRoles("admin"), updateUserStatus);
router.patch("/users/:id/role", verifyToken, allowRoles("admin"), updateUserRole);

export default router;
