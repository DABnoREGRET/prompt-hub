import {
  createUser,
  findUserRowByEmail,
  findUserRowByEmailOrUsername,
  findUserRowByUsername,
  PublicUser,
  toPublicUser,
} from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { logSecurityEvent } from '../utils/securityLogger.js';
import type { LoginInput, RegisterInput } from '../validators/auth.schema.js';

// Precomputed valid bcrypt hash used to equalize login timing when a user is not found (OWASP A07)
const DUMMY_BCRYPT_HASH =
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Registers a standard USER account, ensuring unique email/username and bcrypt hashing. */
export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existingEmail = await findUserRowByEmail(input.email);
  if (existingEmail) {
    throw AppError.conflict('EMAIL_TAKEN', 'An account with this email already exists');
  }

  const existingUsername = await findUserRowByUsername(input.username);
  if (existingUsername) {
    throw AppError.conflict('USERNAME_TAKEN', 'This username is already taken');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await createUser({
    username: input.username,
    email: input.email,
    passwordHash,
    role: 'USER',
  });

  const token = signAccessToken(user);
  return { token, user };
}

/** Authenticates an active user by email or username and password, issuing a fresh JWT. */
export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const row = await findUserRowByEmailOrUsername(input.email);
  if (!row) {
    await verifyPassword(input.password, DUMMY_BCRYPT_HASH);
    logSecurityEvent('AUTH_LOGIN_FAILED', {
      identifier: input.email,
      reason: 'user_not_found',
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/username or password');
  }

  const matches = await verifyPassword(input.password, row.password_hash);
  if (!matches) {
    logSecurityEvent('AUTH_LOGIN_FAILED', {
      identifier: input.email,
      userId: row.id,
      reason: 'password_mismatch',
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/username or password');
  }

  if (!row.is_active) {
    logSecurityEvent('AUTH_DEACTIVATED_BLOCKED', {
      userId: row.id,
      username: row.username,
    });
    throw new AppError(403, 'ACCOUNT_DEACTIVATED', 'Account has been deactivated');
  }

  const user = toPublicUser(row);
  const token = signAccessToken(user);
  return { token, user };
}
