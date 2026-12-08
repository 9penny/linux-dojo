import { ArrowRight, BookOpen, Eye, Terminal as TerminalIcon } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTERS, getAllPlayableLevels } from './data/curriculum';
import { executeCommand } from './engine/bash';
import { formatPromptPath, makeFile, setNode } from './engine/vfs';
import { soundEngine } from './engine/sound';
import type { VimState } from './engine/vimEngine';
import type { ShellState, TerminalLine, ThemeMode } from './types';
import { DojoHeader } from './components/DojoHeader';
import { MissionCard } from './components/MissionCard';
import { TerminalPane } from './components/TerminalPane';
import { EditorSandbox } from './components/EditorSandbox';
import { VisualizerPane } from './components/VisualizerPane';
import { ChapterDrawer } from './components/ChapterDrawer';

const STORAGE_COMPLETED = 'linux-dojo:completed-v1';
const STORAGE_THEME = 'linux-dojo:theme-v1';
const StudyNotes = lazy(() => import('./components/StudyNotes'));

type MobileTab = 'terminal' | 'mission' | 'visualizer';

interface ActiveEditorSession {
  editor: 'nano' | 'vim';
  filePath: string;
  initialContent: string;
}

function loadCompleted(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_COMPLETED);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export default function App() {
  const playableLevels = useMemo(() => getAllPlayableLevels(), []);
  const totalCurriculumLevels = useMemo(
    () => CHAPTERS.reduce((sum, ch) => sum + ch.levelCount, 0),
    [],
  );

  const [theme, setTheme] = useState<ThemeMode>(loadTheme);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('terminal');
  const [completedIds, setCompletedIds] = useState<Set<string>>(loadCompleted);
  const [currentLevelId, setCurrentLevelId] = useState<string>(playableLevels[0].id);
  const [hash, setHash] = useState(() => window.location.hash);
  const notesOpen = /^#notes(?:\/|$)/.test(hash);

  const currentLevel = useMemo(
    () => playableLevels.find((l) => l.id === currentLevelId) ?? playableLevels[0],
    [playableLevels, currentLevelId],
  );
  const currentChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === currentLevel.chapterId) ?? CHAPTERS[0],
    [currentLevel],
  );
  const levelNotesHref = `#notes/${currentChapter.id}/${currentLevel.id}`;
  const nextLevel = useMemo(() => {
    const idx = playableLevels.findIndex((l) => l.id === currentLevel.id);
    return idx >= 0 && idx + 1 < playableLevels.length ? playableLevels[idx + 1] : null;
  }, [playableLevels, currentLevel]);

  const [shellState, setShellState] = useState<ShellState>(() => currentLevel.setup());
  const [executedCommands, setExecutedCommands] = useState<string[]>([]);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    {
      id: 'welcome',
      kind: 'system',
      text: `Linux Dojo · 已加载关卡 ${currentLevel.id}「${currentLevel.title}」（输入 help 查看本关命令）`,
    },
  ]);
  const [activeEditor, setActiveEditor] = useState<ActiveEditorSession | null>(null);
  const [vimState, setVimState] = useState<VimState | null>(null);
  const [lastKeycap, setLastKeycap] = useState<string | null>(null);

  const lineCounter = useRef(1);
  const celebratedLevelRef = useRef<string | null>(null);

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#11100e' : '#f3efe6');
    }
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPLETED, JSON.stringify([...completedIds]));
    } catch {
      // ignore
    }
  }, [completedIds]);

  const resetToLevel = (levelId: string) => {
    const target = playableLevels.find((l) => l.id === levelId) ?? playableLevels[0];
    setCurrentLevelId(target.id);
    setShellState(target.setup());
    setExecutedCommands([]);
    setActiveEditor(null);
    setVimState(null);
    setLastKeycap(null);
    setMobileTab('terminal');
    celebratedLevelRef.current = null;
    setTerminalLines([
      {
        id: `init-${Date.now()}`,
        kind: 'system',
        text: `Linux Dojo · 已加载关卡 ${target.id}「${target.title}」（输入 help 查看本关命令）`,
      },
    ]);
  };

  const goalStatus = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const goal of currentLevel.goals) {
      map[goal.id] = goal.check(shellState, executedCommands);
    }
    return map;
  }, [currentLevel, shellState, executedCommands]);

  const doneCount = useMemo(
    () => currentLevel.goals.filter((g) => goalStatus[g.id]).length,
    [currentLevel, goalStatus],
  );

  const solved = useMemo(
    () => currentLevel.goals.length > 0 && doneCount === currentLevel.goals.length,
    [currentLevel, doneCount],
  );

  const nextUnfinishedGoal = useMemo(
    () => currentLevel.goals.find((g) => !goalStatus[g.id]) ?? null,
    [currentLevel, goalStatus],
  );

  useEffect(() => {
    if (solved && celebratedLevelRef.current !== currentLevel.id) {
      celebratedLevelRef.current = currentLevel.id;
      soundEngine.playSuccess();
      setCompletedIds((prev) => {
        if (prev.has(currentLevel.id)) return prev;
        const next = new Set(prev);
        next.add(currentLevel.id);
        return next;
      });
    }
  }, [solved, currentLevel.id]);

  const nextLineId = () => `l-${lineCounter.current++}`;

  const handleRunCommand = (raw: string) => {
    const promptPath = formatPromptPath(shellState.cwd, shellState.home);
    const trimmed = raw.trim();
    const res = executeCommand(raw, shellState);

    setShellState(res.nextState);
    if (trimmed) {
      setExecutedCommands((prev) => [...prev, trimmed]);
    }

    if (res.clearScreen) {
      setTerminalLines([]);
      return;
    }

    const appended: TerminalLine[] = [
      { id: nextLineId(), kind: 'command', prompt: promptPath, text: raw },
      ...res.stdout.map((t) => ({ id: nextLineId(), kind: 'stdout' as const, text: t })),
      ...res.stderr.map((t) => ({ id: nextLineId(), kind: 'stderr' as const, text: t })),
    ];
    setTerminalLines((prev) => [...prev, ...appended]);

    if (res.exitCode !== 0) {
      soundEngine.playError();
    }

    if (res.openEditor) {
      setActiveEditor(res.openEditor);
      setVimState(null);
    }
  };

  const handleShortcutTriggered = (shortcut: string) => {
    setLastKeycap(shortcut);
    setShellState((prev) => {
      if (prev.triggeredShortcuts.includes(shortcut)) return prev;
      return {
        ...prev,
        triggeredShortcuts: [...prev.triggeredShortcuts, shortcut],
      };
    });
  };

  const handleSaveEditorFile = (filePath: string, content: string, vimActions: string[]) => {
    setShellState((prev) => {
      const fsCopy = structuredClone(prev.fs);
      const baseName = filePath.split('/').pop() ?? 'file';
      setNode(fsCopy, filePath, makeFile(baseName, content));
      const mergedActions = Array.from(new Set([...prev.editorEvents.vimActions, ...vimActions]));
      const savedFiles = prev.editorEvents.savedFiles.includes(filePath)
        ? prev.editorEvents.savedFiles
        : [...prev.editorEvents.savedFiles, filePath];
      return {
        ...prev,
        fs: fsCopy,
        lastTouchedPaths: [filePath],
        editorEvents: {
          ...prev.editorEvents,
          savedFiles,
          vimActions: mergedActions,
        },
      };
    });
  };

  const handleExitEditor = (saved: boolean, finalContent: string, vimActions: string[]) => {
    const filePath = activeEditor?.filePath;
    setActiveEditor(null);
    setVimState(null);
    setShellState((prev) => {
      const fsCopy = structuredClone(prev.fs);
      if (saved && filePath) {
        const baseName = filePath.split('/').pop() ?? 'file';
        setNode(fsCopy, filePath, makeFile(baseName, finalContent));
      }
      const mergedActions = Array.from(new Set([...prev.editorEvents.vimActions, ...vimActions]));
      const savedFiles =
        saved && filePath && !prev.editorEvents.savedFiles.includes(filePath)
          ? [...prev.editorEvents.savedFiles, filePath]
          : prev.editorEvents.savedFiles;
      return {
        ...prev,
        fs: fsCopy,
        editorEvents: {
          ...prev.editorEvents,
          savedFiles,
          exitedCleanly: true,
          vimActions: mergedActions,
        },
      };
    });
    setTerminalLines((prev) => [
      ...prev,
      {
        id: nextLineId(),
        kind: saved ? 'success' : 'system',
        text: saved ? `[已保存并退出 ${activeEditor?.editor}]` : `[已退出 ${activeEditor?.editor}，未保存更改]`,
      },
    ]);
  };

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const dojo = (
    <div className="flex min-h-[100dvh] flex-col bg-canvas text-ink">
      <DojoHeader
        chapter={currentChapter}
        level={currentLevel}
        completedCount={completedIds.size}
        totalCount={totalCurriculumLevels}
        theme={theme}
        soundEnabled={soundEnabled}
        drawerOpen={drawerOpen}
        onOpenChapters={() => setDrawerOpen(true)}
        onResetLevel={() => resetToLevel(currentLevel.id)}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onToggleTheme={toggleTheme}
      />

      {/* Mobile-only sticky segmented workspace switcher (< lg) */}
      <nav
        aria-label="移动端视图切换"
        className="sticky top-[var(--header-h)] z-10 flex items-center gap-1 border-b border-hairline bg-surface px-2.5 py-1.5 lg:hidden"
      >
        <MobileTabButton
          active={mobileTab === 'terminal'}
          onClick={() => setMobileTab('terminal')}
          icon={<TerminalIcon size={14} />}
          label={activeEditor ? `编辑器 (${activeEditor.editor})` : '终端实战'}
        />
        <MobileTabButton
          active={mobileTab === 'mission'}
          onClick={() => setMobileTab('mission')}
          icon={<BookOpen size={14} />}
          label="任务指南"
          badge={`${doneCount}/${currentLevel.goals.length}`}
          badgeOk={solved}
        />
        <MobileTabButton
          active={mobileTab === 'visualizer'}
          onClick={() => setMobileTab('visualizer')}
          icon={<Eye size={14} />}
          label="可视化"
        />
      </nav>

      {/* Main split-pane dojo workspace */}
      <main className="mx-auto grid w-full max-w-[var(--content-max)] flex-1 grid-cols-1 gap-3 p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-4 sm:p-4 lg:grid-cols-[minmax(0,54%)_minmax(0,46%)] lg:overflow-hidden">
        {/* Left column: MissionCard + Terminal / Editor */}
        <div
          className={[
            'min-h-0 flex-col gap-3 sm:gap-4',
            mobileTab === 'visualizer' ? 'hidden lg:flex' : 'flex',
          ].join(' ')}
        >
          {/* Mobile compact mission / solved bar when on Terminal tab */}
          {mobileTab === 'terminal' && (
            <div className="lg:hidden">
              {solved ? (
                <div className="animate-fade-up flex items-center justify-between gap-2 rounded-lg border border-ok-line bg-ok-soft px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="animate-seal grid size-7 shrink-0 place-items-center rounded-sm border-2 border-accent font-mono text-xs font-bold text-accent">
                      過
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink">本关通过！</p>
                      <p className="truncate text-2xs text-ink-2">
                        {nextLevel ? `下一关 · ${nextLevel.id} ${nextLevel.title}` : '已完成当前所有开放关卡'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={levelNotesHref}
                      aria-label="本关笔记"
                      className="tactile inline-flex min-h-8 items-center gap-1 rounded-md border border-hairline bg-surface px-2 text-xs font-semibold text-ink hover:bg-hover"
                    >
                      <BookOpen size={13} aria-hidden /> 笔记
                    </a>
                    {nextLevel && (
                      <button
                        type="button"
                        onClick={() => resetToLevel(nextLevel.id)}
                        className="tactile inline-flex min-h-8 items-center gap-1 rounded-md bg-accent px-2 py-1.5 text-xs font-semibold text-accent-ink"
                      >
                        下一关 <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setMobileTab('mission')}
                  className="tactile flex w-full items-center justify-between gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-2xs font-semibold text-accent">
                        {currentLevel.id}
                      </span>
                      <span className="truncate text-xs font-medium text-ink">
                        {nextUnfinishedGoal ? nextUnfinishedGoal.label : currentLevel.title}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-hairline bg-raised px-2 py-0.5 font-mono text-2xs tabular-nums text-ink-2">
                    {doneCount}/{currentLevel.goals.length} · 详情
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Full MissionCard: always visible on lg+, shown on 'mission' tab on mobile */}
          <div className={mobileTab === 'mission' ? 'block' : 'hidden lg:block'}>
            <MissionCard
              key={currentLevel.id}
              chapter={currentChapter}
              level={currentLevel}
              goalStatus={goalStatus}
              solved={solved}
              nextLevelLabel={nextLevel ? `${nextLevel.id} · ${nextLevel.title}` : undefined}
              onNextLevel={nextLevel ? () => resetToLevel(nextLevel.id) : undefined}
              notesHref={levelNotesHref}
              onRevealHint={() => soundEngine.playKeyClick()}
            />
            {/* Mobile quick jump back to terminal button */}
            {!solved && (
              <button
                type="button"
                onClick={() => setMobileTab('terminal')}
                className="tactile mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-accent py-2.5 text-sm font-semibold text-accent-ink shadow-e1 lg:hidden"
              >
                <TerminalIcon size={15} />
                去终端实战
              </button>
            )}
          </div>

          {/* Terminal / Editor: always visible on lg+, shown on 'terminal' tab on mobile */}
          <div
            className={[
              'min-h-0 flex-1 flex-col',
              mobileTab === 'terminal' ? 'flex' : 'hidden lg:flex',
            ].join(' ')}
          >
            {activeEditor ? (
              <EditorSandbox
                key={`${currentLevel.id}-${activeEditor.editor}-${activeEditor.filePath}`}
                editor={activeEditor.editor}
                filePath={activeEditor.filePath}
                initialContent={activeEditor.initialContent}
                onSaveFile={handleSaveEditorFile}
                onExitEditor={handleExitEditor}
                onVimStateChange={setVimState}
              />
            ) : (
              <TerminalPane
                key={currentLevel.id}
                shellState={shellState}
                lines={terminalLines}
                initialInput={currentLevel.shortcutChallenge?.initialInput}
                initialCursor={currentLevel.shortcutChallenge?.initialCursor}
                lastKeycap={lastKeycap}
                onRunCommand={handleRunCommand}
                onShortcutTriggered={handleShortcutTriggered}
              />
            )}
          </div>
        </div>

        {/* Right column: Mental-model Visualizer */}
        <div
          className={[
            'min-h-[380px] flex-col lg:min-h-0',
            mobileTab === 'visualizer' ? 'flex' : 'hidden lg:flex',
          ].join(' ')}
        >
          <VisualizerPane
            level={currentLevel}
            shellState={shellState}
            activeEditor={activeEditor?.editor ?? null}
            vimState={vimState}
            lastKeycap={lastKeycap}
          />
        </div>
      </main>

      <ChapterDrawer
        open={drawerOpen}
        chapters={CHAPTERS}
        currentLevelId={currentLevel.id}
        completedIds={completedIds}
        onSelectLevel={(id) => resetToLevel(id)}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );

  return (
    <>
      <div hidden={notesOpen}>{dojo}</div>
      {notesOpen && (
        <Suspense fallback={<p role="status" className="p-4 text-sm text-ink-2">正在打开学习笔记…</p>}>
          <StudyNotes hash={hash} completedIds={completedIds} theme={theme} onToggleTheme={toggleTheme} />
        </Suspense>
      )}
    </>
  );
}

function MobileTabButton({
  active,
  onClick,
  icon,
  label,
  badge,
  badgeOk,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  badgeOk?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'tactile flex flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium',
        active
          ? 'border-accent-line bg-accent-soft text-ink font-semibold'
          : 'border-transparent text-ink-2 hover:bg-hover hover:text-ink',
      ].join(' ')}
    >
      <span className={active ? 'text-accent' : 'text-ink-3'}>{icon}</span>
      <span className="truncate">{label}</span>
      {badge && (
        <span
          className={[
            'rounded-full px-1.5 py-px font-mono text-[10px] tabular-nums',
            badgeOk ? 'bg-ok text-ink-inverse font-bold' : 'bg-raised text-ink-3',
          ].join(' ')}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
