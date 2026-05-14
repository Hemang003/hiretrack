/* Copyright (c) 2026 Hemang Parmar */
import { Router } from "express";
import * as ctrl from "../controllers/dashboard.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get("/stats", asyncHandler(ctrl.stats));
router.get("/activity", asyncHandler(ctrl.activity));

export default router;
