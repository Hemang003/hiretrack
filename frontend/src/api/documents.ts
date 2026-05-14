/* Copyright (c) 2026 Hemang Parmar */
import { api } from "./client";
import type { Document } from "../types";

export const documentsApi = {
  list: () => api.get<Document[]>("/documents"),
  upload: (file: File, name: string, type: Document["type"]) => {
    const form = new FormData();
    form.append("file", file);
    form.append("name", name);
    form.append("type", type);
    return api.post<Document>("/documents/upload", form, {
      headers: { "Content-Type": "multipart/form-data" }
    });
  },
  remove: (id: string) => api.delete<{ ok: true }>(`/documents/${id}`),
  downloadUrl: (id: string) => api.get<{ url: string; name: string }>(`/documents/${id}/download`)
};
