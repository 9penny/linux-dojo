import { CornerDownLeft, Search, Terminal as TerminalIcon } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ShellState, TerminalLine } from '../types';
import { completeInput } from '../engine/bash';
import { formatPromptPath } from '../engine/vfs';
import { soundEngine } from '../engine/sound';

export interface TerminalPaneProps {
  shellState: ShellState;
  lines: TerminalLine[];
  initialInput?: string;
  initialCursor?: number;
  lastKeycap?: string | null;
  onRunCommand: (raw: string) => void;
  onShortcutTriggered: (shortcut: string) => void;
}

export function TerminalPane({
  shellState,
  lines,
  initialInput = '',
  initialCursor,
  lastKeycap,
  onRunCommand,
  onShortcutTriggered,
}: TerminalPaneProps) {
  const [input, setInput] = useState(initialInput);
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [reverseSearchOpen, setReverseSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatchOffset, setSearchMatchOffset] = useState(0);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const flashTimer = useRef<number | null>(null);

  useEffect(() => {
    setInput(initialInput);
    setHistoryIdx(null);
    setSuggestions([]);
    setReverseSearchOpen(false);
    setSearchQuery('');
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        const pos = initialCursor ?? initialInput.length;
        inputRef.current.setSelectionRange(pos, pos);
      }
    });
  }, [initialInput, initialCursor]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, suggestions, reverseSearchOpen]);

  const flashKey = (label: string) => {
    setPressedKey(label);
    onShortcutTriggered(label);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setPressedKey(null), 420);
  };

  const searchMatches = searchQuery
    ? [...shellState.history].reverse().filter((h) => h.toLowerCase().includes(searchQuery.toLowerCase()))
    : [...shellState.history].reverse();

  const currentSearchMatch = searchMatches[searchMatchOffset % Math.max(1, searchMatches.length)] ?? '';

  const promptPath = formatPromptPath(shellState.cwd, shellState.home);

  const runReadlineShortcut = (shortcut: string) => {
    const el = inputRef.current;
    const pos = el?.selectionStart ?? input.length;

    if (shortcut === 'Ctrl+A') {
      flashKey('Ctrl+A');
      soundEngine.playKeyClick();
      requestAnimationFrame(() => el?.setSelectionRange(0, 0));
      el?.focus();
      return;
    }
    if (shortcut === 'Ctrl+E') {
      flashKey('Ctrl+E');
      soundEngine.playKeyClick();
      requestAnimationFrame(() => el?.setSelectionRange(input.length, input.length));
      el?.focus();
      return;
    }
    if (shortcut === 'Ctrl+W') {
      flashKey('Ctrl+W');
      soundEngine.playKeyClick();
      const before = input.slice(0, pos);
      const after = input.slice(pos);
      const nextBefore = before.replace(/\S+\s*$/, '');
      setInput(nextBefore + after);
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(nextBefore.length, nextBefore.length);
      });
      return;
    }
    if (shortcut === 'Ctrl+U') {
      flashKey('Ctrl+U');
      soundEngine.playKeyClick();
      const after = input.slice(pos);
      setInput(after);
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(0, 0);
      });
      return;
    }
    if (shortcut === 'Ctrl+K') {
      flashKey('Ctrl+K');
      soundEngine.playKeyClick();
      const before = input.slice(0, pos);
      setInput(before);
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(before.length, before.length);
      });
      return;
    }
    if (shortcut === 'Ctrl+L') {
      flashKey('Ctrl+L');
      soundEngine.playKeyClick();
      onRunCommand('clear');
      el?.focus();
      return;
    }
    if (shortcut === 'Ctrl+R') {
      flashKey('Ctrl+R');
      soundEngine.playKeyClick();
      if (!reverseSearchOpen) {
        setReverseSearchOpen(true);
        setSearchQuery('');
        setSearchMatchOffset(0);
      } else {
        setSearchMatchOffset((n) => n + 1);
      }
      return;
    }
    if (shortcut === 'Alt+.') {
      flashKey('Alt+.');
      soundEngine.playKeyClick();
      const lastCmd = shellState.history[shellState.history.length - 1];
      if (lastCmd) {
        const parts = lastCmd.trim().split(/\s+/);
        const lastArg = parts[parts.length - 1] ?? '';
        const nextVal = input.slice(0, pos) + lastArg + input.slice(pos);
        setInput(nextVal);
        const nextPos = pos + lastArg.length;
        requestAnimationFrame(() => {
          el?.focus();
          el?.setSelectionRange(nextPos, nextPos);
        });
      }
      return;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (reverseSearchOpen) {
      if (e.ctrlKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+R');
        return;
      }
      if (e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'g')) {
        e.preventDefault();
        setReverseSearchOpen(false);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentSearchMatch) setInput(currentSearchMatch);
        setReverseSearchOpen(false);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = currentSearchMatch;
        setReverseSearchOpen(false);
        if (chosen) {
          setInput('');
          soundEngine.playCommandEnter();
          onRunCommand(chosen);
        }
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        setSearchQuery((q) => q.slice(0, -1));
        setSearchMatchOffset(0);
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setSearchQuery((q) => q + e.key);
        setSearchMatchOffset(0);
        soundEngine.playKeyClick();
        return;
      }
      return;
    }

    // Readline shortcuts
    if (e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'a') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+A');
        return;
      }
      if (k === 'e') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+E');
        return;
      }
      if (k === 'w') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+W');
        return;
      }
      if (k === 'u') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+U');
        return;
      }
      if (k === 'k') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+K');
        return;
      }
      if (k === 'l') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+L');
        return;
      }
      if (k === 'r') {
        e.preventDefault();
        runReadlineShortcut('Ctrl+R');
        return;
      }
      if (k === 'c') {
        e.preventDefault();
        setInput('');
        setSuggestions([]);
        flashKey('Ctrl+C');
        return;
      }
    }

    if (e.altKey && e.key === '.') {
      e.preventDefault();
      runReadlineShortcut('Alt+.');
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      flashKey('Tab');
      const { completed, suggestions: matches } = completeInput(input, shellState);
      setInput(completed);
      setSuggestions(matches);
      soundEngine.playKeyClick();
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (shellState.history.length === 0) return;
      const nextIdx =
        historyIdx === null ? shellState.history.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInput(shellState.history[nextIdx] ?? '');
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === null) return;
      if (historyIdx >= shellState.history.length - 1) {
        setHistoryIdx(null);
        setInput('');
      } else {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInput(shellState.history[nextIdx] ?? '');
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const raw = input;
      setInput('');
      setHistoryIdx(null);
      setSuggestions([]);
      soundEngine.playCommandEnter();
      onRunCommand(raw);
      return;
    }

    if (e.key.length === 1) {
      soundEngine.playKeyClick();
      if (suggestions.length) setSuggestions([]);
    }
  };

  const quickKeys = [
    { key: 'Ctrl+A', tip: '行首' },
    { key: 'Ctrl+E', tip: '行尾' },
    { key: 'Ctrl+W', tip: '删词' },
    { key: 'Ctrl+U', tip: '清行' },
    { key: 'Ctrl+R', tip: '搜历史' },
    { key: 'Tab', tip: '补全' },
  ];

  return (
    <section
      aria-label="交互式 Bash 终端"
      onClick={() => inputRef.current?.focus()}
      className="flex min-h-[320px] flex-1 flex-col overflow-hidden rounded-lg border border-hairline bg-surface shadow-e1"
    >
      {/* Terminal chrome bar */}
      <div className="flex items-center justify-between gap-2 border-b border-hairline bg-raised px-3.5 py-2">
        <div className="flex items-center gap-2">
          <TerminalIcon size={14} strokeWidth={1.75} className="text-sem-prompt" />
          <span className="font-mono text-xs font-medium text-ink">
            {shellState.user}@{shellState.host}
          </span>
          <span className="font-mono text-xs text-ink-3">:</span>
          <span className="truncate font-mono text-xs text-sem-path">{promptPath}</span>
        </div>
        <div className="flex items-center gap-2">
          {lastKeycap && (
            <span className="hidden items-center gap-1 font-mono text-2xs text-ink-3 sm:inline-flex">
              最近按键
              <kbd className="kbd">{lastKeycap}</kbd>
            </span>
          )}
          <span className="eyebrow rounded-xs border border-hairline bg-surface px-1.5 py-0.5 !text-ink-3">
            bash 5.2 · wsl2
          </span>
        </div>
      </div>

      {/* Scrollback output + live prompt */}
      <div
        ref={scrollRef}
        className="terminal-well flex-1 overflow-y-auto px-4 py-3 text-sm"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={[
              'whitespace-pre-wrap break-words',
              line.kind === 'stderr' ? 'text-sem-stderr' : '',
              line.kind === 'stdout' ? 'text-sem-stdout' : '',
              line.kind === 'system' ? 'text-ink-3' : '',
              line.kind === 'success' ? 'text-ok font-medium' : '',
            ].join(' ')}
          >
            {line.kind === 'command' ? (
              <div className="flex flex-wrap gap-x-1.5">
                <span className="select-none text-sem-prompt">{shellState.user}@{shellState.host}</span>
                <span className="select-none text-ink-3">:</span>
                <span className="select-none text-sem-path">{line.prompt}</span>
                <span className="select-none text-ink-3">$</span>
                <span className="text-ink">{line.text}</span>
              </div>
            ) : (
              line.text
            )}
          </div>
        ))}

        {/* Tab completion suggestions */}
        {suggestions.length > 0 && (
          <div className="my-1.5 flex flex-wrap gap-x-3 gap-y-1 rounded-sm border border-hairline bg-surface/60 px-2.5 py-1.5 text-xs text-sem-directory">
            {suggestions.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        )}

        {/* Active reverse-i-search bar */}
        {reverseSearchOpen && (
          <div className="my-1.5 flex flex-wrap items-center gap-2 rounded-sm border border-warn-line bg-warn-soft px-2.5 py-1.5 text-xs">
            <Search size={13} className="text-warn" />
            <span className="text-warn">(reverse-i-search)`{searchQuery}&apos;:</span>
            <span className="font-semibold text-ink">
              {currentSearchMatch || <span className="text-ink-3">无匹配历史</span>}
            </span>
            <span className="ml-auto text-2xs text-ink-3">
              Enter 执行 · → 编辑 · Ctrl+R 下条 · Esc 取消
            </span>
          </div>
        )}

        {/* Active input prompt */}
        <div className="mt-1 flex items-center gap-1.5">
          <span className="shrink-0 select-none text-sem-prompt">
            {shellState.user}@{shellState.host}
          </span>
          <span className="shrink-0 select-none text-ink-3">:</span>
          <span className="shrink-0 select-none text-sem-path">{promptPath}</span>
          <span className="shrink-0 select-none text-ink-3">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            aria-label="输入 Bash 命令"
            placeholder="输入命令后回车（输入 help 查看速查）"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-ink placeholder:text-ink-3/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!input.trim()) return;
              const raw = input;
              setInput('');
              soundEngine.playCommandEnter();
              onRunCommand(raw);
            }}
            aria-label="执行命令"
            className="tactile grid size-6 shrink-0 place-items-center rounded-sm border border-hairline bg-surface text-ink-3 hover:border-line hover:text-ink"
          >
            <CornerDownLeft size={13} />
          </button>
        </div>
      </div>

      {/* Bottom tactile shortcut bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline bg-raised px-3 py-2">
        {quickKeys.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (item.key === 'Tab') {
                flashKey('Tab');
                const { completed, suggestions: matches } = completeInput(input, shellState);
                setInput(completed);
                setSuggestions(matches);
                inputRef.current?.focus();
              } else {
                runReadlineShortcut(item.key);
              }
            }}
            className="inline-flex items-center gap-1 rounded-sm px-1 py-0.5 text-2xs text-ink-3 hover:text-ink"
          >
            <kbd className="kbd" data-pressed={pressedKey === item.key ? 'true' : undefined}>
              {item.key}
            </kbd>
            <span className="hidden sm:inline">{item.tip}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
