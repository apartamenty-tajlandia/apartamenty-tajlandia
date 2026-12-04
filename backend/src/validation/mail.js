import { z } from 'zod';
import { objectId, page } from './common.js';

const address = z.email().max(200);
const text = z.string().trim().min(1).max(20_000);
const templateIds = z.array(objectId).max(3).optional().default([]);

export const TEMPLATE_MAX_BYTES = 5 * 1024 * 1024;

const FILE_SIGNATURES = {
  'application/pdf': (bytes) => bytes.subarray(0, 4).toString() === '%PDF',
  'image/png': (bytes) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47,
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/webp': (bytes) =>
    bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP',
};

export const mailListQuerySchema = z.object({
  folder: z.string().trim().max(40).optional().default(''),
  page,
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const mailSendSchema = z.object({
  to: address,
  cc: z.union([address, z.literal('')]).optional().default(''),
  subject: z.string().trim().min(1).max(200),
  text,
  templateIds,
});

export const mailReplySchema = z.object({ text, templateIds });

export const mailPlaceSchema = z.object({
  action: z.enum(['trash', 'archive', 'important', 'unimportant']),
});

export const mailLayoutSchema = z.object({
  brand: z.string().trim().min(1).max(80),
  logoUrl: z
    .string()
    .trim()
    .max(300)
    .refine((value) => value === '' || /^https:\/\/\S+$/i.test(value), { message: 'logo_url' }),
  footer: z.string().trim().min(1).max(2000),
});

export const templateUploadQuerySchema = z.object({
  name: z.string().trim().min(1).max(80),
  fileName: z.string().trim().min(1).max(120),
});

export function templateFileError(bytes, contentType) {
  const check = FILE_SIGNATURES[contentType];
  if (!Buffer.isBuffer(bytes) || bytes.length === 0 || bytes.length > TEMPLATE_MAX_BYTES || !check?.(bytes)) {
    return 'mail_template_type';
  }
  return '';
}

export function safeFileName(name) {
  const base = name.split(/[/\\]/).pop()?.replace(/[^\w.\- ]+/g, '').trim() || 'zalacznik';
  return base.slice(0, 120);
}

export const mailMessageIdSchema = objectId;
