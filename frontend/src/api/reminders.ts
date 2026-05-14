/* Copyright (c) 2026 Hemang Parmar */
import { api } from "./client";
import type { Reminder } from "../types";

export const remindersApi = {
  list: () => api.get<Reminder[]>("/reminders"),
  create: (data: { applicationId?: string | null; dueDate: string; note?: string }) =>
    api.post<Reminder>("/reminders", data),
  update: (id: string, data: Partial<{ dueDate: string; note: string }>) =>
    api.put<Reminder>(`/reminders/${id}`, data),
  remove: (id: string) => api.delete<{ ok: true }>(`/reminders/${id}`)
};
