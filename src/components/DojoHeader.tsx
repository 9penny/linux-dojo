import { LayoutList, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ChapterSpec, LevelSpec, ThemeMode } from '../types';

/**
 * Canonical exemplar · Header chrome.
 * Rules this file demonstrates (see DESIGN.md §6):
 *  - 52px hairline-bottom bar, no gradients, no blur glass.
 *  - Mono for identifiers & numerals, CJK sans for names.
 *  - Icon buttons: 32px square, ≥ 4.5:1 ink, tactile 1px press, aria-pressed for toggles.
 */
export interface DojoHeaderProps {
  chapter: ChapterSpec;
  level: LevelSpec | null;
  /** Levels completed across the whole curriculum. */
  completedCount: number;
  /** Total levels across all chapters (incl. coming-soon), e.g. 55. */
  totalCount: number;
  theme: ThemeMode;
  soundEnabled: boolean;
  drawerOpen?: boolean;
  onOpenChapters: () => void;
  onResetLevel: () => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function DojoHeader({
  chapter,
  level,
  completedCount,
  totalCount,
  theme,
  soundEnabled,
  drawerOpen = false,
  onOpenChapters,
  onResetLevel,
  onToggleSound,
  onToggleTheme,
}: DojoHeaderProps) {
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <header
      className="sticky top-0 z-20 flex h-[var(--header-h)] shrink-0 items-center gap-3 border-b border-hairline bg-canvas px-3 sm:px-4"
      role="banner"
    >
      {/* Chapter drawer */}
      <IconButton
        label="打开章节目录"
        onClick={onOpenChapters}
        active={drawerOpen}
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
      >
        <LayoutList size={16} strokeWidth={1.75} />
      </IconButton>

      {/* Brand mark — vermilion seal + mono wordmark */}
      <a href="./" className="group flex items-center gap-2 rounded-sm" aria-label="Linux Dojo 首页">
        <span
          aria-hidden
          className="grid size-7 place-items-center rounded-sm bg-accent font-mono text-[13px] font-bold leading-none text-accent-ink shadow-e1 transition-transform duration-150 ease-dojo group-hover:-rotate-3"
        >
          道
        </span>
        <span className="hidden font-mono text-sm font-semibold tracking-tight text-ink md:inline">
          linux<span className="text-accent">/</span>dojo
        </span>
      </a>

      <span aria-hidden className="mx-1 hidden h-5 w-px bg-hairline md:block" />

      {/* Breadcrumb */}
      <nav aria-label="当前位置" className="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <span className="eyebrow shrink-0 !text-ink-3">CH {pad2(chapter.id)}</span>
        <span className="hidden truncate text-ink-2 lg:inline">{chapter.shortTitle}</span>
        {level && (
          <>
            <span aria-hidden className="shrink-0 font-mono text-ink-3">
              /
            </span>
            <span className="shrink-0 font-mono text-xs tabular-nums text-ink-3">
              {chapter.id}-{level.index}
            </span>
            <span className="truncate font-medium text-ink" aria-current="page">
              {level.title}
            </span>
          </>
        )}
      </nav>

      {/* Progress pill */}
      <div
        className="hidden items-center gap-2 rounded-full border border-hairline bg-surface py-1 pr-3 pl-1.5 sm:flex"
        role="progressbar"
        aria-label="总进度"
        aria-valuemin={0}
        aria-valuemax={totalCount}
        aria-valuenow={completedCount}
        aria-valuetext={`已完成 ${completedCount} / ${totalCount} 关`}
      >
        <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-active">
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-ok transition-[width] duration-300 ease-dojo"
            style={{ width: `${pct}%` }}
          />
        </span>
        <span className="font-mono text-xs tabular-nums text-ink-2">
          <span className="text-ink">{pad2(completedCount)}</span>
          <span className="text-ink-3">/{totalCount}</span>
        </span>
      </div>

      <div className="flex items-center gap-1">
        <IconButton label="重置本关" onClick={onResetLevel} disabled={!level}>
          <RotateCcw size={15} strokeWidth={1.75} />
        </IconButton>
        <IconButton
          label={soundEnabled ? '关闭按键音效' : '开启按键音效'}
          onClick={onToggleSound}
          pressed={soundEnabled}
        >
          {soundEnabled ? (
            <Volume2 size={16} strokeWidth={1.75} />
          ) : (
            <VolumeX size={16} strokeWidth={1.75} className="text-ink-3" />
          )}
        </IconButton>
        <IconButton
          label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
        </IconButton>
      </div>
    </header>
  );
}

interface IconButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  /** Toggle semantics (aria-pressed) + active look. */
  pressed?: boolean;
  /** Active look only (e.g. drawer open, announced via aria-expanded). */
  active?: boolean;
  disabled?: boolean;
  'aria-haspopup'?: 'dialog';
  'aria-expanded'?: boolean;
}

function IconButton({ label, onClick, children, pressed, active, disabled, ...aria }: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      {...aria}
      className={[
        'tactile grid size-8 shrink-0 place-items-center rounded-md border text-ink-2',
        'hover:bg-hover hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent',
        pressed || active ? 'border-line bg-raised text-ink' : 'border-transparent',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
