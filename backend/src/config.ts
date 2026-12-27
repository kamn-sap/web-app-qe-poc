import { createHash, timingSafeEqual } from "node:crypto";

const required = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Required environment variable ${name} is not set`);
  }
  return value;
};

export const config = {
  port: Number(process.env.PORT ?? 3000),
  region: process.env.AWS_REGION ?? "us-east-1",
  dynamodbEndpoint: required("DYNAMODB_ENDPOINT", "http://dynamodb-local:8000"),
  tableName: required("DYNAMODB_TABLE", "TaskApp"),
  jwtSecret: required("JWT_SECRET", "local-development-only-secret-change-me"),
  cookieName: "task_session",
  seedUsername: required("SEED_USERNAME", "demo"),
  seedPassword: required("SEED_PASSWORD", "demo-password"),
  seedUserId: required("SEED_USER_ID", "demo-user"),
  s3Endpoint: process.env.S3_ENDPOINT,
  s3Bucket: process.env.S3_BUCKET ?? "task-attachments",
  sqsEndpoint: process.env.SQS_ENDPOINT,
  sqsQueueUrl: process.env.SQS_QUEUE_URL,
};

if (Buffer.byteLength(config.jwtSecret) < 32) {
  throw new Error("JWT_SECRET must contain at least 32 bytes");
}

if (
  process.env.NODE_ENV === "production" &&
  (config.jwtSecret === "local-development-only-secret-change-me" ||
    config.seedUsername === "demo" ||
    config.seedPassword === "demo-password")
) {
  throw new Error("Production requires explicit JWT and seed credentials");
}

export const constantTimeEqual = (left: string, right: string): boolean => {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
};
