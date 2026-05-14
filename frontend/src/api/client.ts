/* Copyright (c) 2026 Hemang Parmar */
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

const ACCESS_KEY = "hiretrack.accessToken";
const REFRESH_KEY = "hiretrack.refreshToken";

export const tokenStore = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }
};

export const api = axios.create({
  baseURL: `${baseURL}/api`,
  timeout: 30_000
});

api.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  const token = tokenStore.access;
  if (token) cfg.headers.set("Authorization", `Bearer ${token}`);
  return cfg;
});

let refreshing: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) return null;
  try {
    const res = await axios.post(`${baseURL}/api/auth/refresh`, { refreshToken });
    tokenStore.set(res.data.accessToken, res.data.refreshToken);
    return res.data.accessToken;
  } catch {
    tokenStore.clear();
    return null;
  }
}

api.interceptors.response.use(
  (r) => r,
  async (err: AxiosError) => {
    const original = err.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (err.response?.status === 401 && !original._retry && tokenStore.refresh) {
      original._retry = true;
      refreshing = refreshing ?? tryRefresh();
      const newToken = await refreshing;
      refreshing = null;
      if (newToken) {
        original.headers.set("Authorization", `Bearer ${newToken}`);
        return api(original);
      }
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const apiBaseUrl = baseURL;
