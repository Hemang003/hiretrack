/* Copyright (c) 2026 Hemang Parmar */
import { api } from "./client";
import type { Application, ApplicationStatus } from "../types";

export interface AppListFilters {
  status?: ApplicationStatus;
  company?: string;
  tag?: string;
  from?: string;
  to?: string;
}

export const applicationsApi = {
  list: (filters: AppListFilters = {}) =>
    api.get<Application[]>("/applications", { params: filters }),
  get: (id: string) => api.get<Application>(`/applications/${id}`),
  create: (data: Partial<Application>) => api.post<Application>("/applications", data),
  update: (id: string, data: Partial<Application>) =>
    api.put<Application>(`/applications/${id}`, data),
  remove: (id: string) => api.delete<{ ok: true }>(`/applications/${id}`),
  setStatus: (id: string, status: ApplicationStatus) =>
    api.patch<Application>(`/applications/${id}/status`, { status })
};
