import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, open, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { config } from '../../config/env.js';
import { downloadObject, uploadObject } from './media.storage.js';

const maxDecodedPixels = 40_000_000;
const processTimeoutMs = 180_000;

export class MediaProcessingError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function runCommand(command, args, { timeoutMs, maxStdoutBytes = 16_384, captureStdout = false }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks = [];
    let stdoutBytes = 0;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      if (!captureStdout) return;
      stdoutBytes += chunk.length;
      if (stdoutBytes > maxStdoutBytes) {
        child.kill('SIGKILL');
        return;
      }
      chunks.push(chunk);
    });

    child.once('error', () => {
      clearTimeout(timer);
      reject(new MediaProcessingError('MEDIA_PROCESSOR_UNAVAILABLE'));
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (timedOut) return reject(new MediaProcessingError('VIDEO_PROCESSING_TIMEOUT'));
      if (stdoutBytes > maxStdoutBytes) return reject(new MediaProcessingError('VIDEO_METADATA_TOO_LARGE'));
      if (code !== 0) return reject(new MediaProcessingError('VIDEO_PROCESSING_FAILED'));
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
  });
}

async function downloadToFile(objectKey, filePath) {
  const response = await downloadObject(objectKey);
  if (!response.Body) throw new MediaProcessingError('VIDEO_OBJECT_UNAVAILABLE');
  await pipeline(response.Body, createWriteStream(filePath, { flags: 'wx', mode: 0o600 }));
}

async function inspectVideo(inputPath, expectedSize) {
  const file = await open(inputPath, 'r');
  const signature = Buffer.alloc(12);
  try {
    await file.read(signature, 0, signature.length, 0);
  } finally {
    await file.close();
  }
  if (signature.length < 12 || signature.toString('ascii', 4, 8) !== 'ftyp') {
    throw new MediaProcessingError('INVALID_VIDEO_FORMAT');
  }

  const output = await runCommand(config.ffprobePath, [
    '-v', 'error',
    '-show_entries', 'format=format_name,duration:stream=codec_type,width,height',
    '-of', 'json',
    inputPath,
  ], { timeoutMs: 30_000, captureStdout: true });

  let metadata;
  try {
    metadata = JSON.parse(output);
  } catch {
    throw new MediaProcessingError('INVALID_VIDEO_FORMAT');
  }

  const formatName = metadata.format?.format_name ?? '';
  const durationSeconds = Number(metadata.format?.duration);
  const videoStream = metadata.streams?.find((stream) => stream.codec_type === 'video');
  const width = Number(videoStream?.width);
  const height = Number(videoStream?.height);
  if (
    !formatName.split(',').includes('mp4')
    || !Number.isFinite(durationSeconds)
    || durationSeconds <= 0
    || !Number.isInteger(width)
    || !Number.isInteger(height)
    || width <= 0
    || height <= 0
    || width * height > maxDecodedPixels
  ) {
    throw new MediaProcessingError('INVALID_VIDEO_FORMAT');
  }
  if (!Number.isSafeInteger(expectedSize) || expectedSize <= 0) {
    throw new MediaProcessingError('INVALID_VIDEO_METADATA');
  }
  return { durationSeconds, width, height };
}

export async function processVideo(media) {
  const workDirectory = await mkdtemp(join(tmpdir(), 'practice-school-media-'));
  const inputPath = join(workDirectory, 'original.mp4');
  const previewPath = join(workDirectory, 'preview.mp4');
  const thumbnailPath = join(workDirectory, 'thumbnail.jpg');

  try {
    await downloadToFile(media.originalObjectKey, inputPath);
    const inputStats = await stat(inputPath);
    if (inputStats.size !== media.sizeBytes || inputStats.size > config.mediaMaxUploadBytes) {
      throw new MediaProcessingError('INVALID_VIDEO_SIZE');
    }

    const metadata = await inspectVideo(inputPath, inputStats.size);
    const scaleAndPad = 'scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2';
    await runCommand(config.ffmpegPath, [
      '-nostdin', '-y', '-ss', '0', '-i', inputPath,
      '-t', '15', '-map', '0:v:0', '-map', '0:a?',
      '-vf', scaleAndPad, '-c:v', 'libx264', '-preset', 'veryfast',
      '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k',
      '-movflags', '+faststart', '-threads', '2', previewPath,
    ], { timeoutMs: processTimeoutMs });

    await runCommand(config.ffmpegPath, [
      '-nostdin', '-y', '-i', inputPath, '-frames:v', '1',
      '-vf', scaleAndPad, '-q:v', '3', '-threads', '2', thumbnailPath,
    ], { timeoutMs: processTimeoutMs });

    const previewStats = await stat(previewPath);
    const thumbnailStats = await stat(thumbnailPath);
    if (previewStats.size < 1 || thumbnailStats.size < 1) {
      throw new MediaProcessingError('VIDEO_OUTPUT_INVALID');
    }

    const previewObjectKey = `preview/${media.submissionId}/${media.id}.mp4`;
    const thumbnailObjectKey = `thumbnail/${media.submissionId}/${media.id}.jpg`;
    await uploadObject({
      key: previewObjectKey,
      body: createReadStream(previewPath),
      contentLength: previewStats.size,
      contentType: 'video/mp4',
    });
    await uploadObject({
      key: thumbnailObjectKey,
      body: createReadStream(thumbnailPath),
      contentLength: thumbnailStats.size,
      contentType: 'image/jpeg',
    });

    return { previewObjectKey, thumbnailObjectKey, ...metadata };
  } finally {
    await rm(workDirectory, { recursive: true, force: true });
  }
}
