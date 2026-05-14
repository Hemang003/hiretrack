# syntax=docker/dockerfile:1.6
# Copyright (c) 2026 Hemang Parmar — HireTrack frontend image

# -------- base --------
FROM node:20-alpine AS base
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --include=dev || npm install

# -------- dev --------
FROM base AS dev
COPY . .
EXPOSE 5173
CMD ["npm","run","dev"]

# -------- builder --------
FROM base AS builder
COPY . .
ARG VITE_API_URL=http://localhost:4000
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# -------- prod (static files via nginx) --------
FROM nginx:1.27-alpine AS prod
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
