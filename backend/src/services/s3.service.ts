/* Copyright (c) 2026 Hemang Parmar */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuid } from "uuid";
import { config, isAwsConfigured } from "../config.js";
import { logger } from "./logger.service.js";

const client = new S3Client({
  region: config.aws.region,
  credentials: isAwsConfigured()
    ? { accessKeyId: config.aws.accessKeyId, secretAccessKey: config.aws.secretAccessKey }
    : undefined
});

export interface UploadInput {
  userId: string;
  folder: "resumes" | "avatars" | "documents" | "exports";
  filename: string;
  contentType: string;
  body: Buffer;
}

export async function uploadFile(input: UploadInput): Promise<{ key: string }> {
  const key = `${input.folder}/${input.userId}/${uuid()}-${sanitize(input.filename)}`;
  if (!isAwsConfigured()) {
    logger.warn("hiretrack.s3.unconfigured_upload_skipped", { key });
    return { key };
  }
  await client.send(
    new PutObjectCommand({
      Bucket: config.aws.s3Bucket,
      Key: key,
      Body: input.body,
      ContentType: input.contentType,
      ServerSideEncryption: "AES256"
    })
  );
  logger.info("hiretrack.s3.uploaded", { key, size: input.body.length });
  return { key };
}

export async function presignedGetUrl(key: string, expiresIn = 900): Promise<string> {
  if (!isAwsConfigured()) return `local://${key}`;
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: config.aws.s3Bucket, Key: key }),
    { expiresIn }
  );
}

export async function deleteFile(key: string): Promise<void> {
  if (!isAwsConfigured()) return;
  await client.send(new DeleteObjectCommand({ Bucket: config.aws.s3Bucket, Key: key }));
  logger.info("hiretrack.s3.deleted", { key });
}

export async function exists(key: string): Promise<boolean> {
  if (!isAwsConfigured()) return false;
  try {
    await client.send(new HeadObjectCommand({ Bucket: config.aws.s3Bucket, Key: key }));
    return true;
  } catch {
    return false;
  }
}

function sanitize(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
}
