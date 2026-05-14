/* Copyright (c) 2026 Hemang Parmar */
import { api } from "./client";
import type { ActivityEntry, DashboardStats } from "../types";

export const dashboardApi = {
  stats: () => api.get<DashboardStats>("/dashboard/stats"),
  activity: () => api.get<ActivityEntry[]>("/dashboard/activity")
};
