import {
  getPlatformStats,
  listAllUsers,
  PlatformStats,
  PublicUser,
  updateUserActiveStatus,
} from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';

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
  return updated;
}
