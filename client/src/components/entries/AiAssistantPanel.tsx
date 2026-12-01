import {
  Check,
  Loader2,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Sparkles,
  Tag,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { analyzeEntryWithAi } from '../../api/ai.api';
import { ApiClientError } from '../../api/client';
import type { AiAnalysisResult, AiAnalyzeMode } from '../../types/ai';
import type { EntryType } from '../../types/entry';
import {
  AI_DOCK_EVENT,
  getAiDockPreference,
  setAiDockPreference,
  type AiDockPosition,
} from '../../utils/aiDockPreference';

interface AiAssistantPanelProps {
  entryType: EntryType;
  language: string;
  title?: string;
  content: string;
  onApplyTags?: (tags: string[]) => void;
  onApplyContent?: (improvedContent: string) => void;
}

export function AiAssistantPanel({
  entryType,
  language,
  title,
  content,
  onApplyTags,
  onApplyContent,
}: AiAssistantPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dock, setDock] = useState<AiDockPosition>(() => getAiDockPreference());
  const [loadingMode, setLoadingMode] = useState<AiAnalyzeMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAnalysisResult | null>(null);

  useEffect(() => {
    const syncDock = (event: Event) => {
      const custom = event as CustomEvent<AiDockPosition>;
      if (custom.detail === 'left' || custom.detail === 'right' || custom.detail === 'bottom') {
        setDock(custom.detail);
      }
    };
    window.addEventListener(AI_DOCK_EVENT, syncDock);
    return () => window.removeEventListener(AI_DOCK_EVENT, syncDock);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const changeDock = (nextDock: AiDockPosition) => {
    setDock(nextDock);
    setAiDockPreference(nextDock);
  };

  const runAnalysis = async (mode: AiAnalyzeMode) => {
    setIsOpen(true);
    const trimmed = content.trim();
    if (trimmed.length < 10) {
      setError('Enter at least 10 characters of code, prompt, or SKILL.md text to run AI analysis.');
      return;
    }

    setLoadingMode(mode);
    setError(null);
    try {
      const res = await analyzeEntryWithAi({
        mode,
        entryType,
        language: language || 'plaintext',
        title,
        content: trimmed,
      });
      setResult(res.analysis);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to run AI assistant analysis.',
      );
    } finally {
      setLoadingMode(null);
    }
  };

  const drawerPositionClass =
    dock === 'left'
      ? 'inset-y-0 left-0 w-full max-w-md border-r'
      : dock === 'bottom'
        ? 'inset-x-0 bottom-0 h-[56vh] max-h-[540px] min-h-[280px] border-t'
        : 'inset-y-0 right-0 w-full max-w-md border-l';

  const floatingLauncherClass =
    dock === 'left'
      ? 'left-0 top-1/2 -translate-y-1/2 rounded-r-md border-l-0 px-3 py-3'
      : dock === 'bottom'
        ? 'bottom-4 right-4 rounded-md px-3.5 py-2.5'
        : 'right-0 top-1/2 -translate-y-1/2 rounded-l-md border-r-0 px-3 py-3';

  return (
    <>
      <section
        aria-label="AI Snippet and Prompt Assistant Controls"
        className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--p-accent)] text-[var(--p-accent-ink)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-sm font-medium text-[var(--p-ink)]">
                AI Vault Assistant
              </h2>
              <p className="text-xs text-[var(--p-muted)]">
                {isOpen
                  ? `Panel open · Docked ${dock}`
                  : 'Open the dockable side or bottom assistant panel to explain, refine, or tag.'}
              </p>
            </div>
          </div>

          {!isOpen ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => void runAnalysis('explain')}
                className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Explain
              </button>

              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => void runAnalysis('improve')}
                className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] disabled:opacity-60"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                Improve
              </button>

              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => void runAnalysis('suggest-tags')}
                className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded bg-[var(--p-accent)] px-2.5 py-1.5 text-xs font-medium text-[var(--p-accent-ink)] disabled:opacity-60"
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                Suggest Tags
              </button>

              <button
                type="button"
                aria-label="Open AI Assistant panel"
                aria-expanded={false}
                aria-controls="ai-assistant-drawer"
                onClick={() => setIsOpen(true)}
                className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
              >
                Open Panel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
            >
              Hide Panel
            </button>
          )}
        </div>
      </section>

      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Dockable AI Assistant edge launcher"
          aria-expanded={false}
          aria-controls="ai-assistant-drawer"
          className={`btn-tactile fixed z-40 inline-flex items-center gap-2 border border-[var(--p-hairline)] bg-[var(--p-surface)] font-mono text-xs font-medium text-[var(--p-ink)] shadow-lg hover:border-[var(--p-accent)] ${floatingLauncherClass}`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--p-accent)]" aria-hidden="true" />
          <span>AI Panel</span>
        </button>
      ) : null}

      {isOpen ? (
        <aside
          id="ai-assistant-drawer"
          role="complementary"
          aria-label="AI Vault Assistant"
          data-dock={dock}
          className={`fixed z-50 flex flex-col border-[var(--p-hairline)] bg-[var(--p-surface)] shadow-2xl ${drawerPositionClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--p-hairline)] px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--p-accent)] text-[var(--p-accent-ink)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-medium text-[var(--p-ink)]">
                  AI Vault Assistant
                </h2>
                <p className="font-mono text-xs text-[var(--p-muted)]">
                  {entryType} · {language || 'plaintext'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div
                role="group"
                aria-label="AI panel dock position"
                className="flex items-center rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] p-0.5"
              >
                <button
                  type="button"
                  aria-label="Dock Left"
                  aria-pressed={dock === 'left'}
                  title="Dock Left"
                  onClick={() => changeDock('left')}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded text-xs ${
                    dock === 'left'
                      ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                      : 'text-[var(--p-muted)] hover:text-[var(--p-ink)]'
                  }`}
                >
                  <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Dock Right"
                  aria-pressed={dock === 'right'}
                  title="Dock Right"
                  onClick={() => changeDock('right')}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded text-xs ${
                    dock === 'right'
                      ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                      : 'text-[var(--p-muted)] hover:text-[var(--p-ink)]'
                  }`}
                >
                  <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Dock Bottom"
                  aria-pressed={dock === 'bottom'}
                  title="Dock Bottom"
                  onClick={() => changeDock('bottom')}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded text-xs ${
                    dock === 'bottom'
                      ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                      : 'text-[var(--p-muted)] hover:text-[var(--p-ink)]'
                  }`}
                >
                  <PanelBottom className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                aria-label="Close AI Assistant panel"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] text-[var(--p-ink)] hover:border-[var(--p-accent)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--p-hairline)] bg-[var(--p-bg)] px-4 py-2.5 sm:px-5">
            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => void runAnalysis('explain')}
              className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] disabled:opacity-60"
            >
              {loadingMode === 'explain' ? (
                <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Explain
            </button>

            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => void runAnalysis('improve')}
              className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] disabled:opacity-60"
            >
              {loadingMode === 'improve' ? (
                <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Improve
            </button>

            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => void runAnalysis('suggest-tags')}
              className="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded bg-[var(--p-accent)] px-2.5 py-1 text-xs font-medium text-[var(--p-accent-ink)] disabled:opacity-60"
            >
              {loadingMode === 'suggest-tags' ? (
                <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Suggest Tags
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {error ? (
              <div
                role="alert"
                className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            ) : null}

            {!result && !error ? (
              <div className="rounded border border-dashed border-[var(--p-hairline)] bg-[var(--p-bg)] p-4 text-xs leading-relaxed text-[var(--p-muted)]">
                Choose <strong className="text-[var(--p-ink)]">Explain</strong>,{' '}
                <strong className="text-[var(--p-ink)]">Improve</strong>, or{' '}
                <strong className="text-[var(--p-ink)]">Suggest Tags</strong> above to inspect the active entry without losing your place in the editor or preview.
              </div>
            ) : null}

            {result ? (
              <div className="space-y-3 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--p-muted)]">
                    Analysis ({result.mode})
                  </span>
                  <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2 py-0.5 font-mono text-xs text-[var(--p-ink)]">
                    {result.source === 'openrouter'
                      ? 'OpenRouter Free AI'
                      : result.source === 'gemini'
                        ? 'Gemini AI'
                        : 'Smart Analyzer'}
                  </span>
                </div>

                <p className="text-sm text-[var(--p-ink)]">{result.summary}</p>

                {result.suggestions.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-5 text-xs text-[var(--p-muted)]">
                    {result.suggestions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}

                {result.suggestedTags.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--p-hairline)] pt-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {result.suggestedTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2 py-0.5 font-mono text-xs text-[var(--p-ink)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    {onApplyTags ? (
                      <button
                        type="button"
                        onClick={() => onApplyTags(result.suggestedTags)}
                        className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded bg-[var(--p-accent)] px-2.5 py-1 text-xs font-medium text-[var(--p-accent-ink)]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Apply Suggested Tags
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {result.improvedContent ? (
                  <div className="space-y-2 border-t border-[var(--p-hairline)] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--p-ink)]">
                        Suggested Revision
                      </span>
                      {onApplyContent ? (
                        <button
                          type="button"
                          onClick={() => onApplyContent(result.improvedContent!)}
                          className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded bg-[var(--p-accent)] px-2.5 py-1 text-xs font-medium text-[var(--p-accent-ink)]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Apply Improved Content
                        </button>
                      ) : null}
                    </div>
                    <pre className="max-h-56 overflow-x-auto whitespace-pre-wrap rounded border border-[var(--p-hairline)] bg-[var(--p-code-bg)] p-3 font-mono text-xs text-[var(--p-code-ink)]">
                      <code>{result.improvedContent}</code>
                    </pre>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </aside>
      ) : null}
    </>
  );
}
