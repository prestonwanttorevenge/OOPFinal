import { CheckCircle2, ChevronDown, Lightbulb, Terminal, XCircle } from 'lucide-react';
import { Fragment, useState } from 'react';
import type { Question } from '../../types/quiz';

interface ExplanationPanelProps {
  question: Question;
  isCorrect: boolean;
  xpEarned?: number;
}

function InlineCodeText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-code)] px-1.5 py-0.5 font-mono text-[0.88em] text-[var(--accent-primary)]"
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
      className="mt-4 space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
    >
      {/* Verdict header */}
      <div
        className={`flex flex-wrap items-start justify-between gap-2 rounded-md border px-3.5 py-2.5 ${
          isCorrect
            ? 'border-[var(--semantic-pass)]/40 bg-[var(--semantic-pass-soft)]'
            : 'border-[var(--semantic-fail)]/40 bg-[var(--semantic-fail-soft)]'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isCorrect ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-pass)]" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-fail)]" />
          )}
          <div>
            <p
              className={`text-xs font-semibold uppercase tracking-wide ${
                isCorrect ? 'text-[var(--semantic-pass)]' : 'text-[var(--semantic-fail)]'
              }`}
            >
              {isCorrect ? 'Chính xác' : 'Chưa đúng'}
            </p>
            <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
              <InlineCodeText text={explanation.verdict} />
            </p>
          </div>
        </div>

        {typeof xpEarned === 'number' && xpEarned > 0 && (
          <span className="rounded border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-gold)]">
            +{xpEarned} XP
          </span>
        )}
      </div>

      {/* Step-by-step reasoning */}
      {explanation.steps.length > 0 && (
        <div>
          <h4 className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            Phân tích từng bước
          </h4>
          <ol className="space-y-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
            {explanation.steps.map((step, i) => {
              const cleaned = step.replace(/^\d+[.)]\s*/, '');
              return (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[var(--bg-elevated)] font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
                    {i + 1}
                  </span>
                  <span>
                    <InlineCodeText text={cleaned} />
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Distractors */}
      {explanation.whyOthersWrong.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-3">
          <h4 className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            Vì sao các phương án khác sai
          </h4>
          <ul className="space-y-1 text-sm leading-relaxed text-[var(--text-secondary)]">
            {explanation.whyOthersWrong.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--text-muted)]" />
                <span>
                  <InlineCodeText text={item} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Key exam takeaway */}
      <div className="rounded-md border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] px-3.5 py-2.5">
        <div className="flex items-start gap-2">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
          <div className="text-sm text-[var(--text-primary)]">
            <span className="font-semibold text-[var(--accent-gold)]">Mẹo nhớ đi thi: </span>
            <InlineCodeText text={explanation.takeaway} />
          </div>
        </div>
      </div>

      {/* Collapsible compiler log + Word note */}
      {(compilerCheck || (rawNote && rawNote.trim().length > 0)) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {compilerCheck && (
            <button
              type="button"
              onClick={() => setShowCompilerLog((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Terminal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Kết quả g++17 thật</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showCompilerLog ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          {rawNote && rawNote.trim().length > 0 && (
            <button
              type="button"
              onClick={() => setShowRawNote((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <span>Ghi chú gốc từ file Word</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showRawNote ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>
      )}

      {showCompilerLog && compilerCheck && (
        <pre className="overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
          {`[${compilerCheck.status}]${compilerCheck.output ? '\n' + compilerCheck.output : ' (Không có stdout)'}`}
        </pre>
      )}

      {showRawNote && rawNote && (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {rawNote}
        </div>
      )}
    </section>
  );
}
