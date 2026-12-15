import { CheckCircle2, ChevronDown, Lightbulb, Terminal, XCircle } from 'lucide-react';
import { Fragment, useState } from 'react';
import type { Question } from '../../types/quiz';

interface ExplanationPanelProps {
  question: Question;
  isCorrect: boolean;
  xpEarned?: number;
}

export function InlineCodeText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[0.88em] text-[var(--text-primary)]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

export function ExplanationPanel({ question, isCorrect, xpEarned }: ExplanationPanelProps) {
  const [showCompilerLog, setShowCompilerLog] = useState(false);
  const [showRawNote, setShowRawNote] = useState(false);

  const { explanation, compilerCheck, rawNote } = question;

  return (
    <section
      aria-label="Giải thích đáp án"
      className="mt-6 space-y-5 border-t border-[var(--border-subtle)] pt-5"
    >
      {/* Clean Notion Callout verdict */}
      <div className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-callout)] p-4">
        <div className="flex items-start gap-2.5">
          {isCorrect ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-pass)]" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-fail)]" />
          )}
          <div>
            <p
              className={`text-xs font-semibold ${
                isCorrect ? 'text-[var(--semantic-pass)]' : 'text-[var(--semantic-fail)]'
              }`}
            >
              {isCorrect ? 'Chính xác' : 'Chưa đúng'}
            </p>
            <p className="mt-1 text-sm leading-relaxed font-medium text-[var(--text-primary)]">
              <InlineCodeText text={explanation.verdict} />
            </p>
          </div>
        </div>

        {typeof xpEarned === 'number' && xpEarned > 0 && (
          <span className="shrink-0 tabular-nums font-mono text-xs font-semibold text-[var(--accent-ink)]">
            +{xpEarned} XP
          </span>
        )}
      </div>

      {/* Step-by-step analysis */}
      {explanation.steps.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
            Phân tích từng bước
          </h4>
          <ol className="space-y-2 text-[14.5px] leading-relaxed text-[var(--text-primary)]">
            {explanation.steps.map((step, i) => {
              const cleaned = step.replace(/^\d+[.)]\s*/, '');
              return (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 tabular-nums font-mono text-xs font-semibold text-[var(--text-muted)]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="flex-1">
                    <InlineCodeText text={cleaned} />
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Distractor notes */}
      {explanation.whyOthersWrong.length > 0 && (
        <div>
          <h4 className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            Vì sao các phương án khác sai
          </h4>
          <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {explanation.whyOthersWrong.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--text-muted)]" />
                <span>
                  <InlineCodeText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Subtle callout takeaway */}
      <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--tint-blue)] px-4 py-3.5">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
        <p className="text-sm leading-relaxed text-[var(--text-primary)]">
          <span className="font-semibold text-[var(--accent-ink)]">Mẹo nhớ: </span>
          <InlineCodeText text={explanation.takeaway} />
        </p>
      </div>

      {/* Quiet disclosure links */}
      {(compilerCheck || (rawNote && rawNote.trim().length > 0)) && (
        <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs">
          {compilerCheck && (
            <button
              type="button"
              onClick={() => setShowCompilerLog((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <Terminal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Kết quả g++17 thật</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  showCompilerLog ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          {rawNote && rawNote.trim().length > 0 && (
            <button
              type="button"
              onClick={() => setShowRawNote((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <span>Ghi chú gốc Word</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  showRawNote ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>
      )}

      {showCompilerLog && compilerCheck && (
        <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
          {`[${compilerCheck.status}]${compilerCheck.output ? '\n' + compilerCheck.output : ' (Không có stdout)'}`}
        </pre>
      )}

      {showRawNote && rawNote && (
        <div className="rounded-lg bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {rawNote}
        </div>
      )}
    </section>
  );
}
