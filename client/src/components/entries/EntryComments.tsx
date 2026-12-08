import { MessageSquare } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../../api/client';
import { createCommentApi, fetchCommentsApi } from '../../api/entries.api';
import type { CommentItem } from '../../types/entry';

interface EntryCommentsProps {
  entryId: number;
  isAuthenticated: boolean;
}

export function EntryComments({ entryId, isAuthenticated }: EntryCommentsProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCommentsApi(entryId);
      setComments(res.comments);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load comments.',
      );
    } finally {
      setLoading(false);
    }
  }, [entryId]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || submitting) return;

    setSubmitting(true);
    try {
      const res = await createCommentApi(entryId, content);
      setComments((prev) => [...prev, res.comment]);
      setDraft('');
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to post comment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="entry-comments-heading"
      className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-6"
    >
      <h2
        id="entry-comments-heading"
        className="flex items-center gap-2 font-display text-lg font-medium text-[var(--p-ink)]"
      >
        <MessageSquare className="h-4.5 w-4.5 text-[var(--p-muted)]" aria-hidden="true" />
        Comments
      </h2>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="mt-4 space-y-4">
        {loading ? (
          <p className="text-sm text-[var(--p-muted)]">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-[var(--p-muted)]">No comments yet.</p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-[var(--p-ink)]">
                    @{comment.authorUsername}
                  </span>
                  <time
                    dateTime={comment.createdAt}
                    className="text-xs text-[var(--p-muted)]"
                  >
                    {new Date(comment.createdAt).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--p-ink)]">
                  {comment.content}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="mt-5 space-y-2">
          <label
            htmlFor="entry-comment-draft"
            className="block text-sm font-medium text-[var(--p-ink)]"
          >
            Add a comment
          </label>
          <textarea
            id="entry-comment-draft"
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Share feedback or a usage tip..."
            className="w-full rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-2 text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus:border-[var(--p-accent)]"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--p-muted)]">{draft.trim().length}/2000</span>
            <button
              type="submit"
              disabled={submitting || draft.trim().length === 0}
              className="btn-tactile rounded-md bg-[var(--p-accent)] px-4 py-2 text-sm font-medium text-[var(--p-accent-ink)] disabled:opacity-60"
            >
              {submitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-5 text-sm text-[var(--p-muted)]">
          <Link
            to="/login"
            className="btn-tactile inline-flex rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
          >
            Sign in
          </Link>{' '}
          to join the discussion.
        </p>
      )}
    </section>
  );
}
