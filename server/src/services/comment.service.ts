import {
  CommentItem,
  insertComment,
  listCommentsByEntry,
} from '../models/comment.model.js';
import { findEntryById } from '../models/entry.model.js';
import type { PublicUser } from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import type { CreateCommentInput } from '../validators/comment.schema.js';

async function assertCanViewEntryForComments(
  entryId: number,
  actor?: PublicUser,
): Promise<void> {
  const entry = await findEntryById(entryId, actor?.id ?? null);
  if (!entry) {
    throw AppError.notFound('Entry not found');
  }
  if (entry.visibility === 'PUBLIC') {
    return;
  }
  if (!actor || (entry.authorId !== actor.id && actor.role !== 'ADMIN')) {
    throw AppError.forbidden('You do not have access to this private entry');
  }
}

export async function listCommentsService(
  entryId: number,
  actor?: PublicUser,
): Promise<CommentItem[]> {
  await assertCanViewEntryForComments(entryId, actor);
  return listCommentsByEntry(entryId);
}

export async function createCommentService(
  entryId: number,
  actor: PublicUser,
  input: CreateCommentInput,
): Promise<CommentItem> {
  await assertCanViewEntryForComments(entryId, actor);
  return insertComment({
    entryId,
    authorId: actor.id,
    content: input.content,
  });
}
