import { getDb, QueryResultRow } from '../db/client.js';
import type { UserRole } from '../utils/jwt.js';

export interface PublicUserRow extends QueryResultRow {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string | Date;
}

export interface UserRow extends PublicUserRow {
  password_hash: string;
}

export interface PublicUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface PlatformStats {
  totalUsers: number;
  activeUsers: number;
  totalEntries: number;
  publicEntries: number;
  privateEntries: number;
  snippetCount: number;
  promptCount: number;
  skillCount: number;
  totalCategories: number;
  totalTags: number;
  totalBookmarks: number;
  totalCuratedSkills: number;
}

export function toPublicUser(row: PublicUserRow): PublicUser {
  return {
    id: Number(row.id),
    username: String(row.username),
    email: String(row.email),
    role: row.role,
    isActive: Boolean(row.is_active),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function findUserRowByEmail(email: string): Promise<UserRow | null> {
  const db = await getDb();
  const res = await db.query<UserRow>(
    `SELECT id, username, email, password_hash, role, is_active, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email],
  );
  return res.rows[0] ?? null;
}

export async function findUserRowByEmailOrUsername(
  identifier: string,
): Promise<UserRow | null> {
  const db = await getDb();
  const res = await db.query<UserRow>(
    `SELECT id, username, email, password_hash, role, is_active, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)
     LIMIT 1`,
    [identifier],
  );
  return res.rows[0] ?? null;
}

export async function findUserRowByUsername(
  username: string,
): Promise<Pick<UserRow, 'id' | 'username'> | null> {
  const db = await getDb();
  const res = await db.query<{ id: number; username: string }>(
    `SELECT id, username
     FROM users
     WHERE LOWER(username) = LOWER($1)
     LIMIT 1`,
    [username],
  );
  return res.rows[0] ?? null;
}

export async function findUserRowById(id: number): Promise<UserRow | null> {
  const db = await getDb();
  const res = await db.query<UserRow>(
    `SELECT id, username, email, password_hash, role, is_active, created_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id],
  );
  return res.rows[0] ?? null;
}

export async function findPublicUserById(id: number): Promise<PublicUser | null> {
  const db = await getDb();
  const res = await db.query<PublicUserRow>(
    `SELECT id, username, email, role, is_active, created_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id],
  );
  return res.rows[0] ? toPublicUser(res.rows[0]) : null;
}

export async function updateUserProfile(
  id: number,
  input: { username: string; email: string },
): Promise<PublicUser | null> {
  const db = await getDb();
  const res = await db.query<PublicUserRow>(
    `UPDATE users
     SET username = $1, email = $2
     WHERE id = $3
     RETURNING id, username, email, role, is_active, created_at`,
    [input.username, input.email, id],
  );
  return res.rows[0] ? toPublicUser(res.rows[0]) : null;
}

export async function updateUserPasswordHash(
  id: number,
  passwordHash: string,
): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{ id: number }>(
    `UPDATE users
     SET password_hash = $1
     WHERE id = $2
     RETURNING id`,
    [passwordHash, id],
  );
  return res.rows.length > 0;
}

export async function createUser(input: {
  username: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}): Promise<PublicUser> {
  const db = await getDb();
  const res = await db.query<PublicUserRow>(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, email, role, is_active, created_at`,
    [input.username, input.email, input.passwordHash, input.role ?? 'USER'],
  );
  return toPublicUser(res.rows[0]);
}

export async function listAllUsers(): Promise<PublicUser[]> {
  const db = await getDb();
  const res = await db.query<PublicUserRow>(
    `SELECT id, username, email, role, is_active, created_at
     FROM users
     ORDER BY id ASC`,
  );
  return res.rows.map(toPublicUser);
}

export async function updateUserActiveStatus(
  id: number,
  isActive: boolean,
): Promise<PublicUser | null> {
  const db = await getDb();
  const res = await db.query<PublicUserRow>(
    `UPDATE users
     SET is_active = $1
     WHERE id = $2
     RETURNING id, username, email, role, is_active, created_at`,
    [isActive, id],
  );
  return res.rows[0] ? toPublicUser(res.rows[0]) : null;
}

export async function getPlatformStats(): Promise<PlatformStats> {
  const db = await getDb();
  const [usersRes, entriesRes, categoriesRes, tagsRes, bookmarksRes, curatedRes] =
    await Promise.all([
      db.query<{ total: string; active: string }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE is_active = TRUE)::text AS active
         FROM users`,
      ),
      db.query<{
        total: string;
        public_count: string;
        private_count: string;
        snippet_count: string;
        prompt_count: string;
        skill_count: string;
      }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE visibility = 'PUBLIC')::text AS public_count,
                COUNT(*) FILTER (WHERE visibility = 'PRIVATE')::text AS private_count,
                COUNT(*) FILTER (WHERE entry_type = 'SNIPPET')::text AS snippet_count,
                COUNT(*) FILTER (WHERE entry_type = 'PROMPT')::text AS prompt_count,
                COUNT(*) FILTER (WHERE entry_type = 'SKILL')::text AS skill_count
         FROM entries`,
      ),
      db.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM categories'),
      db.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM tags'),
      db.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM bookmarks'),
      db.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM curated_skills'),
    ]);

  return {
    totalUsers: Number(usersRes.rows[0]?.total ?? 0),
    activeUsers: Number(usersRes.rows[0]?.active ?? 0),
    totalEntries: Number(entriesRes.rows[0]?.total ?? 0),
    publicEntries: Number(entriesRes.rows[0]?.public_count ?? 0),
    privateEntries: Number(entriesRes.rows[0]?.private_count ?? 0),
    snippetCount: Number(entriesRes.rows[0]?.snippet_count ?? 0),
    promptCount: Number(entriesRes.rows[0]?.prompt_count ?? 0),
    skillCount: Number(entriesRes.rows[0]?.skill_count ?? 0),
    totalCategories: Number(categoriesRes.rows[0]?.total ?? 0),
    totalTags: Number(tagsRes.rows[0]?.total ?? 0),
    totalBookmarks: Number(bookmarksRes.rows[0]?.total ?? 0),
    totalCuratedSkills: Number(curatedRes.rows[0]?.total ?? 0),
  };
}
