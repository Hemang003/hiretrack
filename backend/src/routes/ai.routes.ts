/* Copyright (c) 2026 Hemang Parmar */
import { Router } from "express";
import * as ctrl from "../controllers/ai.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { aiLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();
router.use(requireAuth);
router.use(aiLimiter);

router.post("/match", asyncHandler(ctrl.match));
router.post("/cover-letter", asyncHandler(ctrl.coverLetter));
router.post("/interview-prep", asyncHandler(ctrl.interviewPrep));
router.post("/practice-answer", asyncHandler(ctrl.savePracticeAnswer));
router.get("/analyses", asyncHandler(ctrl.getAnalyses));

export default router;
