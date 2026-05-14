/* Copyright (c) 2026 Hemang Parmar */
import winston from "winston";
import WinstonCloudWatch from "winston-cloudwatch";
import { config, isAwsConfigured } from "../config.js";

const baseTransports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    )
  })
];

if (config.env === "production" && isAwsConfigured()) {
  baseTransports.push(
    new WinstonCloudWatch({
      logGroupName: config.aws.cloudwatchLogGroup,
      logStreamName: `backend-${new Date().toISOString().slice(0, 10)}`,
      awsRegion: config.aws.region,
      awsAccessKeyId: config.aws.accessKeyId,
      awsSecretKey: config.aws.secretAccessKey,
      messageFormatter: ({ level, message, ...meta }) =>
        JSON.stringify({ level, message, ...meta })
    }) as unknown as winston.transport
  );
}

export const logger = winston.createLogger({
  level: config.env === "production" ? "info" : "debug",
  defaultMeta: { service: "hiretrack-api" },
  transports: baseTransports
});
