/* Copyright (c) 2026 Hemang Parmar */
import "dotenv/config";

function required(name: string, fallback?: string): string {
  const val = process.env[name] ?? fallback;
  if (!val) throw new Error(`Missing required env var: ${name}`);
  return val;
}

export const config = {
  env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  appUrl: process.env.APP_URL ?? "http://localhost:5173",
  apiUrl: process.env.API_URL ?? "http://localhost:4000",
  jwt: {
    accessSecret: required("JWT_ACCESS_SECRET", "dev-access-secret-change-me"),
    refreshSecret: required("JWT_REFRESH_SECRET", "dev-refresh-secret-change-me"),
    accessTtl: process.env.JWT_ACCESS_TTL ?? "15m",
    refreshTtl: process.env.JWT_REFRESH_TTL ?? "30d"
  },
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
  db: { url: required("DATABASE_URL", "postgres://hiretrack:hiretrack@postgres:5432/hiretrack") },
  redis: { url: required("REDIS_URL", "redis://redis:6379") },
  ai: {
    apiKey: process.env.AI_ENGINE_API_KEY ?? "",
    baseUrl: process.env.AI_ENGINE_BASE_URL ?? "",
    model: process.env.AI_ENGINE_MODEL ?? ""
  },
  aws: {
    region: process.env.AWS_REGION ?? "us-east-1",
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
    s3Bucket: process.env.S3_BUCKET ?? "hiretrack-uploads",
    sesFromEmail: process.env.SES_FROM_EMAIL ?? "no-reply@hiretrack.app",
    cloudwatchLogGroup: process.env.CLOUDWATCH_LOG_GROUP ?? "/hiretrack/backend"
  }
} as const;

export const isAwsConfigured = (): boolean =>
  Boolean(config.aws.accessKeyId && config.aws.secretAccessKey);
