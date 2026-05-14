/* Copyright (c) 2026 Hemang Parmar */
import { api } from "./client";
import type { User } from "../types";

export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post<{ user: User; accessToken: string; refreshToken: string }>("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post<{ user: User; accessToken: string; refreshToken: string }>("/auth/login", data),
  logout: (refreshToken: string) => api.post("/auth/logout", { refreshToken }),
  profile: () => api.get<User>("/user/profile"),
  updateProfile: (data: Partial<User> & { emailNotifications?: boolean }) =>
    api.put<{ ok: true }>("/user/profile", data),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("avatar", file);
    return api.post<{ key: string; url: string }>("/user/avatar", form, {
      headers: { "Content-Type": "multipart/form-data" }
    });
  }
};
