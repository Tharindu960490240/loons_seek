import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { randomBytes } from 'crypto';

export const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

function storageFor(sub: string) {
  const dir = join(UPLOAD_DIR, sub);
  mkdirSync(dir, { recursive: true });
  return diskStorage({
    destination: dir,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${extname(file.originalname).toLowerCase()}`),
  });
}

const CV_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/**
 * Local-disk storage. For production, swap diskStorage for multer-s3
 * (AWS S3 / Cloudflare R2) - the rest of the code only uses the returned URL path.
 */
export const cvUploadOptions = {
  storage: storageFor('cvs'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) =>
    CV_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new BadRequestException('CV must be a PDF or Word document'), false),
};

export const logoUploadOptions = {
  storage: storageFor('logos'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) =>
    IMAGE_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new BadRequestException('Logo must be PNG, JPG or WebP'), false),
};

export const fileUrl = (sub: 'cvs' | 'logos', filename: string) => `/uploads/${sub}/${filename}`;
