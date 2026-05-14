/* Copyright (c) 2026 Hemang Parmar */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true, watch: { usePolling: true } }
});
