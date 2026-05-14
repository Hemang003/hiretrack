/* Copyright (c) 2026 Hemang Parmar */
import { Router } from "express";
import * as ctrl from "../controllers/documents.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { upload as uploadMw } from "../middleware/upload.middleware.js";

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(ctrl.list));
router.post("/upload", uploadMw.single("file"), asyncHandler(ctrl.upload));
router.delete("/:id", asyncHandler(ctrl.remove));
router.get("/:id/download", asyncHandler(ctrl.download));

export default router;
