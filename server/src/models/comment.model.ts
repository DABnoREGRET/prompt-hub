import { getDb, QueryResultRow } from '../db/client.js';

export interface CommentItem {
  id: number;
  entryId: number;
  authorId: number;
  authorUsername: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentRow extends QueryResultRow {
  id: number;
  entry_id: number;
  author_id: number;
  author_username: string;
  content: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function mapCommentRow(row: CommentRow): CommentItem {
  return {
    id: Number(row.id),
    entryId: Number(row.entry_id),
    authorId: Number(row.author_id),
    authorUsername: String(row.author_username),
    content: String(row.content),
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

const COMMENT_SELECT = `
  SELECT c.id, c.entry_id, c.author_id, u.username AS author_username,
         c.content, c.created_at, c.updated_at
  FROM comments c
  JOIN users u ON u.id = c.author_id
`;

export async function listCommentsByEntry(entryId: number): Promise<CommentItem[]> {
  const db = await getDb();
  const res = await db.query<CommentRow>(
    `
    ${COMMENT_SELECT}
    WHERE c.entry_id = $1
    ORDER BY c.created_at ASC, c.id ASC
    `,
    [entryId],
  );
  return res.rows.map(mapCommentRow);
}

export async function insertComment(input: {
  entryId: number;
  authorId: number;
  content: string;
}): Promise<CommentItem> {
  const db = await getDb();
  const inserted = await db.query<{ id: number }>(
    `INSERT INTO comments (entry_id, author_id, content)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [input.entryId, input.authorId, input.content],
  );
  const commentId = Number(inserted.rows[0].id);
  const res = await db.query<CommentRow>(
    `
    ${COMMENT_SELECT}
    WHERE c.id = $1
    `,
    [commentId],
  );
  const row = res.rows[0];
  if (!row) {
    throw new Error('Created comment could not be reloaded');
  }
  return mapCommentRow(row);
}
