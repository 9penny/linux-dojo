import { ArrowRight, BookOpen, Check, Lock, X } from 'lucide-react';
import type { ChapterSpec } from '../types';

export interface ChapterDrawerProps {
  open: boolean;
  chapters: ChapterSpec[];
  currentLevelId: string;
  completedIds: Set<string>;
  onSelectLevel: (levelId: string) => void;
  onClose: () => void;
}

export function ChapterDrawer({
  open,
  chapters,
  currentLevelId,
  completedIds,
  onSelectLevel,
  onClose,
}: ChapterDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Linux Dojo 10 章课程目录"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay transition-opacity"
        onClick={onClose}
        aria-hidden
      />

      {/* Drawer body */}
      <aside className="animate-fade-up relative z-10 flex h-full w-full max-w-md flex-col border-r border-line bg-surface shadow-e3">
        <header className="flex items-center justify-between border-b border-hairline bg-raised px-5 py-3.5">
          <div>
            <p className="eyebrow">CURRICULUM · 10 章 55 关</p>
            <h2 className="mt-0.5 text-md font-semibold text-ink">Linux Dojo 全景目录</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭目录"
            className="tactile grid size-8 place-items-center rounded-md border border-transparent text-ink-2 hover:bg-hover hover:text-ink"
          >
            <X size={16} />
          </button>
        </header>

        <a
          href="#notes"
          onClick={onClose}
          className="tactile mx-4 mt-4 flex min-h-10 shrink-0 items-center gap-2 rounded-md border border-accent-line bg-accent-soft px-3 py-2 text-sm font-semibold text-ink hover:bg-hover"
        >
          <BookOpen size={16} className="text-accent" aria-hidden />
          学习笔记
          <ArrowRight size={15} className="ml-auto text-accent" aria-hidden />
        </a>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {chapters.map((ch) => {
            const doneInChapter = ch.levels.filter((l) => completedIds.has(l.id)).length;
            const playable = ch.status === 'playable';

            return (
              <section
                key={ch.id}
                className="rounded-lg border border-hairline bg-canvas/50 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="eyebrow">
                      CH {String(ch.id).padStart(2, '0')} · {ch.stage}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-ink">{ch.title}</h3>
                    <p className="mt-0.5 text-xs text-ink-3">{ch.tagline}</p>
                  </div>
                  {playable ? (
                    <span className="shrink-0 rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-2xs tabular-nums text-ink-2">
                      {doneInChapter}/{ch.levelCount}
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-hairline bg-raised px-2 py-0.5 font-mono text-2xs text-ink-3">
                      <Lock size={10} /> 待开放
                    </span>
                  )}
                </div>

                {playable ? (
                  <ol className="mt-3 space-y-1">
                    {ch.levels.map((lv) => {
                      const active = lv.id === currentLevelId;
                      const done = completedIds.has(lv.id);
                      return (
                        <li key={lv.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectLevel(lv.id);
                              onClose();
                            }}
                            className={[
                              'tactile flex w-full items-center gap-2.5 rounded-md border px-2.5 py-2 text-left text-xs',
                              active
                                ? 'border-accent-line bg-accent-soft text-ink font-medium'
                                : 'border-transparent hover:bg-hover text-ink-2 hover:text-ink',
                            ].join(' ')}
                          >
                            <span
                              className={[
                                'grid size-4 shrink-0 place-items-center rounded-xs border font-mono text-[10px]',
                                done
                                  ? 'border-ok bg-ok text-ink-inverse'
                                  : active
                                    ? 'border-accent text-accent'
                                    : 'border-line text-ink-3',
                              ].join(' ')}
                            >
                              {done ? <Check size={10} strokeWidth={2.5} /> : lv.index}
                            </span>
                            <span className="min-w-0 flex-1 truncate">{lv.title}</span>
                            <code className="shrink-0 font-mono text-2xs text-ink-3">
                              {lv.subtitle}
                            </code>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {(ch.previewTopics ?? []).map((topic) => (
                      <span
                        key={topic}
                        className="rounded-xs border border-hairline bg-surface px-2 py-0.5 font-mono text-2xs text-ink-3"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
