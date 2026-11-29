import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Star,
  Terminal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiClientError } from '../api/client';
import { fetchCuratedSkillBySlug } from '../api/curatedSkills.api';
import {
  EntryContentPreview,
  extractTemplateVariables,
} from '../components/entries/EntryContentPreview';
import { PromptPlayground } from '../components/entries/PromptPlayground';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StatusState';
import { useToast } from '../context/ToastContext';
import type { CuratedSkillItem } from '../types/curatedSkill';

export function CuratedSkillDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { showToast } = useToast();

  const [skill, setSkill] = useState<CuratedSkillItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ status?: number; message: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadSkill = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      setError({ status: 404, message: 'Curated skill not found' });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetchCuratedSkillBySlug(slug);
      setSkill(res.skill);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError({ status: err.status, message: err.message });
      } else {
        setError({ message: 'Unable to load curated skill details.' });
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadSkill();
  }, [loadSkill]);

  const hasVariables = useMemo(
    () => (skill ? extractTemplateVariables(skill.skillMdContent).length > 0 : false),
    [skill],
  );

  const copyValue = async (key: string, value: string, message: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      showToast(message, 'success');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showToast('Clipboard access unavailable in this browser context', 'error');
    }
  };

  const handleDownloadSkillMd = () => {
    if (!skill) return;
    try {
      const blob = new Blob([skill.skillMdContent], {
        type: 'text/markdown;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${skill.slug}-SKILL.md`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${skill.slug}-SKILL.md`, 'success');
    } catch {
      showToast('Unable to trigger file download', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/skills"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--p-muted)] hover:text-[var(--p-ink)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Curated Skills
        </Link>
      </div>

      {loading ? (
        <LoadingSkeleton count={2} />
      ) : error?.status === 404 ? (
        <EmptyState
          title="Curated skill not found"
          description="The requested AI harness skill or plugin entry does not exist or has been removed."
          action={
            <Link
              to="/skills"
              className="rounded-md bg-[var(--p-accent)] px-4 py-2 text-sm font-medium text-[var(--p-accent-ink)]"
            >
              Browse Curated Skills
            </Link>
          }
        />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => void loadSkill()} />
      ) : skill ? (
        <article className="space-y-6">
          <header className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--p-accent)]">
                    <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {skill.harness}
                  </span>
                  <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2.5 py-0.5 font-mono text-xs text-[var(--p-muted)]">
                    {skill.category}
                  </span>
                  {skill.isFeatured ? (
                    <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-800 dark:text-amber-300">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      Featured
                    </span>
                  ) : null}
                </div>

                <h1 className="font-display text-2xl font-normal tracking-tight text-[var(--p-ink)] sm:text-3xl">
                  {skill.title}
                </h1>
                {skill.description ? (
                  <p className="max-w-3xl text-sm leading-relaxed text-[var(--p-muted)]">
                    {skill.description}
                  </p>
                ) : null}

                {skill.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skill.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2.5 py-0.5 font-mono text-xs text-[var(--p-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void copyValue(
                      'skill-md',
                      skill.skillMdContent,
                      `Copied SKILL.md for ${skill.title}`,
                    )
                  }
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-md bg-[var(--p-accent)] px-3.5 py-2 text-sm font-medium text-[var(--p-accent-ink)]"
                >
                  {copiedKey === 'skill-md' ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied SKILL.md
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy SKILL.md
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSkillMd}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-2 text-sm font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download SKILL.md
                </button>

                <a
                  href={skill.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-2 text-sm font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                >
                  Open Repository
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>

                {skill.docsUrl ? (
                  <a
                    href={skill.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-2 text-sm font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Docs
                  </a>
                ) : null}
              </div>
            </div>

            {skill.installCommand ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--p-hairline)] bg-[var(--p-code-bg)] px-4 py-3 text-[var(--p-code-ink)]">
                <code className="flex items-center gap-2 font-mono text-xs sm:text-sm">
                  <Terminal
                    className="h-4 w-4 shrink-0 text-[var(--p-accent)]"
                    aria-hidden="true"
                  />
                  {skill.installCommand}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    void copyValue(
                      'install',
                      skill.installCommand,
                      `Copied install command for ${skill.title}`,
                    )
                  }
                  className="rounded border border-white/15 px-2.5 py-1 font-mono text-xs text-white/90 hover:border-white/40 hover:text-white"
                >
                  {copiedKey === 'install' ? 'Copied' : 'Copy Install'}
                </button>
              </div>
            ) : null}
          </header>

          {hasVariables ? <PromptPlayground content={skill.skillMdContent} /> : null}

          <EntryContentPreview
            entryType="SKILL"
            language="markdown"
            content={skill.skillMdContent}
            heading="Curated SKILL.md Starter & Manifest"
          />
        </article>
      ) : null}
    </div>
  );
}
