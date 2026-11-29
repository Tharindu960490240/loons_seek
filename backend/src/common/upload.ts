import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { memoryStorage } from 'multer';
import { extname, join, resolve } from 'path';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'fs';
import { randomBytes } from 'crypto';
import { Readable } from 'stream';
import type { Response } from 'express';
import { get, put } from '@vercel/blob';

/**
 * File storage for CVs and company logos.
 *
 * - On Vercel (BLOB_READ_WRITE_TOKEN is set when you connect a Blob store): files go to a
 *   **private** Vercel Blob store. Nothing is publicly reachable; files are streamed through
 *   the API after a permission check.
 * - Locally: files are written to ./uploads.
 *
 * Either way the database stores a key like "cvs/1712345-ab12cd.pdf".
 */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
export const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

// Vercel Functions accept request bodies up to 4.5 MB, so CVs are capped at 4 MB.
export const MAX_CV_BYTES = 4 * 1024 * 1024;
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

const CV_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export const cvUploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: MAX_CV_BYTES },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) =>
    CV_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new BadRequestException('CV must be a PDF or Word document'), false),
};

export const logoUploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: MAX_LOGO_BYTES },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) =>
    IMAGE_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new BadRequestException('Logo must be PNG, JPG or WebP'), false),
};

/** Save an uploaded file and return its storage key, e.g. "cvs/1712345-ab12cd.pdf". */
export async function storeFile(kind: 'cvs' | 'logos', file: Express.Multer.File): Promise<string> {
  const key = `${kind}/${Date.now()}-${randomBytes(6).toString('hex')}${extname(file.originalname).toLowerCase()}`;
  if (useBlob()) {
    await put(key, file.buffer, { access: 'private', contentType: file.mimetype, addRandomSuffix: false });
  } else if (process.env.VERCEL) {
    // Vercel's disk is read-only, so uploads need Blob storage
    throw new ServiceUnavailableException('File storage is not set up. Connect a private Vercel Blob store to the API project and redeploy.');
  } else {
    const path = join(UPLOAD_DIR, key);
    mkdirSync(join(UPLOAD_DIR, kind), { recursive: true });
    writeFileSync(path, file.buffer);
  }
  return key;
}

/** Older rows stored "/uploads/cvs/x.pdf"; normalise to "cvs/x.pdf". */
const normaliseKey = (key: string) => key.replace(/^\/?uploads\//, '').replace(/^\/+/, '');

const TYPES: Record<string, string> = {
  '.pdf': 'application/pdf', '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
};

/**
 * Stream a stored file to the client.
 * `downloadName` makes the browser save it (CVs); without it the file is shown inline (logos).
 */
export async function sendStoredFile(res: Response, storedKey: string, opts: { downloadName?: string | null; cacheSeconds?: number } = {}) {
  const key = normaliseKey(storedKey);
  if (!/^(cvs|logos)\/[\w.-]+$/.test(key)) throw new NotFoundException('File not found');

  const ext = extname(key).toLowerCase();
  res.setHeader('Content-Type', TYPES[ext] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', opts.cacheSeconds ? `public, max-age=${opts.cacheSeconds}, immutable` : 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (opts.downloadName !== undefined) {
    const name = (opts.downloadName || `cv${ext}`).replace(/["\r\n]/g, '');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  }

  if (useBlob()) {
    const result = await get(key, { access: 'private' });
    if (!result || result.statusCode !== 200) throw new NotFoundException('File not found');
    Readable.fromWeb(result.stream as any).pipe(res);
    return;
  }
  const root = resolve(UPLOAD_DIR);
  const path = resolve(root, key);
  if (!path.startsWith(root) || !existsSync(path)) throw new NotFoundException('File not found');
  createReadStream(path).pipe(res);
}

/** Public URL path for a company logo (served by FilesController). */
export const logoPath = (key: string) => `/api/files/${normaliseKey(key)}`;
