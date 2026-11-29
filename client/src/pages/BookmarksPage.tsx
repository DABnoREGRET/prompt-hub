import { Bookmark } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../api/client';
import { fetchBookmarksApi } from '../api/entries.api';
import { EntryPreviewCard } from '../components/entries/EntryPreviewCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StatusState';
import type { EntrySummary, EntryType } from '../types/entry';

type FilterType = 'ALL' | EntryType;

export function BookmarksPage() {
  const [entries, setEntries] = useState<EntrySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<FilterType>('ALL');

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBookmarksApi();
      setEntries(res.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load your saved bookmarks.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  const filteredEntries = useMemo(() => {
    if (typeFilter === 'ALL') return entries;
    return entries.filter((entry) => entry.entryType === typeFilter);
  }, [entries, typeFilter]);

  const handleBookmarkChange = (
    entryId: number,
    bookmarked: boolean,
    bookmarkCount: number,
  ) => {
    if (!bookmarked) {
      setEntries((prev) => prev.filter((item) => item.id !== entryId));
      return;
    }
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? { ...item, isBookmarked: true, bookmarkCount }
          : item,
      ),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-0.5 font-mono text-xs text-[var(--p-accent)]">
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Saved Library
          </span>
          <h1 className="mt-2 font-display text-2xl font-normal text-[var(--p-ink)] sm:text-3xl">
            My Bookmarks
          </h1>
          <p className="mt-1 text-sm text-[var(--p-muted)]">
            Quick-access collection of snippets, prompts, and SKILL.md blueprints you saved from Explore.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter bookmarks by type">
          {(['ALL', 'SNIPPET', 'PROMPT', 'SKILL'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={typeFilter === kind}
              onClick={() => setTypeFilter(kind)}
              className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                typeFilter === kind
                  ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                  : 'border-[var(--p-hairline)] bg-[var(--p-surface)] text-[var(--p-ink)] hover:border-[var(--p-accent)]'
              }`}
            >
              {kind === 'ALL' ? `All (${entries.length})` : kind}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadBookmarks()} />
      ) : filteredEntries.length === 0 ? (
        <EmptyState
          title={
            entries.length === 0
              ? 'No bookmarked entries yet'
              : `No ${typeFilter} bookmarks saved`
          }
          description={
            entries.length === 0
              ? 'Bookmark public snippets, prompts, or SKILL.md workflows in Explore to pin them here.'
              : 'Switch the type filter back to All or explore more community entries.'
          }
          action={
            <Link
              to="/"
              className="rounded-md bg-[var(--p-accent)] px-4 py-2 text-sm font-medium text-[var(--p-accent-ink)]"
            >
              Browse Explore
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredEntries.map((entry) => (
            <EntryPreviewCard
              key={entry.id}
              entry={entry}
              onBookmarkChange={handleBookmarkChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
