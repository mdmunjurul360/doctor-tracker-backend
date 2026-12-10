import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res, next).catch(next); };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: err.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
  }
  if (err instanceof ApiError) return res.status(err.status).json({ success: false, message: err.message });
  const e = err as { code?: number; name?: string; message?: string };
  if (e?.code === 11000) return res.status(409).json({ success: false, message: 'A record with this value already exists' });
  if (e?.name === 'CastError') return res.status(400).json({ success: false, message: 'Invalid id' });
  console.error(err);
  return res.status(500).json({ success: false, message: 'Internal server error' });
}

export function parsePagination(q: Record<string, unknown>) {
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.limit) || 10));
  return { page, limit, skip: (page - 1) * limit };
}
export function dateRange(q: Record<string, unknown>, field = 'createdAt') {
  const range: Record<string, Date> = {};
  if (typeof q.from === 'string' && q.from) { const d = new Date(q.from); if (!isNaN(d.getTime())) range.$gte = d; }
  if (typeof q.to === 'string' && q.to) { const d = new Date(q.to); if (!isNaN(d.getTime())) { d.setHours(23, 59, 59, 999); range.$lte = d; } }
  return Object.keys(range).length ? { [field]: range } : {};
}
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
