import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

const SALT_ROUNDS = env.NODE_ENV === 'test' ? 10 : 12;

/** Hashes a plain-text password with bcryptjs (>=12 rounds in production) before persistence. */
export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

/** Verifies a plain-text password against a stored bcrypt hash. */
export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}
