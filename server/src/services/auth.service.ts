import { env, isWorkerRuntime } from '../config/env.js';
import {
  createUser,
  findPublicUserById,
  findUserRowByEmail,
  findUserRowByEmailOrUsername,
  findUserRowById,
  findUserRowByUsername,
  PublicUser,
  toPublicUser,
  updateUserPasswordHash,
  updateUserProfile,
} from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { logSecurityEvent } from '../utils/securityLogger.js';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../validators/auth.schema.js';

// Precomputed valid hashes used to equalize login timing when a user is not found (OWASP A07)
const DUMMY_BCRYPT_HASH =
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
const DUMMY_PBKDF2_HASH =
  'pbkdf2$100000$00112233445566778899aabbccddeeff$00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function issueUserToken(user: PublicUser, remember = true): string {
  const expiresIn = remember
    ? env.JWT_REMEMBER_EXPIRES_IN
    : env.JWT_SESSION_EXPIRES_IN;
  return signAccessToken(user, { expiresIn, remember });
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

  const token = issueUserToken(user, true);
  return { token, user };
}

/** Authenticates an active user by email or username and password, issuing a fresh JWT. */
export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const row = await findUserRowByEmailOrUsername(input.email);
  if (!row) {
    await verifyPassword(
      input.password,
      isWorkerRuntime() ? DUMMY_PBKDF2_HASH : DUMMY_BCRYPT_HASH,
    );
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
  const remember = input.rememberMe !== false;
  const token = issueUserToken(user, remember);
  return { token, user };
}

/** Re-issues a sliding session JWT preserving the user's persistent vs session-only TTL. */
export async function refreshUserSession(
  userId: number,
  remember = true,
): Promise<AuthResult & { persistent: boolean }> {
  const user = await findPublicUserById(userId);
  if (!user) {
    throw AppError.unauthorized('User account no longer exists');
  }
  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DEACTIVATED', 'Account has been deactivated');
  }
  const token = issueUserToken(user, remember);
  return { token, user, persistent: remember };
}

/** Updates username and email for the authenticated user, checking uniqueness collisions. */
export async function updateCurrentUserProfile(
  userId: number,
  input: UpdateProfileInput,
  remember = true,
): Promise<AuthResult> {
  const existingEmail = await findUserRowByEmail(input.email);
  if (existingEmail && existingEmail.id !== userId) {
    throw AppError.conflict('EMAIL_TAKEN', 'An account with this email already exists');
  }

  const existingUsername = await findUserRowByUsername(input.username);
  if (existingUsername && existingUsername.id !== userId) {
    throw AppError.conflict('USERNAME_TAKEN', 'This username is already taken');
  }

  const updated = await updateUserProfile(userId, {
    username: input.username,
    email: input.email,
  });
  if (!updated) {
    throw AppError.unauthorized('User account no longer exists');
  }

  logSecurityEvent('AUTH_PROFILE_UPDATED', {
    userId: updated.id,
    username: updated.username,
  });

  const token = issueUserToken(updated, remember);
  return { token, user: updated };
}

/** Verifies the current password and updates the password hash for the authenticated user. */
export async function changeCurrentUserPassword(
  userId: number,
  input: ChangePasswordInput,
  remember = true,
): Promise<AuthResult & { updated: boolean }> {
  const row = await findUserRowById(userId);
  if (!row) {
    throw AppError.unauthorized('User account no longer exists');
  }

  const matches = await verifyPassword(input.currentPassword, row.password_hash);
  if (!matches) {
    logSecurityEvent('AUTH_LOGIN_FAILED', {
      userId: row.id,
      reason: 'current_password_mismatch',
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect');
  }

  const nextHash = await hashPassword(input.newPassword);
  await updateUserPasswordHash(userId, nextHash);

  logSecurityEvent('AUTH_PASSWORD_CHANGED', {
    userId: row.id,
    username: row.username,
  });

  const user = toPublicUser(row);
  const token = issueUserToken(user, remember);
  return { updated: true, token, user };
}
