import {
  Archive,
  Check,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Keyboard,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import type { LevelSpec, ShellState, VfsNode } from '../types';
import type { VimState } from '../engine/vimEngine';
import { formatPromptPath } from '../engine/vfs';

export interface VisualizerPaneProps {
  level: LevelSpec;
  shellState: ShellState;
  activeEditor: 'nano' | 'vim' | null;
  vimState: VimState | null;
  lastKeycap: string | null;
}

export function VisualizerPane({
  level,
  shellState,
  activeEditor,
  vimState,
  lastKeycap,
}: VisualizerPaneProps) {
  if (level.visualizer === 'shortcuts') {
    return (
      <ShortcutDojoVisualizer
        level={level}
        shellState={shellState}
        lastKeycap={lastKeycap}
      />
    );
  }

  if (level.visualizer === 'editor-nano' || level.visualizer === 'editor-vim') {
    return (
      <EditorVisualizer
        level={level}
        activeEditor={activeEditor}
        vimState={vimState}
      />
    );
  }

  return <FilesystemTreeVisualizer shellState={shellState} />;
}

/* ───────────────────────────────────────────────────────────────────────────
   1. Live Filesystem Tree Visualizer (Ch 1 & Ch 2)
   ─────────────────────────────────────────────────────────────────────────── */
function FilesystemTreeVisualizer({ shellState }: { shellState: ShellState }) {
  const [showHidden, setShowHidden] = useState(true);
  const [selectedFile, setSelectedFile] = useState<{ path: string; node: VfsNode } | null>(null);

  const inWindowsMount = shellState.cwd.startsWith('/mnt/');

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-lg border border-hairline bg-surface shadow-e1">
      {/* Panel header */}
      <header className="flex items-center justify-between gap-2 border-b border-hairline bg-raised px-4 py-2.5">
        <div className="flex items-center gap-2">
          <HardDrive size={15} strokeWidth={1.75} className="text-sem-directory" />
          <span className="eyebrow !text-ink">实时文件系统树 · VFS</span>
        </div>
        <button
          type="button"
          onClick={() => setShowHidden((v) => !v)}
          className="tactile inline-flex items-center gap-1.5 rounded-sm border border-hairline bg-surface px-2 py-1 font-mono text-2xs text-ink-2 hover:border-line hover:text-ink"
        >
          {showHidden ? <Eye size={12} /> : <EyeOff size={12} />}
          {showHidden ? '隐藏文件: 显示' : '隐藏文件: 隐藏'}
        </button>
      </header>

      {/* Current position & WSL boundary indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-canvas/50 px-4 py-2.5">
        <div className="min-w-0">
          <p className="eyebrow mb-0.5">当前所在 · CWD</p>
          <p className="truncate font-mono text-xs font-semibold text-sem-path">
            {shellState.cwd}{' '}
            <span className="font-normal text-ink-3">
              ({formatPromptPath(shellState.cwd, shellState.home)})
            </span>
          </p>
        </div>
        <span
          className={[
            'shrink-0 rounded-sm border px-2 py-0.5 font-mono text-2xs font-medium',
            inWindowsMount
              ? 'border-warn-line bg-warn-soft text-warn'
              : 'border-ok-line bg-ok-soft text-ok',
          ].join(' ')}
        >
          {inWindowsMount ? 'NTFS · 9P 跨盘（慢）' : 'WSL2 ext4 原生盘（快）'}
        </span>
      </div>

      {/* Tree canvas */}
      <div className="flex-1 overflow-y-auto px-3 py-3 font-mono text-xs">
        <TreeBranch
          node={shellState.fs}
          path="/"
          depth={0}
          cwd={shellState.cwd}
          touched={shellState.lastTouchedPaths}
          showHidden={showHidden}
          selectedPath={selectedFile?.path ?? null}
          onSelectFile={(path, node) => setSelectedFile({ path, node })}
        />
      </div>

      {/* Optional file preview drawer */}
      {selectedFile && (
        <div className="border-t border-hairline bg-sunken px-4 py-2.5">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-mono text-2xs text-ink-2">
              预览: <span className="text-ink">{selectedFile.path}</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              className="font-mono text-2xs text-ink-3 hover:text-ink"
            >
              收起
            </button>
          </div>
          {selectedFile.node.archiveEntries ? (
            <div className="space-y-0.5 font-mono text-xs text-sem-archive">
              <p className="text-ink-3">压缩包内部清单（建议用 tar -tf 查看）：</p>
              {Object.keys(selectedFile.node.archiveEntries).map((k) => (
                <div key={k}>• {k}</div>
              ))}
            </div>
          ) : (
            <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap font-mono text-xs text-sem-stdout">
              {selectedFile.node.content || '(空文件)'}
            </pre>
          )}
        </div>
      )}

      {/* Semantic LS_COLORS legend */}
      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hairline bg-raised px-4 py-2 font-mono text-2xs text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-xs bg-sem-directory" /> 目录
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-xs bg-sem-archive" /> .tar.gz 归档
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-xs bg-sem-hidden" /> .隐藏文件
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-xs bg-accent" /> 当前目录
        </span>
      </footer>
    </aside>
  );
}

interface TreeBranchProps {
  node: VfsNode;
  path: string;
  depth: number;
  cwd: string;
  touched: string[];
  showHidden: boolean;
  selectedPath: string | null;
  onSelectFile: (path: string, node: VfsNode) => void;
}

function TreeBranch({
  node,
  path,
  depth,
  cwd,
  touched,
  showHidden,
  selectedPath,
  onSelectFile,
}: TreeBranchProps) {
  const isCwd = path === cwd;
  const isTouched = touched.includes(path);
  const isHidden = node.name.startsWith('.') && path !== '/';
  const isArchive = node.name.endsWith('.tar.gz') || Boolean(node.archiveEntries);
  const isExecutable = node.type === 'file' && node.permissions.includes('x');

  const children = Object.values(node.children ?? {})
    .filter((c) => showHidden || !c.name.startsWith('.'))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const label =
    path === '/' ? '/' : path === '/home/jy' ? 'jy  (~)' : node.type === 'dir' ? `${node.name}/` : node.name;

  const textColor =
    node.type === 'dir'
      ? isHidden
        ? 'text-sem-hidden'
        : 'text-sem-directory'
      : isArchive
        ? 'text-sem-archive'
        : isExecutable
          ? 'text-sem-executable'
          : isHidden
            ? 'text-sem-hidden'
            : 'text-ink';

  return (
    <div>
      <div
        onClick={() => {
          if (node.type === 'file') onSelectFile(path, node);
        }}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={[
          'group flex items-center justify-between gap-2 rounded-sm py-1 pr-2 transition-colors duration-150',
          node.type === 'file' ? 'cursor-pointer hover:bg-hover' : '',
          isCwd ? 'border-l-2 border-accent bg-accent-soft font-semibold' : '',
          !isCwd && isTouched ? 'bg-ok-soft' : '',
          selectedPath === path ? 'bg-raised' : '',
        ].join(' ')}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {node.type === 'dir' ? (
            isCwd ? (
              <FolderOpen size={14} className="shrink-0 text-accent" />
            ) : (
              <Folder size={14} className="shrink-0 text-sem-directory/80" />
            )
          ) : isArchive ? (
            <Archive size={13} className="shrink-0 text-sem-archive" />
          ) : (
            <FileText size={13} className="shrink-0 text-ink-3" />
          )}
          <span className={`truncate ${textColor}`}>{label}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isCwd && (
            <span className="rounded-xs bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-ink">
              YOU
            </span>
          )}
          {!isCwd && isTouched && (
            <span className="rounded-xs bg-ok-soft px-1.5 py-0.5 text-[10px] text-ok">NEW</span>
          )}
          {path === '/mnt/c' && (
            <span className="rounded-xs border border-warn-line bg-warn-soft px-1 text-[10px] text-warn">
              Win盘
            </span>
          )}
        </div>
      </div>

      {node.type === 'dir' &&
        children.map((child) => {
          const childPath = path === '/' ? `/${child.name}` : `${path}/${child.name}`;
          return (
            <TreeBranch
              key={childPath}
              node={child}
              path={childPath}
              depth={depth + 1}
              cwd={cwd}
              touched={touched}
              showHidden={showHidden}
              selectedPath={selectedPath}
              onSelectFile={onSelectFile}
            />
          );
        })}
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   2. Readline Shortcut Dojo Visualizer (Ch 2-6)
   ─────────────────────────────────────────────────────────────────────────── */
function ShortcutDojoVisualizer({
  level,
  shellState,
  lastKeycap,
}: {
  level: LevelSpec;
  shellState: ShellState;
  lastKeycap: string | null;
}) {
  const required = level.shortcutChallenge?.requiredShortcuts ?? [];
  const hitCount = required.filter((r) => shellState.triggeredShortcuts.includes(r.key)).length;

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-lg border border-hairline bg-surface shadow-e1">
      <header className="flex items-center justify-between border-b border-hairline bg-raised px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Keyboard size={15} strokeWidth={1.75} className="text-accent" />
          <span className="eyebrow !text-ink">快捷键肌肉靶场 · READLINE DOJO</span>
        </div>
        <span className="font-mono text-xs tabular-nums text-ink-2">
          <span className={hitCount === required.length ? 'text-ok font-semibold' : 'text-ink'}>
            {hitCount}
          </span>
          /{required.length}
        </span>
      </header>

      {/* Live keycap echo */}
      <div className="flex items-center justify-between border-b border-hairline bg-canvas/50 px-5 py-4">
        <div>
          <p className="eyebrow mb-1">实时按键回显 · LIVE ECHO</p>
          <p className="text-sm text-ink-2">在左侧终端输入框里按下快捷键，立刻点亮下方键帽</p>
        </div>
        <div className="shrink-0">
          {lastKeycap ? (
            <kbd className="kbd kbd-lg animate-check-pop border-accent text-accent">{lastKeycap}</kbd>
          ) : (
            <kbd className="kbd kbd-lg text-ink-3">...</kbd>
          )}
        </div>
      </div>

      {/* Checklist of keycaps */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
        {required.map((item) => {
          const hit = shellState.triggeredShortcuts.includes(item.key);
          return (
            <div
              key={item.key}
              className={[
                'flex items-center justify-between gap-3 rounded-md border px-3.5 py-3 transition-colors duration-200',
                hit
                  ? 'border-ok-line bg-ok-soft'
                  : 'border-hairline bg-raised/50',
              ].join(' ')}
            >
              <div className="flex items-center gap-3">
                <kbd
                  className="kbd kbd-lg"
                  data-pressed={lastKeycap === item.key ? 'true' : undefined}
                >
                  {item.key}
                </kbd>
                <div>
                  <p className="text-sm font-medium text-ink">{item.desc}</p>
                  <p className="font-mono text-2xs text-ink-3">
                    {hit ? '已触发，形成肌肉记忆！' : '待触发 — 去左侧终端按一次'}
                  </p>
                </div>
              </div>
              <span
                className={[
                  'grid size-6 shrink-0 place-items-center rounded-sm border',
                  hit
                    ? 'animate-check-pop border-ok bg-ok text-ink-inverse'
                    : 'border-line text-transparent',
                ].join(' ')}
              >
                <Check size={14} strokeWidth={2.2} />
              </span>
            </div>
          );
        })}
      </div>

      <footer className="border-t border-hairline bg-raised px-4 py-2.5 text-xs text-ink-2">
        <strong className="text-ink">隐藏加分技：</strong>
        试试 <kbd className="kbd">Ctrl+L</kbd> 清屏、<kbd className="kbd">Alt+.</kbd> 插入上条命令的最后一个参数！
      </footer>
    </aside>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   3. Nano / Vim Mode Lamp & Grammar Visualizer (Ch 3)
   ─────────────────────────────────────────────────────────────────────────── */
function EditorVisualizer({
  level,
  activeEditor,
  vimState,
}: {
  level: LevelSpec;
  activeEditor: 'nano' | 'vim' | null;
  vimState: VimState | null;
}) {
  const isVim = level.visualizer === 'editor-vim';
  const currentMode = vimState?.mode ?? 'NORMAL';

  const modes: { id: 'NORMAL' | 'INSERT' | 'VISUAL' | 'COMMAND'; desc: string; colorClass: string }[] = [
    { id: 'NORMAL', desc: '命令态（默认）：移动、删除、复制', colorClass: 'bg-vim-normal text-vim-mode-ink' },
    { id: 'INSERT', desc: '输入态（按 i/a/o）：正常打字', colorClass: 'bg-vim-insert text-vim-mode-ink' },
    { id: 'VISUAL', desc: '可视态（按 v）：选中文本块', colorClass: 'bg-vim-visual text-vim-mode-ink' },
    { id: 'COMMAND', desc: '底行态（按 : 或 /）：保存、退出、搜索', colorClass: 'bg-vim-command text-vim-mode-ink' },
  ];

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-lg border border-hairline bg-surface shadow-e1">
      <header className="flex items-center justify-between border-b border-hairline bg-raised px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileCode2 size={15} strokeWidth={1.75} className="text-accent" />
          <span className="eyebrow !text-ink">
            {isVim ? 'VIM 模式灯 & 语法拆解器' : 'NANO 快捷心智面板'}
          </span>
        </div>
        <span
          className={[
            'rounded-xs px-2 py-0.5 font-mono text-2xs font-semibold',
            activeEditor
              ? 'bg-ok-soft text-ok border border-ok-line'
              : 'bg-raised text-ink-3 border border-hairline',
          ].join(' ')}
        >
          {activeEditor ? `运行中: ${activeEditor}` : '等待启动编辑器'}
        </span>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Live Vim Mode Matrix */}
        {isVim ? (
          <section>
            <p className="eyebrow mb-2">实时模式状态 · MODE INDICATOR</p>
            <div className="grid grid-cols-2 gap-2">
              {modes.map((m) => {
                const active = activeEditor === 'vim' && currentMode === m.id;
                return (
                  <div
                    key={m.id}
                    className={[
                      'rounded-md border p-2.5 transition-all duration-150',
                      active
                        ? 'border-line-strong bg-raised shadow-e1'
                        : 'border-hairline bg-canvas/40 opacity-65',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={[
                          'rounded-xs px-2 py-0.5 font-mono text-2xs font-bold',
                          active ? m.colorClass : 'bg-active text-ink-2',
                        ].join(' ')}
                      >
                        {m.id}
                      </span>
                      {active && (
                        <span className="font-mono text-2xs text-ok">● ACTIVE</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-ink-2">{m.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="rounded-md border border-info-line bg-info-soft p-3.5">
            <p className="eyebrow !text-info mb-1">NANO 黄金口诀</p>
            <p className="prose-zh !text-sm !text-ink">
              在 Nano 里，符号 <code className="code-inline">^</code> 永远代表{' '}
              <kbd className="kbd">Ctrl</kbd> 键。打开后直接像记事本一样打字，改完按{' '}
              <kbd className="kbd">Ctrl+O</kbd> 写入磁盘，再按 <kbd className="kbd">Ctrl+X</kbd>{' '}
              安全离开。
            </p>
          </section>
        )}

        {/* Vim Verb + Scope Grammar Decomposer */}
        {isVim && (
          <section className="rounded-md border border-hairline bg-raised p-3.5">
            <div className="mb-2 flex items-center gap-1.5">
              <Sparkles size={13} className="text-accent" />
              <p className="eyebrow !text-ink">动词 + 范围 语法透视镜</p>
            </div>
            {vimState?.lastGrammar ? (
              <div className="animate-fade-up space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {vimState.lastGrammar.parts.map((part, i) => (
                    <div
                      key={i}
                      className="flex flex-col items-center rounded-md border border-line bg-surface px-3 py-2"
                    >
                      <kbd className="kbd">{part.key}</kbd>
                      <span className="mt-1 font-mono text-[10px] text-accent">{part.role}</span>
                      <span className="mt-0.5 text-2xs text-ink-2">{part.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-ink-3">
                在左侧 Vim 里尝试敲 <kbd className="kbd">dd</kbd>、<kbd className="kbd">yy</kbd>、
                <kbd className="kbd">ci&quot;</kbd>、<kbd className="kbd">3dd</kbd> 或{' '}
                <kbd className="kbd">:%s/8080/3000/g</kbd>，这里会实时把你的按键拆解成语法结构！
              </p>
            )}
          </section>
        )}

        {/* Focus keys for this level */}
        {level.editorConfig?.focusKeys && (
          <section>
            <p className="eyebrow mb-2">本关核心招式 · FOCUS KEYS</p>
            <div className="space-y-1.5">
              {level.editorConfig.focusKeys.map((fk) => (
                <div
                  key={fk.keys}
                  className="flex items-center justify-between gap-3 rounded-md border border-hairline bg-canvas/40 px-3 py-2"
                >
                  <kbd className="kbd shrink-0">{fk.keys}</kbd>
                  <span className="text-right text-xs text-ink-2">{fk.meaning}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="border-t border-hairline bg-raised px-4 py-2 font-mono text-2xs text-ink-3">
        {isVim
          ? '迷路急救法则：不知道自己在哪个模式？连按两下 Esc 一定回到 NORMAL！'
          : '提示：先在左侧终端敲 nano .env 启动嵌入式编辑器'}
      </footer>
    </aside>
  );
}
