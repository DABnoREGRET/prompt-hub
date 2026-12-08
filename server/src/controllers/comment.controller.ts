import { NextFunction, Request, Response } from 'express';
import { parseEntryId } from './entry.controller.js';
import {
  createCommentService,
  listCommentsService,
} from '../services/comment.service.js';
import { AppError } from '../utils/AppError.js';
import type { CreateCommentInput } from '../validators/comment.schema.js';

export async function listCommentsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const entryId = parseEntryId(req.params.id);
    const comments = await listCommentsService(entryId, req.user);
    res.status(200).json({ comments });
  } catch (err) {
    next(err);
  }
}

export async function createCommentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw AppError.unauthorized();
    }
    const entryId = parseEntryId(req.params.id);
    const input = req.body as CreateCommentInput;
    const comment = await createCommentService(entryId, req.user, input);
    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
}
