import {
  GetObjectCommand,
  S3Client,
  CreateMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  UploadPartCommand,
  PutObjectCommand,
  AbortMultipartUploadCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getEnv } from "@/lib/env";
import { getLocalObjectBuffer, localObjectExists, useLocalStorage } from "@/lib/local-storage";

const PART_SIZE = 10 * 1024 * 1024; // 10 MB
const PRESIGN_EXPIRY = 60 * 60; // 1 hour

export function getS3Client(): S3Client {
  const env = getEnv();
  return new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  });
}

export function listingFileKey(listingId: string, fileId: string, filename: string): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `listings/${listingId}/${fileId}/${safe}`;
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  if (useLocalStorage() && (await localObjectExists(key))) {
    return getLocalObjectBuffer(key);
  }

  const client = getS3Client();
  const env = getEnv();
  const response = await client.send(
    new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }),
  );
  const bytes = await response.Body?.transformToByteArray();
  if (!bytes) throw new Error("Empty object body");
  return Buffer.from(bytes);
}

export { useLocalStorage };

export async function createPresignedPutUrl(key: string, contentType: string): Promise<string> {
  const client = getS3Client();
  const env = getEnv();
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: PRESIGN_EXPIRY },
  );
}

export async function createMultipartUpload(
  key: string,
  contentType: string,
): Promise<{ uploadId: string; partSize: number }> {
  const client = getS3Client();
  const env = getEnv();
  const result = await client.send(
    new CreateMultipartUploadCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: contentType,
    }),
  );
  if (!result.UploadId) throw new Error("Failed to create multipart upload");
  return { uploadId: result.UploadId, partSize: PART_SIZE };
}

export async function presignUploadPart(
  key: string,
  uploadId: string,
  partNumber: number,
): Promise<string> {
  const client = getS3Client();
  const env = getEnv();
  return getSignedUrl(
    client,
    new UploadPartCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      UploadId: uploadId,
      PartNumber: partNumber,
    }),
    { expiresIn: PRESIGN_EXPIRY },
  );
}

export async function completeMultipartUpload(
  key: string,
  uploadId: string,
  parts: { PartNumber: number; ETag: string }[],
): Promise<void> {
  const client = getS3Client();
  const env = getEnv();
  await client.send(
    new CompleteMultipartUploadCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      UploadId: uploadId,
      MultipartUpload: { Parts: parts },
    }),
  );
}

export async function abortMultipartUpload(key: string, uploadId: string): Promise<void> {
  const client = getS3Client();
  const env = getEnv();
  await client.send(
    new AbortMultipartUploadCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      UploadId: uploadId,
    }),
  );
}

export function computePartCount(sizeBytes: number): number {
  return Math.max(1, Math.ceil(sizeBytes / PART_SIZE));
}

const DOWNLOAD_PRESIGN_EXPIRY = 15 * 60; // 15 minutes

export async function createPresignedGetUrl(key: string): Promise<string> {
  const client = getS3Client();
  const env = getEnv();
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }),
    { expiresIn: DOWNLOAD_PRESIGN_EXPIRY },
  );
}
