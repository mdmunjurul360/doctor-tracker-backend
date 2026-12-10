import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { User } from '../models/User';
import { ApiError, asyncHandler } from '../utils/http';
import type { AuthRequest } from '../middleware/auth';

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  const token = jwt.sign({ email: user.email, role: user.role }, env.jwtSecret, {
    subject: String(user._id), expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
  res.json({ success: true, data: { token, user: { id: user._id, name: user.name, email: user.email, role: user.role } } });
});

export const me = asyncHandler(async (req: AuthRequest, res) => {
  const user = await User.findById(req.user!.id).select('name email role').lean();
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: user });
});
