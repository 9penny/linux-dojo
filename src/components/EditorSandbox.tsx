import { FileCode2, Keyboard, Save, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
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
      setStatus('文件尚未保存！请先点下方 ^O 保存（或 Ctrl+O），再点 ^X 退出');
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
      className="flex min-h-[320px] flex-1 flex-col overflow-hidden rounded-lg border border-info-line bg-surface shadow-e2"
    >
      <div className="flex items-center justify-between border-b border-hairline bg-ink px-3.5 py-1.5 font-mono text-xs text-ink-inverse">
        <span>GNU nano 7.2</span>
        <span className="truncate px-2 font-semibold">{fileName}</span>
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
            className="flex-1 bg-transparent font-mono text-base text-ink focus:outline-none sm:text-xs"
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
            <X size={14} />
          </button>
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label="编辑文件内容"
        className="terminal-well flex-1 resize-none p-3.5 text-base focus:outline-none sm:p-4 sm:text-sm"
      />

      <div className="border-t border-hairline bg-raised px-3 py-1.5 text-center font-mono text-xs text-ink-2">
        {status}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleSave}
            className="tactile inline-flex touch-manipulation items-center gap-1.5 rounded-sm border border-line bg-raised px-3 py-1.5 font-mono text-xs text-ink hover:border-ok-line hover:bg-ok-soft hover:text-ok"
          >
            <Save size={12} />
            <kbd className="kbd">^O</kbd>
            <span>保存</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleExit}
            className="tactile inline-flex touch-manipulation items-center gap-1.5 rounded-sm border border-line bg-raised px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line hover:bg-accent-soft hover:text-accent"
          >
            <kbd className="kbd">^X</kbd>
            <span>退出</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setSearchOpen((v) => !v)}
            className="tactile inline-flex touch-manipulation items-center gap-1.5 rounded-sm border border-hairline bg-raised px-2.5 py-1.5 font-mono text-xs text-ink-2 hover:text-ink"
          >
            <kbd className="kbd">^W</kbd>
            <span>查找</span>
          </button>
        </div>
        <span className="hidden font-mono text-2xs text-ink-3 sm:inline">提示：^ 代表 Ctrl 键</span>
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
  const vimRef = useRef<VimState>(vim);
  const inputBridgeRef = useRef<HTMLInputElement>(null);
  const fileName = filePath.split('/').pop() ?? filePath;

  vimRef.current = vim;

  useEffect(() => {
    inputBridgeRef.current?.focus();
    onVimStateChange?.(vim);
  }, []);

  const dispatchSequence = (keys: Array<{ key: string; ctrlKey?: boolean }>) => {
    let curr = vimRef.current;
    let savedNow = false;
    let lastError = false;

    for (const item of keys) {
      const prevSaved = curr.savedContent;
      curr = applyVimKey(curr, item.key, Boolean(item.ctrlKey));
      if (curr.didSave && curr.savedContent !== prevSaved) {
        savedNow = true;
      }
      if (curr.statusMessage.startsWith('E37') || curr.statusMessage.startsWith('E492')) {
        lastError = true;
      }
      if (curr.shouldExit) break;
    }

    vimRef.current = curr;
    setVim(curr);
    onVimStateChange?.(curr);

    if (savedNow) {
      onSaveFile(filePath, curr.savedContent, curr.actionLog);
      soundEngine.playCommandEnter();
    } else if (lastError) {
      soundEngine.playError();
    } else {
      soundEngine.playKeyClick();
    }

    if (curr.shouldExit) {
      onExitEditor(curr.didSave, curr.didSave ? curr.savedContent : initialContent, curr.actionLog);
    }
  };

  const handleBridgeKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.metaKey || e.altKey) return;
    if (e.ctrlKey && e.key.toLowerCase() !== 'r') return;

    // Android IME often reports key === 'Unidentified' or 'Process'; let onChange capture the characters!
    if (e.key === 'Unidentified' || e.key === 'Process' || e.key === 'Dead') {
      return;
    }
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'CapsLock' || e.key === 'Tab') {
      return;
    }

    e.preventDefault();
    dispatchSequence([{ key: e.key, ctrlKey: e.ctrlKey }]);
  };

  const handleBridgeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw) return;
    const seq = Array.from(raw).map((ch) => ({ key: ch }));
    dispatchSequence(seq);
  };

  const modeChipClass =
    vim.mode === 'NORMAL'
      ? 'bg-vim-normal text-vim-mode-ink'
      : vim.mode === 'INSERT'
        ? 'bg-vim-insert text-vim-mode-ink'
        : vim.mode === 'VISUAL'
          ? 'bg-vim-visual text-vim-mode-ink'
          : 'bg-vim-command text-vim-mode-ink';

  const touchVimKeys: { label: string; keys: Array<{ key: string; ctrlKey?: boolean }> }[] = [
    { label: 'Esc', keys: [{ key: 'Escape' }] },
    { label: 'i', keys: [{ key: 'i' }] },
    { label: ':', keys: [{ key: ':' }] },
    { label: '/', keys: [{ key: '/' }] },
    { label: 'h', keys: [{ key: 'h' }] },
    { label: 'j', keys: [{ key: 'j' }] },
    { label: 'k', keys: [{ key: 'k' }] },
    { label: 'l', keys: [{ key: 'l' }] },
    { label: 'w', keys: [{ key: 'w' }] },
    { label: 'dd', keys: [{ key: 'd' }, { key: 'd' }] },
    { label: 'yy', keys: [{ key: 'y' }, { key: 'y' }] },
    { label: 'p', keys: [{ key: 'p' }] },
    { label: 'u', keys: [{ key: 'u' }] },
    { label: 'ci"', keys: [{ key: 'c' }, { key: 'i' }, { key: '"' }] },
    { label: '3dd', keys: [{ key: '3' }, { key: 'd' }, { key: 'd' }] },
    {
      label: ':wq',
      keys: [
        { key: 'Escape' },
        { key: ':' },
        { key: 'w' },
        { key: 'q' },
        { key: 'Enter' },
      ],
    },
  ];

  return (
    <section
      onClick={() => inputBridgeRef.current?.focus()}
      aria-label="Vim 交互式道场编辑器"
      className="relative flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-e2"
    >
      {/* Hidden accessible input bridge — triggers real iOS / Android soft keyboards */}
      <input
        ref={inputBridgeRef}
        type="text"
        value=""
        onChange={handleBridgeChange}
        onKeyDown={handleBridgeKeyDown}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label="Vim 键盘输入通道"
        className="pointer-events-none absolute top-2 left-2 h-1 w-1 opacity-0 text-base"
      />

      {/* Top Vim chrome */}
      <div className="flex items-center justify-between border-b border-hairline bg-raised px-3 py-2 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 size={14} className="shrink-0 text-accent" />
          <span className="truncate font-mono text-xs font-semibold text-ink">vim {fileName}</span>
          {vim.dirty && (
            <span className="shrink-0 rounded-xs bg-warn-soft px-1.5 py-0.5 font-mono text-2xs text-warn">
              [+]
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {vim.pendingKeys && (
            <span className="font-mono text-xs font-semibold text-accent">
              <kbd className="kbd">{vim.pendingKeys}</kbd>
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
      <div className="terminal-well flex-1 overflow-y-auto px-2.5 py-3 text-sm sm:px-3">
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
                inputBridgeRef.current?.focus();
              }}
              className={[
                'flex items-start leading-relaxed',
                isCurrentRow ? 'bg-raised/60' : '',
              ].join(' ')}
            >
              <span
                className={[
                  'mr-2.5 w-6 shrink-0 select-none text-right font-mono text-xs tabular-nums sm:mr-3 sm:w-7',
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
        <div className="mt-1 pl-9 font-mono text-xs text-ink-3/40 select-none">~</div>
      </div>

      {/* Bottom Vim status + command line */}
      <div className="flex items-center justify-between border-t border-hairline bg-raised px-3 py-1.5 font-mono text-xs sm:px-3.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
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
          {vim.row + 1}:{vim.col + 1}
        </span>
      </div>

      {/* Touch-friendly Vim keycap bar (works on both phones & desktop) */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-hairline bg-surface px-2.5 py-2 no-scrollbar sm:flex-wrap sm:px-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputBridgeRef.current?.focus();
          }}
          aria-label="唤起手机键盘"
          className="kbd shrink-0 touch-manipulation gap-1 border-accent-line text-accent sm:hidden"
        >
          <Keyboard size={12} /> 键盘
        </button>
        {touchVimKeys.map((item) => (
          <button
            key={item.label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              dispatchSequence(item.keys);
              inputBridgeRef.current?.focus();
            }}
            className="kbd shrink-0 touch-manipulation"
          >
            {item.label}
          </button>
        ))}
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
