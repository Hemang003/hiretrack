# syntax=docker/dockerfile:1.6
# Copyright (c) 2026 Hemang Parmar — HireTrack backend image

# -------- base --------
FROM node:20-alpine AS base
WORKDIR /app
ENV NODE_ENV=development
RUN apk add --no-cache tini
COPY package.json package-lock.json* ./
RUN npm install --include=dev || npm install

# -------- dev --------
FROM base AS dev
COPY . .
ENTRYPOINT ["/sbin/tini","--"]
CMD ["npm","run","dev"]

# -------- builder --------
FROM base AS builder
COPY . .
RUN npm run build

# -------- prod --------
FROM node:20-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache tini
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/db/migrations ./dist/db/migrations
COPY --from=builder /app/src/prompts ./dist/prompts
EXPOSE 4000
ENTRYPOINT ["/sbin/tini","--"]
CMD ["node","dist/server.js"]
