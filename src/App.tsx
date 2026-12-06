import { useEffect, useMemo, useRef, useState } from 'react';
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
  const [completedIds, setCompletedIds] = useState<Set<string>>(loadCompleted);
  const [currentLevelId, setCurrentLevelId] = useState<string>(playableLevels[0].id);

  const currentLevel = useMemo(
    () => playableLevels.find((l) => l.id === currentLevelId) ?? playableLevels[0],
    [playableLevels, currentLevelId],
  );
  const currentChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === currentLevel.chapterId) ?? CHAPTERS[0],
    [currentLevel],
  );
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

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Sync sound engine
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Persist completion set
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
    celebratedLevelRef.current = null;
    setTerminalLines([
      {
        id: `init-${Date.now()}`,
        kind: 'system',
        text: `Linux Dojo · 已加载关卡 ${target.id}「${target.title}」（输入 help 查看本关命令）`,
      },
    ]);
  };

  // Compute live goal status
  const goalStatus = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const goal of currentLevel.goals) {
      map[goal.id] = goal.check(shellState, executedCommands);
    }
    return map;
  }, [currentLevel, shellState, executedCommands]);

  const solved = useMemo(
    () => currentLevel.goals.length > 0 && currentLevel.goals.every((g) => goalStatus[g.id]),
    [currentLevel, goalStatus],
  );

  // Trigger success sound + persist completion once per level solve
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

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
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
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {/* Main split-pane dojo workspace */}
      <main className="mx-auto grid w-full max-w-[var(--content-max)] flex-1 grid-cols-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,54%)_minmax(0,46%)] lg:overflow-hidden">
        {/* Left column: MissionCard + Terminal / Editor */}
        <div className="flex min-h-0 flex-col gap-4">
          <MissionCard
            key={currentLevel.id}
            chapter={currentChapter}
            level={currentLevel}
            goalStatus={goalStatus}
            solved={solved}
            nextLevelLabel={nextLevel ? `${nextLevel.id} · ${nextLevel.title}` : undefined}
            onNextLevel={nextLevel ? () => resetToLevel(nextLevel.id) : undefined}
            onRevealHint={() => soundEngine.playKeyClick()}
          />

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

        {/* Right column: Mental-model Visualizer */}
        <div className="flex min-h-[380px] flex-col lg:min-h-0">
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
}
