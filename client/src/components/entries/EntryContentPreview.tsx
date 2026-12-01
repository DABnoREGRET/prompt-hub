import { Code2, Eye, FileCode2, Hash, Sparkles } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import type { EntryType } from '../../types/entry';

export interface ParsedFrontmatter {
  fields: Array<{ key: string; value: string }>;
  name?: string;
  description?: string;
  body: string;
}

export function parseFrontmatter(content: string): ParsedFrontmatter {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { fields: [], body: normalized };
  }

  const rawMeta = match[1];
  const body = match[2].trimStart();
  const fields: Array<{ key: string; value: string }> = [];

  for (const line of rawMeta.split('\n')) {
    const kv = line.match(/^\s*([a-zA-Z0-9_-]+)\s*:\s*(.+?)\s*$/);
    if (kv) {
      fields.push({
        key: kv[1].trim(),
        value: kv[2].trim().replace(/^["']|["']$/g, ''),
      });
    }
  }

  const name = fields.find((f) => f.key.toLowerCase() === 'name')?.value;
  const description = fields.find((f) => f.key.toLowerCase() === 'description')?.value;

  return { fields, name, description, body };
}

export function extractTemplateVariables(content: string): string[] {
  const regex = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
  const seen = new Set<string>();
  const ordered: string[] = [];
  let match: RegExpExecArray | null = regex.exec(content);
  while (match !== null) {
    const key = match[1];
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
    match = regex.exec(content);
  }
  return ordered;
}

function renderInlineTokens(text: string): ReactNode[] {
  const parts = text.split(/(\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (/^\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}$/.test(part)) {
      return (
        <span
          key={idx}
          className="mx-0.5 inline-block rounded border border-[var(--p-accent)]/50 bg-[var(--p-accent)]/15 px-1.5 py-0.5 font-mono text-xs font-medium text-[var(--p-ink)]"
        >
          {part}
        </span>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--p-ink)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function StructuredMarkdownBody({ body }: { body: string }) {
  const blocks = useMemo(() => {
    const lines = body.split('\n');
    const nodes: Array<
      | { kind: 'h1' | 'h2' | 'h3'; text: string }
      | { kind: 'ol'; items: string[] }
      | { kind: 'ul'; items: string[] }
      | { kind: 'code'; lang: string; text: string }
      | { kind: 'p'; text: string }
    > = [];

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1;
        nodes.push({ kind: 'code', lang, text: codeLines.join('\n') });
        continue;
      }

      if (trimmed.startsWith('### ')) {
        nodes.push({ kind: 'h3', text: trimmed.slice(4) });
        i += 1;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        nodes.push({ kind: 'h2', text: trimmed.slice(3) });
        i += 1;
        continue;
      }
      if (trimmed.startsWith('# ')) {
        nodes.push({ kind: 'h1', text: trimmed.slice(2) });
        i += 1;
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i += 1;
        }
        nodes.push({ kind: 'ol', items });
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i += 1;
        }
        nodes.push({ kind: 'ul', items });
        continue;
      }

      const paragraph: string[] = [line];
      i += 1;
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('```') &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !/^[-*]\s+/.test(lines[i].trim())
      ) {
        paragraph.push(lines[i]);
        i += 1;
      }
      nodes.push({ kind: 'p', text: paragraph.join('\n') });
    }

    return nodes;
  }, [body]);

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-[var(--p-muted)]">No instruction body provided.</p>
    );
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed text-[var(--p-ink)]">
      {blocks.map((block, index) => {
        if (block.kind === 'h1') {
          return (
            <h3
              key={index}
              className="font-display text-lg font-medium tracking-tight text-[var(--p-ink)]"
            >
              {renderInlineTokens(block.text)}
            </h3>
          );
        }
        if (block.kind === 'h2') {
          return (
            <h4
              key={index}
              className="border-b border-[var(--p-hairline)] pb-1 font-display text-base font-medium text-[var(--p-ink)]"
            >
              {renderInlineTokens(block.text)}
            </h4>
          );
        }
        if (block.kind === 'h3') {
          return (
            <h5
              key={index}
              className="font-mono text-xs font-semibold uppercase tracking-wide text-[var(--p-accent)]"
            >
              {renderInlineTokens(block.text)}
            </h5>
          );
        }
        if (block.kind === 'ol') {
          return (
            <ol
              key={index}
              className="list-decimal space-y-1.5 pl-5 text-sm text-[var(--p-ink)]"
            >
              {block.items.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInlineTokens(item)}
                </li>
              ))}
            </ol>
          );
        }
        if (block.kind === 'ul') {
          return (
            <ul
              key={index}
              className="list-disc space-y-1.5 pl-5 text-sm text-[var(--p-ink)]"
            >
              {block.items.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInlineTokens(item)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === 'code') {
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded border border-[var(--p-hairline)] bg-[var(--p-code-bg)] p-3 font-mono text-xs leading-relaxed text-[var(--p-code-ink)]"
            >
              <code>{block.text}</code>
            </pre>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--p-ink)]">
            {renderInlineTokens(block.text)}
          </p>
        );
      })}
    </div>
  );
}

interface EntryContentPreviewProps {
  entryType: EntryType;
  language: string;
  content: string;
  heading?: string;
}

export function EntryContentPreview({
  entryType,
  language,
  content,
  heading,
}: EntryContentPreviewProps) {
  const [viewMode, setViewMode] = useState<'preview' | 'raw'>(
    entryType === 'SNIPPET' ? 'raw' : 'preview',
  );

  const parsed = useMemo(() => parseFrontmatter(content), [content]);
  const variables = useMemo(() => extractTemplateVariables(content), [content]);
  const lines = useMemo(() => content.replace(/\r\n/g, '\n').split('\n'), [content]);
  const estimatedTokens = useMemo(
    () => Math.max(1, Math.ceil(content.length / 4)),
    [content],
  );

  const defaultHeading =
    entryType === 'SKILL'
      ? 'SKILL.md Portable Definition'
      : entryType === 'PROMPT'
        ? 'Prompt Template Inspector'
        : 'Source Code Viewer';

  return (
    <section className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--p-hairline)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--p-muted)]">
            {heading ?? defaultHeading}
          </h2>
          <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--p-muted)]">
            {language}
          </span>
          <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--p-muted)]">
            {lines.length} {lines.length === 1 ? 'line' : 'lines'}
          </span>
          <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--p-muted)]">
            ~{estimatedTokens} tokens
          </span>
          {variables.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded border border-[var(--p-accent)]/40 bg-[var(--p-accent)]/10 px-2 py-0.5 font-mono text-[11px] text-[var(--p-ink)]">
              <Sparkles className="h-3 w-3 text-[var(--p-accent)]" aria-hidden="true" />
              {variables.length} {variables.length === 1 ? 'var' : 'vars'}
            </span>
          ) : null}
        </div>

        <div
          className="inline-flex rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] p-0.5"
          role="group"
          aria-label="Content preview mode"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'preview'}
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
              viewMode === 'preview'
                ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                : 'text-[var(--p-muted)] hover:text-[var(--p-ink)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Formatted Preview
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'raw'}
            onClick={() => setViewMode('raw')}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
              viewMode === 'raw'
                ? 'bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                : 'text-[var(--p-muted)] hover:text-[var(--p-ink)]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Raw Source
          </button>
        </div>
      </div>

      {viewMode === 'preview' ? (
        <div className="space-y-4">
          {parsed.fields.length > 0 ? (
            <div className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] p-4">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--p-accent)]">
                <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                SKILL.md Frontmatter Manifest
              </div>
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {parsed.fields.map((field) => (
                  <div
                    key={field.key}
                    className="rounded border border-[var(--p-hairline)] bg-[var(--p-surface)] px-3 py-2"
                  >
                    <dt className="font-mono text-[11px] uppercase tracking-wide text-[var(--p-muted)]">
                      {field.key}
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-[var(--p-ink)]">
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          {variables.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-2">
              <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--p-muted)]">
                <Hash className="h-3 w-3" aria-hidden="true" />
                Detected variables:
              </span>
              {variables.map((v) => (
                <span
                  key={v}
                  className="rounded border border-[var(--p-accent)]/40 bg-[var(--p-accent)]/15 px-2 py-0.5 font-mono text-xs text-[var(--p-ink)]"
                >
                  {`{{${v}}}`}
                </span>
              ))}
            </div>
          ) : null}

          {entryType === 'SNIPPET' ? (
            <div role="region" tabIndex={0} aria-label="Formatted code content" className="overflow-x-auto rounded border border-[var(--p-hairline)] bg-[var(--p-code-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--p-code-ink)] sm:text-sm">
              {lines.map((line, index) => (
                <div key={index} className="flex gap-4">
                  <span className="w-7 shrink-0 select-none text-right text-white/75">
                    {index + 1}
                  </span>
                  <span className="whitespace-pre-wrap break-words">{line || ' '}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] p-4 sm:p-5">
              <StructuredMarkdownBody body={parsed.body} />
            </div>
          )}
        </div>
      ) : (
        <div role="region" tabIndex={0} aria-label="Raw source code" className="overflow-x-auto rounded border border-[var(--p-hairline)] bg-[var(--p-code-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--p-code-ink)] sm:text-sm">
          <pre className="whitespace-pre-wrap">
            <code>
              {lines.map((line, index) => (
                <span key={index} className="flex gap-4">
                  <span className="w-7 shrink-0 select-none text-right text-white/75">
                    {index + 1}
                  </span>
                  <span className="flex-1 break-words">{line || ' '}</span>
                </span>
              ))}
            </code>
          </pre>
        </div>
      )}
    </section>
  );
}
