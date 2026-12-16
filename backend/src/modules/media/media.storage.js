import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

let client;

function storageConfig() {
  if (!config.objectStorage) {
    throw new AppError(503, 'OBJECT_STORAGE_NOT_CONFIGURED', 'Media storage is not configured');
  }
  return config.objectStorage;
}

export function getStorageClient() {
  const options = storageConfig();
  if (!client) {
    client = new S3Client({
      endpoint: options.endpoint,
      region: options.region,
      forcePathStyle: options.forcePathStyle,
      credentials: {
        accessKeyId: options.accessKeyId,
        secretAccessKey: options.secretAccessKey,
      },
    });
  }
  return client;
}

export async function checkStorageReadiness() {
  const options = storageConfig();
  await getStorageClient().send(
    new HeadBucketCommand({ Bucket: options.bucket }),
    { abortSignal: AbortSignal.timeout(1_500) },
  );
}

export async function createVideoUploadForm({ key, expectedSizeBytes, maxSizeBytes, expiresInSeconds }) {
  const options = storageConfig();
  return createPresignedPost(getStorageClient(), {
    Bucket: options.bucket,
    Key: key,
    Conditions: [
      ['content-length-range', expectedSizeBytes, expectedSizeBytes],
      ['eq', '$Content-Type', 'video/mp4'],
    ],
    Fields: { 'Content-Type': 'video/mp4' },
    Expires: expiresInSeconds,
  }).then((form) => ({
    ...form,
    maxSizeBytes,
  }));
}

export async function inspectStoredObject(key) {
  const options = storageConfig();
  try {
    return await getStorageClient().send(new HeadObjectCommand({ Bucket: options.bucket, Key: key }));
  } catch (error) {
    if (error?.$metadata?.httpStatusCode === 404 || error?.name === 'NotFound' || error?.name === 'NoSuchKey') {
      return null;
    }
    throw error;
  }
}

export async function downloadObject(key) {
  const options = storageConfig();
  return getStorageClient().send(new GetObjectCommand({ Bucket: options.bucket, Key: key }));
}

export async function uploadObject({ key, body, contentLength, contentType, metadata }) {
  const options = storageConfig();
  await getStorageClient().send(new PutObjectCommand({
    Bucket: options.bucket,
    Key: key,
    Body: body,
    ContentLength: contentLength,
    ContentType: contentType,
    Metadata: metadata,
  }));
}

export async function deleteObject(key) {
  const options = storageConfig();
  await getStorageClient().send(new DeleteObjectCommand({ Bucket: options.bucket, Key: key }));
}

export async function createPrivateDownloadUrl(key, expiresInSeconds = 300) {
  const options = storageConfig();
  return getSignedUrl(
    getStorageClient(),
    new GetObjectCommand({ Bucket: options.bucket, Key: key }),
    { expiresIn: expiresInSeconds },
  );
}

export async function initializeStorageBucket(origins) {
  const options = storageConfig();
  const storage = getStorageClient();
  try {
    await storage.send(new HeadBucketCommand({ Bucket: options.bucket }));
  } catch (error) {
    if (error?.$metadata?.httpStatusCode !== 404 && error?.name !== 'NotFound' && error?.name !== 'NoSuchBucket') {
      throw error;
    }
    await storage.send(new CreateBucketCommand({ Bucket: options.bucket }));
  }

  await storage.send(new PutBucketCorsCommand({
    Bucket: options.bucket,
    CORSConfiguration: {
      CORSRules: [{
        AllowedHeaders: ['*'],
        AllowedMethods: ['GET', 'HEAD', 'POST'],
        AllowedOrigins: origins,
        ExposeHeaders: ['ETag'],
        MaxAgeSeconds: 600,
      }],
    },
  }));
}

export async function closeStorageClient() {
  await client?.destroy();
  client = undefined;
}
