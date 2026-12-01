import { NextFunction, Request, Response } from 'express';
import {
  changeCurrentUserPassword,
  loginUser,
  refreshUserSession,
  registerUser,
  updateCurrentUserProfile,
} from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../validators/auth.schema.js';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await registerUser(req.body as RegisterInput);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await loginUser(req.body as LoginInput);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export function logout(_req: Request, res: Response): void {
  res.status(200).json({ loggedOut: true });
}

export function me(req: Request, res: Response): void {
  res.status(200).json({ user: req.user });
}

export async function refreshSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const result = await refreshUserSession(req.user.id, req.authRemember ?? true);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const result = await updateCurrentUserProfile(
      req.user.id,
      req.body as UpdateProfileInput,
      req.authRemember ?? true,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const result = await changeCurrentUserPassword(
      req.user.id,
      req.body as ChangePasswordInput,
      req.authRemember ?? true,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
