import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

export type UserRole = 'USER' | 'ADMIN';

export interface AccessTokenClaims {
  sub: string;
  username: string;
  email: string;
  role: UserRole;
  remember?: boolean;
}

export interface TokenSubject {
  id: number;
  username: string;
  email: string;
  role: UserRole;
}

export interface SignTokenOptions {
  expiresIn?: string | number;
  remember?: boolean;
}

/** Signs a Bearer JWT pinned to HS256 containing sanitized user identity claims. */
export function signAccessToken(
  user: TokenSubject,
  options: SignTokenOptions = {},
): string {
  const remember = options.remember ?? true;
  const payload: Omit<AccessTokenClaims, 'sub'> = {
    username: user.username,
    email: user.email,
    role: user.role,
    remember,
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(user.id),
    expiresIn: (options.expiresIn ??
      env.JWT_EXPIRES_IN) as jwt.SignOptions['expiresIn'],
  });
}

/** Verifies a Bearer JWT pinned to HS256 and returns parsed claims, throwing 401 on invalid tokens. */
export function verifyAccessToken(token: string): AccessTokenClaims {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      typeof (decoded as Record<string, unknown>).username !== 'string' ||
      typeof (decoded as Record<string, unknown>).email !== 'string' ||
      ((decoded as Record<string, unknown>).role !== 'USER' &&
        (decoded as Record<string, unknown>).role !== 'ADMIN')
    ) {
      throw AppError.unauthorized('Invalid authentication token');
    }

    const record = decoded as jwt.JwtPayload & {
      username: string;
      email: string;
      role: UserRole;
      remember?: boolean;
    };

    return {
      sub: decoded.sub,
      username: record.username,
      email: record.email,
      role: record.role,
      remember: typeof record.remember === 'boolean' ? record.remember : true,
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw AppError.unauthorized('Invalid or expired authentication token');
  }
}
