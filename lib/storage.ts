import "server-only";

import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let client: S3Client | undefined;

function storageEnvironment() {
  const endpoint = process.env.S3_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.S3_REGION || process.env.AWS_REGION || "auto";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === "true" || Boolean(endpoint?.includes(".storage.") && endpoint.endsWith(".neon.tech"));
  return { endpoint, region, accessKeyId, secretAccessKey, forcePathStyle };
}

export function isStorageConfigured() {
  const environment = storageEnvironment();
  return Boolean(environment.endpoint && process.env.S3_BUCKET && environment.accessKeyId && environment.secretAccessKey);
}

export function getStorage() {
  if (!isStorageConfigured()) throw new Error("Private object storage is not configured.");
  const environment = storageEnvironment();
  if (!client) client = new S3Client({
    endpoint: environment.endpoint,
    region: environment.region,
    forcePathStyle: environment.forcePathStyle,
    credentials: { accessKeyId: environment.accessKeyId!, secretAccessKey: environment.secretAccessKey! },
  });
  return client;
}

export function bucketName() { if (!process.env.S3_BUCKET) throw new Error("S3_BUCKET is not configured."); return process.env.S3_BUCKET; }

export async function presignPrivateUpload(key: string, contentType: string, size: number) {
  return getSignedUrl(getStorage(), new PutObjectCommand({ Bucket: bucketName(), Key: key, ContentType: contentType, ContentLength: size }), { expiresIn: 600 });
}

export async function presignPrivateDownload(key: string, downloadName?: string) {
  return getSignedUrl(getStorage(), new GetObjectCommand({ Bucket: bucketName(), Key: key, ResponseContentDisposition: downloadName ? `attachment; filename="${downloadName.replaceAll('"', "")}"` : undefined }), { expiresIn: 300 });
}

export async function verifyStoredObject(key: string) {
  return getStorage().send(new HeadObjectCommand({ Bucket: bucketName(), Key: key }));
}

export async function getStoredBytes(key: string) {
  const response = await getStorage().send(new GetObjectCommand({ Bucket: bucketName(), Key: key }));
  if (!response.Body) throw new Error("Stored file has no content.");
  return response.Body.transformToByteArray();
}

export async function getStoredObject(key: string) {
  const response = await getStorage().send(new GetObjectCommand({ Bucket: bucketName(), Key: key }));
  if (!response.Body) throw new Error("Stored file has no content.");
  return { bytes: await response.Body.transformToByteArray(), contentType: response.ContentType || "application/octet-stream", contentLength: response.ContentLength, etag: response.ETag };
}

export async function deleteStoredObject(key: string) {
  await getStorage().send(new DeleteObjectCommand({ Bucket: bucketName(), Key: key }));
}

export async function putPrivateObject(key: string, body: Uint8Array, contentType: string, metadata?: Record<string, string>) {
  await getStorage().send(new PutObjectCommand({ Bucket: bucketName(), Key: key, Body: body, ContentType: contentType, Metadata: metadata }));
  return key;
}
