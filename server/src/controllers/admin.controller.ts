import { NextFunction, Request, Response } from 'express';
import {
  getAdminStatsService,
  listAdminUsersService,
  updateUserStatusService,
} from '../services/admin.service.js';
import { AppError } from '../utils/AppError.js';
import type { UpdateUserStatusInput } from '../validators/admin.schema.js';
import { parseEntryId } from './entry.controller.js';

export async function getAdminStatsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const stats = await getAdminStatsService();
    res.status(200).json({ stats });
  } catch (err) {
    next(err);
  }
}

export async function listAdminUsersHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const users = await listAdminUsersService();
    res.status(200).json({ users });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminUserStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const targetUserId = parseEntryId(req.params.id);
    const body = req.body as UpdateUserStatusInput;
    const user = await updateUserStatusService(req.user, targetUserId, body.isActive);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}
