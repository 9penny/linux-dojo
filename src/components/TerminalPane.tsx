import { ArrowDown, ArrowUp, CornerDownLeft, Search, Terminal as TerminalIcon } from 'lucide-react';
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
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const flashTimer = useRef<number | null>(null);

  useEffect(() => {
    setInput(initialInput);
    setHistoryIdx(null);
    setSuggestions([]);
    setReverseSearchOpen(false);
    setSearchQuery('');
    // Avoid hijacking mobile soft keyboard on initial load for touch devices
    const isCoarsePointer =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (!isCoarsePointer) {
      requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          const pos = initialCursor ?? initialInput.length;
          inputRef.current.setSelectionRange(pos, pos);
        }
      });
    }
  }, [initialInput, initialCursor]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, suggestions, reverseSearchOpen]);

  useEffect(() => {
    if (reverseSearchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [reverseSearchOpen]);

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

  const navigateHistory = (dir: 'up' | 'down') => {
    if (shellState.history.length === 0) return;
    soundEngine.playKeyClick();
    if (dir === 'up') {
      const nextIdx =
        historyIdx === null ? shellState.history.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInput(shellState.history[nextIdx] ?? '');
    } else {
      if (historyIdx === null) return;
      if (historyIdx >= shellState.history.length - 1) {
        setHistoryIdx(null);
        setInput('');
      } else {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInput(shellState.history[nextIdx] ?? '');
      }
    }
  };

  const insertTextAtCursor = (snippet: string) => {
    const el = inputRef.current;
    const pos = el?.selectionStart ?? input.length;
    const nextVal = input.slice(0, pos) + snippet + input.slice(pos);
    setInput(nextVal);
    soundEngine.playKeyClick();
    const nextPos = pos + snippet.length;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(nextPos, nextPos);
    });
  };

  const applySuggestion = (suggestion: string) => {
    const parts = input.split(' ');
    if (parts.length <= 1) {
      setInput(`${suggestion} `);
    } else {
      parts[parts.length - 1] = suggestion;
      setInput(parts.join(' '));
    }
    setSuggestions([]);
    soundEngine.playKeyClick();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const runReadlineShortcut = (shortcut: string) => {
    const el = inputRef.current;
    const pos = el?.selectionStart ?? input.length;

    if (shortcut === 'Ctrl+A') {
      flashKey('Ctrl+A');
      soundEngine.playKeyClick();
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(0, 0);
      });
      return;
    }
    if (shortcut === 'Ctrl+E') {
      flashKey('Ctrl+E');
      soundEngine.playKeyClick();
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(input.length, input.length);
      });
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
        insertTextAtCursor(lastArg);
      }
      return;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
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
      navigateHistory('up');
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      navigateHistory('down');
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
    { key: 'Tab', tip: '补全' },
    { key: 'Ctrl+A', tip: '行首' },
    { key: 'Ctrl+E', tip: '行尾' },
    { key: 'Ctrl+W', tip: '删词' },
    { key: 'Ctrl+U', tip: '清行' },
    { key: 'Ctrl+R', tip: '搜历史' },
    { key: 'Ctrl+L', tip: '清屏' },
  ];

  const symbolKeys = ['/', '~', '-', '..'];

  return (
    <section
      aria-label="交互式 Bash 终端"
      onClick={() => {
        if (!reverseSearchOpen) inputRef.current?.focus();
      }}
      className="flex min-h-[290px] flex-1 flex-col overflow-hidden rounded-lg border border-hairline bg-surface shadow-e1"
    >
      {/* Terminal chrome bar */}
      <div className="flex items-center justify-between gap-2 border-b border-hairline bg-raised px-3 py-2 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <TerminalIcon size={14} strokeWidth={1.75} className="shrink-0 text-sem-prompt" />
          <span className="hidden font-mono text-xs font-medium text-ink sm:inline">
            {shellState.user}@{shellState.host}
          </span>
          <span className="hidden font-mono text-xs text-ink-3 sm:inline">:</span>
          <span className="truncate font-mono text-xs text-sem-path">{promptPath}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {lastKeycap && (
            <span className="hidden items-center gap-1 font-mono text-2xs text-ink-3 sm:inline-flex">
              最近按键
              <kbd className="kbd">{lastKeycap}</kbd>
            </span>
          )}
          <span className="eyebrow rounded-xs border border-hairline bg-surface px-1.5 py-0.5 !text-ink-3">
            bash 5.2
          </span>
        </div>
      </div>

      {/* Scrollback output + live prompt */}
      <div
        ref={scrollRef}
        className="terminal-well flex-1 overflow-y-auto px-3 py-3 text-sm sm:px-4"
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
              <div className="flex flex-wrap gap-x-1">
                <span className="hidden select-none text-sem-prompt sm:inline">
                  {shellState.user}@{shellState.host}
                </span>
                <span className="hidden select-none text-ink-3 sm:inline">:</span>
                <span className="select-none text-sem-path">{line.prompt}</span>
                <span className="select-none text-ink-3">$</span>
                <span className="text-ink">{line.text}</span>
              </div>
            ) : (
              line.text
            )}
          </div>
        ))}

        {/* Tab completion suggestions (tappable on mobile!) */}
        {suggestions.length > 0 && (
          <div className="my-1.5 flex flex-wrap gap-1.5 rounded-sm border border-hairline bg-surface/60 px-2.5 py-1.5 text-xs">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  applySuggestion(s);
                }}
                className="tactile rounded-xs border border-hairline bg-raised px-2 py-0.5 font-mono text-xs text-sem-directory hover:border-line"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Active reverse-i-search bar (fully usable on phone & desktop!) */}
        {reverseSearchOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-2 space-y-2 rounded-md border border-warn-line bg-warn-soft p-2.5 text-xs"
          >
            <div className="flex items-center gap-2">
              <Search size={13} className="shrink-0 text-warn" />
              <span className="shrink-0 font-mono text-warn">Ctrl+R:</span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchMatchOffset(0);
                }}
                onKeyDown={(e) => {
                  if (e.ctrlKey && e.key.toLowerCase() === 'r') {
                    e.preventDefault();
                    setSearchMatchOffset((n) => n + 1);
                  } else if (e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'g')) {
                    e.preventDefault();
                    setReverseSearchOpen(false);
                    inputRef.current?.focus();
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    if (currentSearchMatch) setInput(currentSearchMatch);
                    setReverseSearchOpen(false);
                    inputRef.current?.focus();
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const chosen = currentSearchMatch;
                    setReverseSearchOpen(false);
                    if (chosen) {
                      setInput('');
                      soundEngine.playCommandEnter();
                      onRunCommand(chosen);
                    }
                    inputRef.current?.focus();
                  }
                }}
                placeholder="输入历史关键词，如 codex"
                className="min-w-0 flex-1 bg-transparent font-mono text-base text-ink placeholder:text-ink-3/70 focus:outline-none sm:text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-warn-line/50 pt-1.5">
              <span className="truncate font-mono font-semibold text-ink">
                {currentSearchMatch || <span className="text-ink-3">无匹配历史</span>}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSearchMatchOffset((n) => n + 1)}
                  className="rounded-xs border border-line bg-surface px-2 py-0.5 font-mono text-2xs text-ink-2"
                >
                  下条
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentSearchMatch) setInput(currentSearchMatch);
                    setReverseSearchOpen(false);
                    inputRef.current?.focus();
                  }}
                  className="rounded-xs border border-line bg-surface px-2 py-0.5 font-mono text-2xs text-ink-2"
                >
                  填入
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = currentSearchMatch;
                    setReverseSearchOpen(false);
                    if (chosen) {
                      setInput('');
                      soundEngine.playCommandEnter();
                      onRunCommand(chosen);
                    }
                    inputRef.current?.focus();
                  }}
                  className="rounded-xs bg-accent px-2 py-0.5 font-mono text-2xs font-semibold text-accent-ink"
                >
                  执行
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReverseSearchOpen(false);
                    inputRef.current?.focus();
                  }}
                  className="rounded-xs border border-hairline px-1.5 py-0.5 font-mono text-2xs text-ink-3"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active input prompt (text-base on mobile prevents iOS Safari auto-zoom!) */}
        <div className="mt-1 flex items-center gap-1.5">
          <span className="hidden shrink-0 select-none text-sem-prompt sm:inline">
            {shellState.user}@{shellState.host}
          </span>
          <span className="hidden shrink-0 select-none text-ink-3 sm:inline">:</span>
          <span className="max-w-[36%] shrink-0 truncate select-none text-sem-path sm:max-w-none">
            {promptPath}
          </span>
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
            enterKeyHint="send"
            aria-label="输入 Bash 命令"
            placeholder="输入命令后回车（help 速查）"
            className="min-w-0 flex-1 bg-transparent font-mono text-base text-ink placeholder:text-ink-3/60 focus:outline-none sm:text-sm"
          />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              if (!input.trim()) return;
              const raw = input;
              setInput('');
              setSuggestions([]);
              soundEngine.playCommandEnter();
              onRunCommand(raw);
            }}
            aria-label="执行命令"
            className="tactile grid size-8 shrink-0 place-items-center rounded-md border border-line bg-raised text-ink hover:border-accent-line hover:text-accent sm:size-7"
          >
            <CornerDownLeft size={14} />
          </button>
        </div>
      </div>

      {/* Bottom tactile shortcut & touch accessory bar (preserves mobile keyboard focus!) */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-hairline bg-raised px-2.5 py-2 no-scrollbar sm:flex-wrap sm:px-3">
        {/* History Up/Down buttons for mobile */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            navigateHistory('up');
          }}
          aria-label="上一条历史命令"
          className="kbd shrink-0 touch-manipulation !px-2 sm:hidden"
        >
          <ArrowUp size={12} />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            navigateHistory('down');
          }}
          aria-label="下一条历史命令"
          className="kbd shrink-0 touch-manipulation !px-2 sm:hidden"
        >
          <ArrowDown size={12} />
        </button>

        {quickKeys.map((item) => (
          <button
            key={item.key}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              if (item.key === 'Tab') {
                flashKey('Tab');
                const { completed, suggestions: matches } = completeInput(input, shellState);
                setInput(completed);
                setSuggestions(matches);
                soundEngine.playKeyClick();
                inputRef.current?.focus();
              } else {
                runReadlineShortcut(item.key);
              }
            }}
            className="inline-flex shrink-0 touch-manipulation items-center gap-1 rounded-sm px-0.5 py-0.5 text-2xs text-ink-3 hover:text-ink"
          >
            <kbd className="kbd" data-pressed={pressedKey === item.key ? 'true' : undefined}>
              {item.key}
            </kbd>
            <span className="hidden md:inline">{item.tip}</span>
          </button>
        ))}

        {/* Quick-insert Linux symbols on mobile */}
        <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-hairline sm:hidden" />
        {symbolKeys.map((sym) => (
          <button
            key={sym}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              insertTextAtCursor(sym);
            }}
            className="kbd shrink-0 touch-manipulation sm:hidden"
          >
            {sym}
          </button>
        ))}
      </div>
    </section>
  );
}
