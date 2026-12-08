import { ArrowLeft, Download, Moon, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Markdown, { type Components } from 'react-markdown';
import { buildNotesMarkdown, getDefaultNoteChapters, STUDY_NOTES } from '../data/studyNotes';
import type { ThemeMode } from '../types';

interface StudyNotesProps {
  hash: string;
  completedIds: ReadonlySet<string>;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const noteHeadings: Components = {
  h2({ children }) {
    const level = typeof children === 'string' ? children.match(/^((\d+)-\d+) /) : null;
    return <h3 id={level ? `notes/${level[2]}/${level[1]}` : undefined} tabIndex={-1}>{children}</h3>;
  },
};

export default function StudyNotes({ hash, completedIds, theme, onToggleTheme }: StudyNotesProps) {
  const [, chapterId, levelId] = hash.split('/');
  const { chapter, markdown, sections } =
    STUDY_NOTES.find(({ chapter }) => String(chapter.id) === chapterId) ?? STUDY_NOTES[0];
  const activeSection = sections.find(({ id }) => id === levelId);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  useEffect(() => {
    const section = activeSection && document.getElementById(hash.slice(1));
    if (section) {
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
    } else {
      titleRef.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [hash, activeSection]);

  const openExport = () => {
    setSelected(new Set(getDefaultNoteChapters(completedIds)));
    dialogRef.current?.showModal();
  };

  const download = () => {
    const markdown = buildNotesMarkdown(selected);
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Linux-Dojo-学习笔记.md';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    dialogRef.current?.close();
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-[var(--header-h)] items-center border-b border-hairline bg-canvas">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-5">
          <a href="#" className="tactile inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-ink-2 hover:bg-hover hover:text-ink">
            <ArrowLeft size={16} aria-hidden /> 返回道场
          </a>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
              className="tactile grid size-9 place-items-center rounded-md text-ink-2 hover:bg-hover hover:text-ink"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={openExport}
              className="tactile inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
            >
              <Download size={15} aria-hidden /> 导出笔记
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
        <aside className="self-start lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:max-h-[calc(100dvh_-_var(--header-h)_-_3rem)] lg:overflow-y-auto">
          <h1
            ref={titleRef}
            id={`notes/${chapter.id}`}
            tabIndex={-1}
            className="mb-3 scroll-mt-[calc(var(--header-h)+1rem)] px-1 text-lg font-semibold tracking-tight"
          >
            学习笔记
          </h1>
          <nav aria-label="笔记章节" className="grid grid-cols-2 gap-1 rounded-lg border border-hairline bg-surface p-1.5 lg:grid-cols-1">
            {STUDY_NOTES.map(({ chapter: entry }) => (
              <a
                key={entry.id}
                href={`#notes/${entry.id}`}
                aria-current={entry.id === chapter.id ? 'page' : undefined}
                className={[
                  'tactile flex min-h-9 items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm',
                  entry.id === chapter.id
                    ? 'border-accent-line bg-accent-soft font-semibold text-ink'
                    : 'border-transparent text-ink-2 hover:bg-hover hover:text-ink',
                ].join(' ')}
              >
                <span className="shrink-0 text-xs text-ink-3">第 {entry.id} 章</span>
                {entry.shortTitle}
              </a>
            ))}
          </nav>
        </aside>

        <article className="min-w-0 rounded-lg border border-hairline bg-surface px-4 py-6 shadow-e1 sm:px-8 sm:py-8">
          <h2 className="text-xl leading-tight font-semibold tracking-tight text-balance text-ink">{chapter.title}</h2>
          {chapter.status === 'coming-soon' && (
            <p className="mt-2 text-sm text-ink-3">关卡待开放。笔记中的示例可以在实际终端练习。</p>
          )}
          <nav aria-label="本章小节" className="mt-4 rounded-md border border-hairline bg-canvas p-3 sm:px-4">
            <ol className="grid gap-x-5 gap-y-0.5 sm:grid-cols-2">
              {sections.map((section) => (
                <li key={section.id} className="min-w-0">
                  <a
                    href={`#notes/${chapter.id}/${section.id}`}
                    aria-current={section.id === activeSection?.id ? 'location' : undefined}
                    className="flex min-h-9 items-baseline gap-2 rounded-sm px-1 py-1.5 text-sm text-ink-2 hover:text-accent aria-[current=location]:font-semibold aria-[current=location]:text-accent"
                  >
                    <span className="shrink-0 font-mono text-xs text-ink-3">{section.id}</span>
                    {chapter.status === 'playable'
                      ? <code className="min-w-0 break-words">{section.label}</code>
                      : <span>{section.label}</span>}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="study-notes-prose mt-6 max-w-3xl">
            <Markdown components={noteHeadings} skipHtml>{markdown}</Markdown>
          </div>
        </article>
      </main>

      <dialog
        ref={dialogRef}
        aria-labelledby="notes-export-title"
        className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-lg border border-line bg-surface p-0 text-ink shadow-e3 backdrop:bg-overlay"
      >
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-3">
          <h2 id="notes-export-title" className="text-md font-semibold">导出学习笔记</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="关闭导出"
            className="tactile grid size-8 place-items-center rounded-md text-ink-2 hover:bg-hover hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>
        <div className="mx-5 mt-3 mb-5">
          <div className="mb-2 flex items-center justify-between gap-2 text-sm">
            <p id="notes-export-chapters" className="text-ink-2">选择要导出的章节</p>
            <button
              type="button"
              onClick={() => setSelected(selected.size === STUDY_NOTES.length
                ? new Set()
                : new Set(STUDY_NOTES.map(({ chapter }) => chapter.id)))}
              className="tactile min-h-8 rounded-md px-2 font-medium text-accent hover:bg-hover"
            >
              {selected.size === STUDY_NOTES.length ? '清除选择' : '全选'}
            </button>
          </div>
          <fieldset aria-labelledby="notes-export-chapters" className="grid min-w-0 gap-1.5">
            {STUDY_NOTES.map(({ chapter: entry }) => {
              const completed = entry.levels.filter(({ id }) => completedIds.has(id)).length;
              return (
                <label key={entry.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md border border-hairline px-2.5 py-2 text-sm hover:bg-hover">
                  <input
                    type="checkbox"
                    checked={selected.has(entry.id)}
                    onChange={(event) => {
                      const next = new Set(selected);
                      if (event.target.checked) next.add(entry.id);
                      else next.delete(entry.id);
                      setSelected(next);
                    }}
                    className="size-4 shrink-0 accent-accent"
                  />
                  <span className="min-w-0 flex-1">第 {entry.id} 章 · {entry.shortTitle}</span>
                  <span className="shrink-0 text-xs text-ink-3">
                    {entry.status === 'playable' ? `已完成 ${completed}/${entry.levels.length}` : '关卡待开放'}
                  </span>
                </label>
              );
            })}
          </fieldset>
        </div>
        <div className="flex justify-end border-t border-hairline px-5 py-3">
          <button
            type="button"
            onClick={download}
            disabled={selected.size === 0}
            className="tactile inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-45"
          >
            <Download size={15} aria-hidden /> 下载 Markdown
          </button>
        </div>
      </dialog>
    </>
  );
}
