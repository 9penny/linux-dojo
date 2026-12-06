import { FileCode2, Save, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { applyVimKey, createVimState, type VimState } from '../engine/vimEngine';
import { soundEngine } from '../engine/sound';

export interface EditorSandboxProps {
  editor: 'nano' | 'vim';
  filePath: string;
  initialContent: string;
  onSaveFile: (filePath: string, content: string, vimActions: string[]) => void;
  onExitEditor: (saved: boolean, finalContent: string, vimActions: string[]) => void;
  onVimStateChange?: (state: VimState) => void;
}

export function EditorSandbox({
  editor,
  filePath,
  initialContent,
  onSaveFile,
  onExitEditor,
  onVimStateChange,
}: EditorSandboxProps) {
  if (editor === 'nano') {
    return (
      <NanoSandbox
        filePath={filePath}
        initialContent={initialContent}
        onSaveFile={onSaveFile}
        onExitEditor={onExitEditor}
      />
    );
  }
  return (
    <VimSandbox
      filePath={filePath}
      initialContent={initialContent}
      onSaveFile={onSaveFile}
      onExitEditor={onExitEditor}
      onVimStateChange={onVimStateChange}
    />
  );
}

function NanoSandbox({
  filePath,
  initialContent,
  onSaveFile,
  onExitEditor,
}: Omit<EditorSandboxProps, 'editor' | 'onVimStateChange'>) {
  const [content, setContent] = useState(initialContent);
  const [savedContent, setSavedContent] = useState(initialContent);
  const [status, setStatus] = useState('直接输入即可编辑 · 按 Ctrl+O 保存 · 按 Ctrl+X 退出');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const dirty = content !== savedContent;
  const fileName = filePath.split('/').pop() ?? filePath;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSave = () => {
    setSavedContent(content);
    onSaveFile(filePath, content, ['nano-save']);
    soundEngine.playCommandEnter();
    setStatus(`[ 已写入 ${content.split('\n').length} 行到 ${fileName} ]`);
  };

  const handleExit = () => {
    if (dirty) {
      setStatus('文件尚未保存！请先按 Ctrl+O（或点下方 ^O 保存），再按 Ctrl+X 退出');
      soundEngine.playError();
      return;
    }
    soundEngine.playKeyClick();
    onExitEditor(true, savedContent, ['nano-save', 'nano-exit']);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      handleSave();
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'x') {
      e.preventDefault();
      handleExit();
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'w') {
      e.preventDefault();
      setSearchOpen((v) => !v);
      return;
    }
  };

  return (
    <section
      aria-label="Nano 终端编辑器"
      className="flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-lg border border-info-line bg-surface shadow-e2"
    >
      {/* Classic Nano header */}
      <div className="flex items-center justify-between border-b border-hairline bg-ink px-3.5 py-1.5 font-mono text-xs text-ink-inverse">
        <span>GNU nano 7.2</span>
        <span className="font-semibold">{fileName}</span>
        <span>{dirty ? 'Modified' : 'Saved'}</span>
      </div>

      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-hairline bg-raised px-3 py-1.5 text-xs">
          <Search size={13} className="text-info" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="输入关键词查找..."
            className="flex-1 bg-transparent font-mono text-xs text-ink focus:outline-none"
          />
          {searchText && (
            <span className="font-mono text-2xs text-ink-3">
              {content.includes(searchText) ? '已命中' : '未找到'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="text-ink-3 hover:text-ink"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        aria-label="编辑文件内容"
        className="terminal-well flex-1 resize-none p-4 focus:outline-none"
      />

      <div className="border-t border-hairline bg-raised px-3.5 py-1.5 text-center font-mono text-xs text-ink-2">
        {status}
      </div>

      {/* Nano footer key legend (also clickable!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="tactile inline-flex items-center gap-1.5 rounded-sm border border-line bg-raised px-2.5 py-1 font-mono text-xs text-ink hover:border-ok-line hover:bg-ok-soft hover:text-ok"
          >
            <Save size={12} />
            <kbd className="kbd">^O</kbd>
            <span>保存</span>
          </button>
          <button
            type="button"
            onClick={handleExit}
            className="tactile inline-flex items-center gap-1.5 rounded-sm border border-line bg-raised px-2.5 py-1 font-mono text-xs text-ink hover:border-accent-line hover:bg-accent-soft hover:text-accent"
          >
            <kbd className="kbd">^X</kbd>
            <span>退出</span>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="tactile inline-flex items-center gap-1.5 rounded-sm border border-hairline bg-raised px-2 py-1 font-mono text-xs text-ink-2 hover:text-ink"
          >
            <kbd className="kbd">^W</kbd>
            <span>查找</span>
          </button>
        </div>
        <span className="font-mono text-2xs text-ink-3">提示：^ 代表 Ctrl 键</span>
      </div>
    </section>
  );
}

function VimSandbox({
  filePath,
  initialContent,
  onSaveFile,
  onExitEditor,
  onVimStateChange,
}: Omit<EditorSandboxProps, 'editor'>) {
  const [vim, setVim] = useState<VimState>(() => createVimState(initialContent));
  const containerRef = useRef<HTMLDivElement>(null);
  const fileName = filePath.split('/').pop() ?? filePath;

  useEffect(() => {
    containerRef.current?.focus();
    onVimStateChange?.(vim);
  }, []);

  const dispatchKey = (key: string, ctrlKey = false) => {
    const next = applyVimKey(vim, key, ctrlKey);
    setVim(next);
    onVimStateChange?.(next);

    if (next.didSave && next.savedContent !== vim.savedContent) {
      onSaveFile(filePath, next.savedContent, next.actionLog);
      soundEngine.playCommandEnter();
    } else if (next.statusMessage.startsWith('E37') || next.statusMessage.startsWith('E492')) {
      soundEngine.playError();
    } else {
      soundEngine.playKeyClick();
    }

    if (next.shouldExit) {
      onExitEditor(next.didSave, next.didSave ? next.savedContent : initialContent, next.actionLog);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.metaKey || e.altKey) return;
    // Let browser devtools/copy stay unless Ctrl+r
    if (e.ctrlKey && e.key.toLowerCase() !== 'r') return;
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'CapsLock' || e.key === 'Tab') {
      return;
    }
    e.preventDefault();
    dispatchKey(e.key, e.ctrlKey);
  };

  const modeChipClass =
    vim.mode === 'NORMAL'
      ? 'bg-vim-normal text-vim-mode-ink'
      : vim.mode === 'INSERT'
        ? 'bg-vim-insert text-vim-mode-ink'
        : vim.mode === 'VISUAL'
          ? 'bg-vim-visual text-vim-mode-ink'
          : 'bg-vim-command text-vim-mode-ink';

  return (
    <section
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onClick={() => containerRef.current?.focus()}
      aria-label="Vim 交互式道场编辑器"
      className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-e2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {/* Top Vim chrome */}
      <div className="flex items-center justify-between border-b border-hairline bg-raised px-3.5 py-2">
        <div className="flex items-center gap-2">
          <FileCode2 size={14} className="text-accent" />
          <span className="font-mono text-xs font-semibold text-ink">vim {fileName}</span>
          {vim.dirty && (
            <span className="rounded-xs bg-warn-soft px-1.5 py-0.5 font-mono text-2xs text-warn">
              [+] 未保存
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {vim.pendingKeys && (
            <span className="font-mono text-xs font-semibold text-accent">
              输入中: <kbd className="kbd">{vim.pendingKeys}</kbd>
            </span>
          )}
          <span
            className={`rounded-xs px-2 py-0.5 font-mono text-2xs font-bold tracking-wider ${modeChipClass}`}
          >
            {vim.mode}
          </span>
        </div>
      </div>

      {/* Editor buffer */}
      <div className="terminal-well flex-1 overflow-y-auto px-3 py-3 text-sm">
        {vim.lines.map((line, r) => {
          const isCurrentRow = r === vim.row;
          return (
            <div
              key={r}
              onClick={() => {
                setVim((prev) => ({
                  ...prev,
                  row: r,
                  col: Math.min(prev.col, Math.max(0, line.length - (prev.mode === 'INSERT' ? 0 : 1))),
                }));
              }}
              className={[
                'flex items-start leading-relaxed',
                isCurrentRow ? 'bg-raised/60' : '',
              ].join(' ')}
            >
              <span
                className={[
                  'mr-3 w-7 shrink-0 select-none text-right font-mono text-xs tabular-nums',
                  isCurrentRow ? 'font-semibold text-accent' : 'text-ink-3/60',
                ].join(' ')}
              >
                {r + 1}
              </span>
              <span className="min-h-[1.6em] flex-1 whitespace-pre-wrap break-all font-mono">
                {renderVimLine(line, r, vim)}
              </span>
            </div>
          );
        })}
        <div className="mt-1 pl-10 font-mono text-xs text-ink-3/40 select-none">~</div>
      </div>

      {/* Bottom Vim status + command line */}
      <div className="flex items-center justify-between border-t border-hairline bg-raised px-3.5 py-1.5 font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className={`shrink-0 rounded-xs px-1.5 py-0.5 text-2xs font-bold ${modeChipClass}`}>
            {vim.mode}
          </span>
          {vim.mode === 'COMMAND' ? (
            <span className="truncate font-semibold text-ink">
              {vim.searchMode ? '/' : ':'}
              {vim.commandBuffer}
              <span className="animate-cursor ml-px inline-block h-3.5 w-1.5 align-middle bg-accent" />
            </span>
          ) : (
            <span className="truncate text-ink-2">{vim.statusMessage}</span>
          )}
        </div>
        <span className="ml-2 shrink-0 tabular-nums text-ink-3">
          Ln {vim.row + 1}, Col {vim.col + 1}
        </span>
      </div>

      {/* Helpful clickable Esc / :wq escape hatch for learners */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-surface px-3 py-1.5 text-2xs text-ink-3">
        <span>先点击编辑区获取焦点，再直接用键盘敲 Vim 指令</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => dispatchKey('Escape')}
            className="tactile inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 hover:bg-hover hover:text-ink"
          >
            <kbd className="kbd">Esc</kbd>回 NORMAL
          </button>
          <button
            type="button"
            onClick={() => {
              let curr = applyVimKey(vim, 'Escape');
              for (const k of [':', 'w', 'q', 'Enter']) curr = applyVimKey(curr, k);
              setVim(curr);
              onVimStateChange?.(curr);
              onSaveFile(filePath, curr.savedContent, curr.actionLog);
              onExitEditor(true, curr.savedContent, curr.actionLog);
            }}
            className="tactile inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 hover:bg-hover hover:text-ink"
          >
            <kbd className="kbd">:wq</kbd>保存退出
          </button>
        </div>
      </div>
    </section>
  );
}

function renderVimLine(line: string, rowIdx: number, vim: VimState) {
  const isCurrent = rowIdx === vim.row;
  if (!isCurrent) {
    return line || ' ';
  }

  const chars = line.split('');
  if (vim.mode === 'INSERT') {
    const before = line.slice(0, vim.col);
    const after = line.slice(vim.col);
    return (
      <>
        {before}
        <span className="animate-cursor inline-block h-[1.15em] w-[2px] align-middle bg-vim-insert" />
        {after || ' '}
      </>
    );
  }

  if (chars.length === 0) {
    return (
      <span className="inline-block min-w-[0.65em] bg-vim-normal text-vim-mode-ink">&nbsp;</span>
    );
  }

  const cursorCol = Math.min(vim.col, chars.length - 1);
  return chars.map((ch, idx) => {
    const isCursor = idx === cursorCol;
    const inVisual =
      vim.mode === 'VISUAL' &&
      vim.visualAnchor &&
      vim.visualAnchor.row === rowIdx &&
      idx >= Math.min(vim.visualAnchor.col, cursorCol) &&
      idx <= Math.max(vim.visualAnchor.col, cursorCol);

    if (isCursor) {
      const bg =
        vim.mode === 'VISUAL'
          ? 'bg-vim-visual text-vim-mode-ink'
          : 'bg-vim-normal text-vim-mode-ink';
      return (
        <span key={idx} className={`${bg} font-semibold`}>
          {ch}
        </span>
      );
    }
    if (inVisual) {
      return (
        <span key={idx} className="bg-[var(--sem-selection)]">
          {ch}
        </span>
      );
    }
    return <span key={idx}>{ch}</span>;
  });
}
