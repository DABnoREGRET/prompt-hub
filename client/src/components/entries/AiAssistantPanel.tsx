import {
  Check,
  Copy,
  Loader2,
  PanelBottom,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { analyzeEntryWithAi } from '../../api/ai.api';
import { ApiClientError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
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

type CopyTarget = 'source' | 'revision' | 'summary' | 'tags';

const PROGRESS_STAGES = [
  'Preparing context',
  'Querying AI model',
  'Formatting insights',
] as const;

function getModeHeading(mode: AiAnalyzeMode): string {
  if (mode === 'explain') return 'Explaining entry...';
  if (mode === 'improve') return 'Improving structure & drafting revision...';
  return 'Extracting canonical tags...';
}

function getSourceCopyLabel(entryType: EntryType): string {
  if (entryType === 'PROMPT') return 'Copy Prompt';
  if (entryType === 'SKILL') return 'Copy SKILL.md';
  return 'Copy Snippet';
}

function countTemplateVariables(text: string): number {
  const matches = new Set<string>();
  const regex = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
  let match: RegExpExecArray | null = regex.exec(text);
  while (match !== null) {
    matches.add(match[1]);
    match = regex.exec(text);
  }
  return matches.size;
}

export function AiAssistantPanel({
  entryType,
  language,
  title,
  content,
  onApplyTags,
  onApplyContent,
}: AiAssistantPanelProps) {
  const { showToast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [dock, setDock] = useState<AiDockPosition>(() => getAiDockPreference());
  const [loadingMode, setLoadingMode] = useState<AiAnalyzeMode | null>(null);
  const [lastMode, setLastMode] = useState<AiAnalyzeMode | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAnalysisResult | null>(null);
  const [history, setHistory] = useState<AiAnalysisResult[]>([]);
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (!loadingMode) {
      setElapsedMs(0);
      return;
    }
    const startedAt = Date.now();
    setElapsedMs(0);
    const intervalId = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 200);
    return () => window.clearInterval(intervalId);
  }, [loadingMode]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const contextStats = useMemo(() => {
    const trimmed = content.trim();
    const lines = trimmed ? trimmed.split('\n').length : 0;
    const vars = countTemplateVariables(content);
    return { chars: content.length, lines, vars };
  }, [content]);

  const progressStageIndex = elapsedMs < 900 ? 0 : elapsedMs < 3500 ? 1 : 2;
  const progressPercent =
    progressStageIndex === 0 ? 28 : progressStageIndex === 1 ? 64 : 88;
  const elapsedSecondsLabel = `${(elapsedMs / 1000).toFixed(1)}s`;

  const changeDock = (nextDock: AiDockPosition) => {
    setDock(nextDock);
    setAiDockPreference(nextDock);
  };

  const copyToClipboard = async (
    text: string,
    target: CopyTarget,
    toastMessage: string,
  ) => {
    if (!text.trim()) {
      showToast('Nothing available to copy yet', 'info');
      return;
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      showToast(toastMessage, 'success');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 1800);
    } catch {
      showToast('Clipboard access unavailable in this browser context', 'error');
    }
  };

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoadingMode(null);
  };

  const handleClearResults = () => {
    setResult(null);
    setHistory([]);
    setError(null);
  };

  const runAnalysis = async (mode: AiAnalyzeMode) => {
    setIsOpen(true);
    setLastMode(mode);

    const trimmed = content.trim();
    if (trimmed.length < 10) {
      setError('Enter at least 10 characters of code, prompt, or SKILL.md text to run AI analysis.');
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoadingMode(mode);
    setError(null);
    try {
      const res = await analyzeEntryWithAi(
        {
          mode,
          entryType,
          language: language || 'plaintext',
          title,
          content: trimmed,
        },
        controller.signal,
      );
      if (controller.signal.aborted) {
        return;
      }
      setResult(res.analysis);
      setHistory((prev) =>
        [res.analysis, ...prev.filter((item) => item.mode !== res.analysis.mode)].slice(0, 3),
      );
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to run AI assistant analysis.',
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoadingMode(null);
      }
    }
  };

  const formatSummaryClipboardText = (analysis: AiAnalysisResult): string => {
    const sections = [`${analysis.summary}`];
    if (analysis.suggestions.length > 0) {
      sections.push(
        `Suggestions:\n${analysis.suggestions.map((item) => `- ${item}`).join('\n')}`,
      );
    }
    if (analysis.suggestedTags.length > 0) {
      sections.push(`Tags: ${analysis.suggestedTags.map((t) => `#${t}`).join(' ')}`);
    }
    return sections.join('\n\n');
  };

  const drawerPositionClass =
    dock === 'left'
      ? 'inset-y-0 left-0 w-full max-w-md border-r'
      : dock === 'bottom'
        ? 'inset-x-0 bottom-0 h-[58vh] max-h-[560px] min-h-[300px] border-t'
        : 'inset-y-0 right-0 w-full max-w-md border-l';

  const floatingLauncherClass =
    dock === 'left'
      ? 'left-0 top-1/2 -translate-y-1/2 rounded-r-md border-l-0 px-3 py-3'
      : dock === 'bottom'
        ? 'bottom-4 right-4 rounded-md px-3.5 py-2.5'
        : 'right-0 top-1/2 -translate-y-1/2 rounded-l-md border-r-0 px-3 py-3';

  const sourceCopyLabel = getSourceCopyLabel(entryType);

  return (
    <>
      <section
        aria-label="AI Snippet and Prompt Assistant Controls"
        className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--p-accent)] text-[var(--p-accent-ink)]">
              {loadingMode ? (
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 className="font-display text-sm font-medium text-[var(--p-ink)]">
                AI Vault Assistant
              </h2>
              <p className="text-xs text-[var(--p-muted)]">
                {loadingMode
                  ? `Running ${loadingMode} (${elapsedSecondsLabel})...`
                  : isOpen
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
          {loadingMode ? (
            <Loader2
              className="h-3.5 w-3.5 text-[var(--p-accent)] motion-safe:animate-spin"
              aria-hidden="true"
            />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-[var(--p-accent)]" aria-hidden="true" />
          )}
          <span>{loadingMode ? 'Analyzing...' : 'AI Panel'}</span>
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
                {loadingMode ? (
                  <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2 className="font-display text-sm font-medium text-[var(--p-ink)]">
                  AI Vault Assistant
                </h2>
                <p className="font-mono text-xs text-[var(--p-muted)]">
                  {entryType} · {language || 'plaintext'} · {contextStats.chars} chars ·{' '}
                  {contextStats.lines} lines
                  {contextStats.vars > 0 ? ` · ${contextStats.vars} vars` : ''}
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
                  className={`inline-flex h-8 w-8 items-center justify-center rounded text-xs ${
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
                  className={`inline-flex h-8 w-8 items-center justify-center rounded text-xs ${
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
                  className={`inline-flex h-8 w-8 items-center justify-center rounded text-xs ${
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

          <div className="space-y-2 border-b border-[var(--p-hairline)] bg-[var(--p-bg)] px-4 py-2.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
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

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={!content.trim()}
                  onClick={() =>
                    void copyToClipboard(
                      content,
                      'source',
                      `${sourceCopyLabel.replace('Copy ', '')} copied to clipboard`,
                    )
                  }
                  className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] disabled:opacity-50"
                >
                  {copiedTarget === 'source' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedTarget === 'source' ? 'Copied' : sourceCopyLabel}
                </button>

                {lastMode && loadingMode === null ? (
                  <button
                    type="button"
                    onClick={() => void runAnalysis(lastMode)}
                    className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Re-run
                  </button>
                ) : null}

                {(result || error || history.length > 0) && loadingMode === null ? (
                  <button
                    type="button"
                    onClick={handleClearResults}
                    className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-muted)] hover:border-rose-500/50 hover:text-[var(--p-ink)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </button>
                ) : null}
              </div>

              {history.length > 0 ? (
                <div
                  role="group"
                  aria-label="Recent AI runs"
                  className="flex flex-wrap items-center gap-1"
                >
                  {history.map((item) => {
                    const isActive = result?.mode === item.mode;
                    return (
                      <button
                        key={item.mode}
                        type="button"
                        aria-label={`History: ${item.mode}`}
                        aria-pressed={isActive}
                        onClick={() => setResult(item)}
                        className={`inline-flex min-h-[28px] items-center rounded border px-2 py-0.5 font-mono text-xs ${
                          isActive
                            ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                            : 'border-[var(--p-hairline)] bg-[var(--p-surface)] text-[var(--p-muted)] hover:text-[var(--p-ink)]'
                        }`}
                      >
                        {item.mode}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {loadingMode ? (
            <div
              role="progressbar"
              aria-label="AI analysis progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              className="h-1.5 w-full overflow-hidden bg-[var(--p-bg)]"
            >
              <div
                className="ai-progress-indeterminate h-full transition-[width] duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          ) : null}

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {loadingMode ? (
              <div
                role="status"
                aria-live="polite"
                className="space-y-3 rounded border border-[var(--p-accent)]/40 bg-[var(--p-bg)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Loader2
                      className="h-4 w-4 text-[var(--p-accent)] motion-safe:animate-spin"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[var(--p-ink)]">
                      {getModeHeading(loadingMode)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2 py-0.5 font-mono text-xs text-[var(--p-muted)]">
                      {elapsedSecondsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelAnalysis}
                      className="btn-tactile inline-flex min-h-[30px] items-center rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--p-ink)] hover:border-rose-500/60"
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <ol className="space-y-1.5">
                  {PROGRESS_STAGES.map((stageLabel, idx) => {
                    const isDone = idx < progressStageIndex;
                    const isCurrent = idx === progressStageIndex;
                    return (
                      <li
                        key={stageLabel}
                        className={`flex items-center gap-2 text-xs ${
                          isDone || isCurrent
                            ? 'text-[var(--p-ink)]'
                            : 'text-[var(--p-muted)]'
                        }`}
                      >
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full border font-mono text-[10px] ${
                            isDone
                              ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-500'
                              : isCurrent
                                ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                                : 'border-[var(--p-hairline)] bg-[var(--p-surface)] text-[var(--p-muted)]'
                          }`}
                          aria-hidden="true"
                        >
                          {isDone ? '✓' : idx + 1}
                        </span>
                        <span>{stageLabel}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
              >
                <span>{error}</span>
                {lastMode ? (
                  <button
                    type="button"
                    onClick={() => void runAnalysis(lastMode)}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded border border-rose-500/40 bg-[var(--p-surface)] px-2 py-0.5 text-xs font-medium text-[var(--p-ink)]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Retry
                  </button>
                ) : null}
              </div>
            ) : null}

            {!result && !error && !loadingMode ? (
              <div className="rounded border border-dashed border-[var(--p-hairline)] bg-[var(--p-bg)] p-4 text-xs leading-relaxed text-[var(--p-muted)]">
                Choose <strong className="text-[var(--p-ink)]">Explain</strong>,{' '}
                <strong className="text-[var(--p-ink)]">Improve</strong>, or{' '}
                <strong className="text-[var(--p-ink)]">Suggest Tags</strong> above, or use{' '}
                <strong className="text-[var(--p-ink)]">{sourceCopyLabel}</strong> to copy the current editor/entry content straight to your clipboard.
              </div>
            ) : null}

            {result ? (
              <div className="space-y-3 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--p-muted)]">
                    Analysis ({result.mode})
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2 py-0.5 font-mono text-xs text-[var(--p-ink)]">
                      {result.source === 'openrouter'
                        ? 'OpenRouter Free AI'
                        : result.source === 'gemini'
                          ? 'Gemini AI'
                          : 'Smart Analyzer'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyToClipboard(
                          formatSummaryClipboardText(result),
                          'summary',
                          'AI summary copied to clipboard',
                        )
                      }
                      className="btn-tactile inline-flex min-h-[28px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2 py-0.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                    >
                      {copiedTarget === 'summary' ? (
                        <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      Copy Summary
                    </button>
                  </div>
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            result.suggestedTags.map((t) => `#${t}`).join(' '),
                            'tags',
                            'Suggested tags copied to clipboard',
                          )
                        }
                        className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                      >
                        {copiedTarget === 'tags' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Copy Tags
                      </button>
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
                  </div>
                ) : null}

                {result.improvedContent ? (
                  <div className="space-y-2 border-t border-[var(--p-hairline)] pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--p-ink)]">
                        Suggested Revision
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              result.improvedContent!,
                              'revision',
                              'Suggested revision copied to clipboard',
                            )
                          }
                          className="btn-tactile inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)]"
                        >
                          {copiedTarget === 'revision' ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Copy Revision
                        </button>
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
