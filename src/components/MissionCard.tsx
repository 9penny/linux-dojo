import { ArrowRight, BookOpen, ChevronDown, Lightbulb, MonitorSmartphone } from 'lucide-react';
import { Fragment, useId, useMemo, useState, type ReactNode } from 'react';
import type { ChapterSpec, LevelSpec } from '../types';

/**
 * Canonical exemplar · Mission card (left pane, top).
 * Demonstrates (DESIGN.md §6): CJK prose rhythm, auto mono-tokenising of shell
 * words, semantic goal states, progressive disclosure, seal-stamp success.
 *
 * Mount with `key={level.id}` so hint disclosure resets per level.
 */
export interface MissionCardProps {
  chapter: ChapterSpec;
  level: LevelSpec;
  /** goal.id → satisfied. Computed by the shell from goal.check(). */
  goalStatus: Record<string, boolean>;
  /** All goals satisfied. */
  solved: boolean;
  /** Present when a next playable level exists. */
  onNextLevel?: () => void;
  /** e.g. "2-1 · 路径的艺术" */
  nextLevelLabel?: string;
  notesHref: string;
  /** Fired when a hint is revealed (analytics / sound). */
  onRevealHint?: (index: number) => void;
}

export function MissionCard({
  chapter,
  level,
  goalStatus,
  solved,
  onNextLevel,
  nextLevelLabel,
  notesHref,
  onRevealHint,
}: MissionCardProps) {
  const [revealed, setRevealed] = useState(0);
  const [hintsOpen, setHintsOpen] = useState(false);
  const hintsId = useId();

  const vocab = useMemo(() => buildShellVocab(level), [level]);
  const doneCount = level.goals.filter((g) => goalStatus[g.id]).length;

  const revealNext = () => {
    if (revealed >= level.hints.length) return;
    setHintsOpen(true);
    setRevealed(revealed + 1);
    onRevealHint?.(revealed);
  };

  return (
    <article
      aria-labelledby={`${hintsId}-title`}
      className="relative overflow-hidden rounded-lg border border-hairline bg-surface shadow-e1"
    >
      {/* ── Level header ─────────────────────────────────────────── */}
      <header className="flex items-start gap-4 px-5 pt-4 pb-3">
        <div className="min-w-0 flex-1">
          <p className="eyebrow flex items-center gap-2">
            <span>
              CH {String(chapter.id).padStart(2, '0')} · LV {level.index}/{chapter.levelCount}
            </span>
            <span aria-hidden className="h-px w-4 bg-line" />
            <span className="normal-case tracking-normal">{chapter.stage}</span>
          </p>
          <h1
            id={`${hintsId}-title`}
            className="mt-1.5 text-lg leading-tight font-semibold tracking-tight text-ink text-balance"
          >
            {level.title}
          </h1>
        </div>
        <code className="mt-0.5 shrink-0 rounded-sm border border-accent-line bg-accent-soft px-2 py-1 font-mono text-xs font-medium text-accent">
          {level.subtitle}
        </code>
      </header>

      {/* ── Concept callout ─────────────────────────────────────── */}
      <section className="mx-5 border-l-2 border-info bg-info-soft py-2.5 pr-3 pl-3.5">
        <p className="eyebrow !text-info mb-1">概念 · CONCEPT</p>
        <p className="prose-zh !text-ink">{renderShellText(level.concept, vocab)}</p>
      </section>

      {/* ── Briefing ────────────────────────────────────────────── */}
      <p className="prose-zh px-5 pt-3">{renderShellText(level.briefing, vocab)}</p>

      {/* ── Goals checklist ─────────────────────────────────────── */}
      <section className="px-5 pt-4" aria-label="本关目标">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="eyebrow">目标 · GOALS</h2>
          <span className="font-mono text-xs tabular-nums text-ink-3" aria-live="polite">
            <span className={doneCount === level.goals.length ? 'text-ok' : 'text-ink-2'}>{doneCount}</span>/
            {level.goals.length}
          </span>
        </div>
        <ol className="flex flex-col gap-1">
          {level.goals.map((goal, i) => (
            <GoalRow key={goal.id} index={i + 1} done={!!goalStatus[goal.id]}>
              {renderShellText(goal.label, vocab)}
            </GoalRow>
          ))}
        </ol>
      </section>

      {/* ── Progressive hints ───────────────────────────────────── */}
      {level.hints.length > 0 && (
        <section className="mx-5 mt-4 border-t border-hairline pt-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => revealed > 0 && setHintsOpen((o) => !o)}
              aria-expanded={hintsOpen && revealed > 0}
              aria-controls={`${hintsId}-hints`}
              disabled={revealed === 0}
              className="tactile flex items-center gap-1.5 rounded-sm text-sm text-ink-2 hover:text-ink disabled:cursor-default disabled:hover:text-ink-2"
            >
              <Lightbulb size={14} strokeWidth={1.75} className="text-warn" />
              <span>提示</span>
              <span className="font-mono text-xs tabular-nums text-ink-3">
                {revealed}/{level.hints.length}
              </span>
              {revealed > 0 && (
                <ChevronDown
                  size={14}
                  className={`text-ink-3 transition-transform duration-200 ease-dojo ${hintsOpen ? 'rotate-180' : ''}`}
                />
              )}
            </button>
            {revealed < level.hints.length && !solved && (
              <button
                type="button"
                onClick={revealNext}
                className="tactile rounded-sm border border-line px-2.5 py-1 text-xs font-medium text-ink-2 hover:border-warn-line hover:bg-warn-soft hover:text-warn"
              >
                {revealed === 0 ? '给我一点提示' : '再来一条'}
              </button>
            )}
          </div>
          {hintsOpen && revealed > 0 && (
            <ol id={`${hintsId}-hints`} className="mt-2 flex flex-col gap-1.5">
              {level.hints.slice(0, revealed).map((hint, i) => (
                <li
                  key={i}
                  className="animate-fade-up flex gap-2.5 rounded-sm bg-warn-soft px-3 py-2 text-sm leading-relaxed text-ink"
                >
                  <span className="mt-px font-mono text-xs tabular-nums text-warn">{i + 1}.</span>
                  <span className="font-prose">{renderShellText(hint, vocab)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* ── WSL tip badge ───────────────────────────────────────── */}
      {level.wslTip && (
        <aside className="mx-5 mt-3 flex items-start gap-2 rounded-sm border border-hairline bg-raised px-3 py-2">
          <span className="mt-px inline-flex shrink-0 items-center gap-1 rounded-xs bg-sunken px-1.5 py-0.5 font-mono text-2xs font-semibold tracking-wide text-sem-executable">
            <MonitorSmartphone size={11} strokeWidth={2} aria-hidden />
            WSL
          </span>
          <p className="text-sm leading-relaxed text-ink-2">{renderShellText(level.wslTip, vocab)}</p>
        </aside>
      )}

      <div className="h-5" />

      {/* ── Solved banner ───────────────────────────────────────── */}
      {solved && (
        <footer
          role="status"
          className="animate-fade-up flex flex-wrap items-center gap-2 border-t border-ok-line bg-ok-soft px-5 py-3.5 sm:gap-3"
        >
          <span
            aria-hidden
            className="animate-seal grid size-10 shrink-0 place-items-center rounded-sm border-2 border-accent font-mono text-sm font-bold text-accent"
          >
            過
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-md font-semibold text-ink">本关通过</p>
            <p className="truncate text-sm text-ink-2">
              {nextLevelLabel ? `下一关 · ${nextLevelLabel}` : '本章已全部完成，去目录挑选下一站。'}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <a
              href={notesHref}
              className="tactile inline-flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-hover"
            >
              <BookOpen size={15} aria-hidden /> 本关笔记
            </a>
            {onNextLevel && (
              <button
                type="button"
                onClick={onNextLevel}
                className="tactile group inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-accent-ink shadow-e1 hover:bg-accent-hover"
              >
                下一关
                <ArrowRight size={15} strokeWidth={2} className="transition-transform duration-150 ease-dojo group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        </footer>
      )}
    </article>
  );
}

/* ─────────────────────────────────────────────────────────────── */

function GoalRow({ index, done, children }: { index: number; done: boolean; children: ReactNode }) {
  return (
    <li
      className={[
        'flex items-start gap-3 rounded-md px-2 py-1.5 transition-colors duration-200 ease-dojo',
        done ? 'bg-ok-soft' : '',
      ].join(' ')}
    >
      <span
        aria-hidden
        className={[
          'mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-xs border transition-colors duration-200',
          done ? 'animate-check-pop border-ok bg-ok text-ink-inverse' : 'border-line-strong text-transparent',
        ].join(' ')}
      >
        {done ? (
          <svg viewBox="0 0 12 12" className="size-3" fill="none">
            <path
              d="M2.5 6.2 5 8.5l4.5-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-check-draw"
            />
          </svg>
        ) : (
          <span className="font-mono text-[10px] leading-none text-ink-3">{index}</span>
        )}
      </span>
      <span className={`text-sm leading-relaxed ${done ? 'text-ink-2' : 'text-ink'}`}>
        <span className="sr-only">{done ? '已完成：' : '未完成：'}</span>
        {children}
      </span>
    </li>
  );
}

/**
 * Words that should render as mono code tokens: everything from the solution,
 * the subtitle, plus anything that looks like a path / flag / dotfile.
 */
function buildShellVocab(level: LevelSpec): Set<string> {
  const words = `${level.solution} ${level.subtitle}`
    .split(/[\s&|;]+/)
    .map((w) => w.trim())
    .filter((w) => /^[\x21-\x7e]{2,}$/.test(w) && !/^(and|or)$/i.test(w));
  return new Set(words);
}

const SHELL_TOKEN = /([A-Za-z0-9_.~/\-+:=*$]+)/g;
const LOOKS_LIKE_SHELL = /^(?:[.~/][\w.\-/~]*|-{1,2}[A-Za-z][\w-]*|[\w-]+\.[A-Za-z0-9]{1,6}|\$\w+)$/;

function renderShellText(text: string, vocab: Set<string>): ReactNode {
  const parts = text.split(SHELL_TOKEN);
  return parts.map((part, i) => {
    if (i % 2 === 1 && part.length > 0 && (vocab.has(part) || (LOOKS_LIKE_SHELL.test(part) && part !== '.'))) {
      return (
        <code key={i} className="code-inline">
          {part}
        </code>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}
