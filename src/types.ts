export type ThemeMode = 'dark' | 'light';

export type VisualizerKind =
  | 'tree'
  | 'shortcuts'
  | 'editor-nano'
  | 'editor-vim'
  | 'preview';

export interface VfsNode {
  type: 'dir' | 'file';
  name: string;
  permissions: string; // e.g. 'drwxr-xr-x' or '-rw-r--r--' or '-rwxr-xr-x'
  content?: string;
  /** For simulated .tar.gz archives, stores relative path -> content map */
  archiveEntries?: Record<string, string>;
  children?: Record<string, VfsNode>;
  size?: number;
  modified?: string;
  hidden?: boolean;
}

export interface ShellState {
  fs: VfsNode;
  cwd: string;
  prevCwd: string;
  home: string;
  user: string;
  host: string;
  env: Record<string, string>;
  history: string[];
  lastExitCode: number;
  /** Tracks paths created/modified/deleted on the last command for visual highlights */
  lastTouchedPaths: string[];
  /** Tracks which Readline shortcuts the learner has actually triggered */
  triggeredShortcuts: string[];
  /** Tracks editor session events for Chapter 3 verification */
  editorEvents: {
    openedWith?: 'nano' | 'vim';
    savedFiles: string[];
    exitedCleanly: boolean;
    vimActions: string[];
  };
}

export interface TerminalLine {
  id: string;
  kind: 'command' | 'stdout' | 'stderr' | 'system' | 'success';
  prompt?: string;
  text: string;
}

export interface CommandExecution {
  nextState: ShellState;
  stdout: string[];
  stderr: string[];
  exitCode: number;
  clearScreen?: boolean;
  openEditor?: {
    editor: 'nano' | 'vim';
    filePath: string;
    initialContent: string;
  };
}

export interface LevelGoal {
  id: string;
  label: string;
  check: (state: ShellState, executedCommands: string[]) => boolean;
}

export interface ShortcutChallenge {
  initialInput: string;
  initialCursor: number;
  requiredShortcuts: { key: string; desc: string }[];
  seedHistory?: string[];
}

export interface EditorLevelConfig {
  editor: 'nano' | 'vim';
  targetFile: string;
  autoOpen?: boolean;
  focusKeys?: { keys: string; meaning: string }[];
}

export interface LevelSpec {
  id: string;
  chapterId: number;
  index: number;
  title: string;
  subtitle: string;
  concept: string;
  briefing: string;
  hints: string[];
  solution: string;
  visualizer: VisualizerKind;
  setup: () => ShellState;
  goals: LevelGoal[];
  shortcutChallenge?: ShortcutChallenge;
  editorConfig?: EditorLevelConfig;
  wslTip?: string;
}

export interface ChapterSpec {
  id: number;
  title: string;
  shortTitle: string;
  tagline: string;
  stage: string;
  visualizerLabel: string;
  status: 'playable' | 'coming-soon';
  levelCount: number;
  previewTopics?: string[];
  levels: LevelSpec[];
}

export type VimMode = 'NORMAL' | 'INSERT' | 'VISUAL' | 'COMMAND';

export interface VimGrammarToken {
  raw: string;
  parts: { key: string; role: string; desc: string }[];
}
