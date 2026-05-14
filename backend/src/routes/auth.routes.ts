/* Copyright (c) 2026 Hemang Parmar */
import { Router } from "express";
import * as ctrl from "../controllers/auth.controller.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { strictAuthLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();

router.post("/register", strictAuthLimiter, asyncHandler(ctrl.register));
router.post("/login", strictAuthLimiter, asyncHandler(ctrl.login));
router.post("/refresh", asyncHandler(ctrl.refresh));
router.post("/logout", asyncHandler(ctrl.logout));

export default router;
