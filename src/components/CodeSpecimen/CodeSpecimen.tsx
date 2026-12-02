import { Check, Copy } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';
import { useMemo, useState } from 'react';
import type { CompilerCheck } from '../../types/quiz';

hljs.registerLanguage('cpp', cpp);

type CodeFontSize = 'sm' | 'md' | 'lg';

interface CodeSpecimenProps {
  code: string;
  filename: string;
  highlightLines?: number[];
  revealHighlights?: boolean;
  compilerCheck?: CompilerCheck;
}

function splitHighlightedHtmlByLines(html: string): string[] {
  const rawLines = html.split('\n');
  const openTags: string[] = [];
  const result: string[] = [];

  for (const rawLine of rawLines) {
    const prefix = openTags.join('');
    const tagRe = /<\/?span[^>]*>/g;
    let match: RegExpExecArray | null;
    while ((match = tagRe.exec(rawLine)) !== null) {
      const tag = match[0];
      if (tag.startsWith('</')) {
        openTags.pop();
      } else {
        openTags.push(tag);
      }
    }
    const suffix = '</span>'.repeat(openTags.length);
    result.push(`${prefix}${rawLine}${suffix}`);
  }

  return result;
}

const FONT_SIZE_CLASSES: Record<CodeFontSize, string> = {
  sm: 'text-[12.5px] leading-[1.65]',
  md: 'text-[13.5px] leading-[1.7]',
  lg: 'text-[15px] leading-[1.75]',
};

export function CodeSpecimen({
  code,
  filename,
  highlightLines = [],
  revealHighlights = false,
  compilerCheck,
}: CodeSpecimenProps) {
  const [fontSize, setFontSize] = useState<CodeFontSize>('md');
  const [copied, setCopied] = useState(false);

  const highlightedLines = useMemo(() => {
    const { value } = hljs.highlight(code, { language: 'cpp', ignoreIllegals: true });
    return splitHighlightedHtmlByLines(value);
  }, [code]);

  const highlightSet = useMemo(() => new Set(highlightLines), [highlightLines]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-code)]">
      {/* Quiet file header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-medium text-[var(--text-secondary)]">
            {filename}
          </span>
          {compilerCheck?.verified && (
            <span
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]"
              title="Đã kiểm chứng với g++ -std=c++17"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--semantic-pass)]" />
              g++17
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Cỡ chữ code"
          >
            {(['sm', 'md', 'lg'] as CodeFontSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] uppercase transition-colors ${
                  fontSize === sz
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="pressable inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--semantic-pass)]" />
                <span className="text-[var(--semantic-pass)]">Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Chép</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code viewport */}
      <div className={`overflow-x-auto py-3.5 font-mono ${FONT_SIZE_CLASSES[fontSize]}`}>
        <table className="w-full border-collapse">
          <tbody>
            {highlightedLines.map((lineHtml, idx) => {
              const lineNum = idx + 1;
              const isHighlighted = revealHighlights && highlightSet.has(lineNum);
              return (
                <tr
                  key={lineNum}
                  className={isHighlighted ? 'bg-[var(--code-line-highlight)]' : undefined}
                >
                  <td
                    className={`w-11 select-none pr-3.5 pl-3 text-right align-top font-mono text-xs ${
                      isHighlighted
                        ? 'font-semibold text-[var(--accent-primary)]'
                        : 'text-[var(--code-line-gutter)]'
                    }`}
                  >
                    {lineNum}
                  </td>
                  <td className="pr-5 align-top whitespace-pre">
                    <span
                      className="hljs"
                      // Safe: highlight.js escapes HTML entities before wrapping token spans
                      dangerouslySetInnerHTML={{ __html: lineHtml || ' ' }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {revealHighlights && highlightLines.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-secondary)]">
          Dòng trọng tâm:{' '}
          <span className="font-mono font-medium text-[var(--accent-primary)]">
            {highlightLines.map((n) => `L${n}`).join(', ')}
          </span>
        </div>
      )}
    </div>
  );
}
