import {
  getPlatformStats,
  listAllUsers,
  PlatformStats,
  PublicUser,
  updateUserActiveStatus,
} from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import { logSecurityEvent } from '../utils/securityLogger.js';

export function getAdminStatsService(): Promise<PlatformStats> {
  return getPlatformStats();
}

export function listAdminUsersService(): Promise<PublicUser[]> {
  return listAllUsers();
}

export async function updateUserStatusService(
  actor: PublicUser,
  targetUserId: number,
  isActive: boolean,
): Promise<PublicUser> {
  if (actor.id === targetUserId && !isActive) {
    throw new AppError(
      400,
      'SELF_DEACTIVATION_FORBIDDEN',
      'Cannot deactivate your own admin account',
    );
  }

  const updated = await updateUserActiveStatus(targetUserId, isActive);
  if (!updated) {
    throw AppError.notFound('User not found');
  }

  logSecurityEvent('ADMIN_USER_STATUS_CHANGED', {
    actorId: actor.id,
    actorUsername: actor.username,
    targetUserId: updated.id,
    targetUsername: updated.username,
    isActive: updated.isActive,
  });

  return updated;
}
