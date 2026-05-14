/* Copyright (c) 2026 Hemang Parmar */
import { Router } from "express";
import * as ctrl from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { upload } from "../middleware/upload.middleware.js";

const router = Router();
router.use(requireAuth);

router.get("/profile", asyncHandler(ctrl.getProfile));
router.put("/profile", asyncHandler(ctrl.updateProfile));
router.post("/avatar", upload.single("avatar"), asyncHandler(ctrl.uploadAvatar));
router.delete("/account", asyncHandler(ctrl.deleteAccount));

export default router;
