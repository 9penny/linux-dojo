import type { VimGrammarToken, VimMode } from '../types';

export interface VimSnapshot {
  lines: string[];
  row: number;
  col: number;
}

export interface VimState {
  lines: string[];
  row: number;
  col: number;
  mode: VimMode;
  pendingKeys: string;
  commandBuffer: string;
  searchQuery: string;
  searchMode: boolean;
  statusMessage: string;
  yankBuffer: { text: string; linewise: boolean } | null;
  visualAnchor: { row: number; col: number } | null;
  undoStack: VimSnapshot[];
  redoStack: VimSnapshot[];
  dirty: boolean;
  savedContent: string;
  actionLog: string[];
  lastGrammar: VimGrammarToken | null;
  shouldExit: boolean;
  didSave: boolean;
}

export function createVimState(initialContent: string): VimState {
  const normalized = initialContent.replace(/\r\n/g, '\n');
  const lines = normalized.length ? normalized.split('\n') : [''];
  if (lines.length > 1 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return {
    lines: lines.length ? lines : [''],
    row: 0,
    col: 0,
    mode: 'NORMAL',
    pendingKeys: '',
    commandBuffer: '',
    searchQuery: '',
    searchMode: false,
    statusMessage: '-- NORMAL --',
    yankBuffer: null,
    visualAnchor: null,
    undoStack: [],
    redoStack: [],
    dirty: false,
    savedContent: initialContent,
    actionLog: [],
    lastGrammar: null,
    shouldExit: false,
    didSave: false,
  };
}

function clampCol(line: string, col: number, mode: VimMode): number {
  const max = mode === 'INSERT' ? line.length : Math.max(0, line.length - 1);
  return Math.max(0, Math.min(col, max));
}

function pushUndo(s: VimState): VimState {
  return {
    ...s,
    undoStack: [...s.undoStack.slice(-40), { lines: [...s.lines], row: s.row, col: s.col }],
    redoStack: [],
    dirty: true,
  };
}

function findNextWord(line: string, col: number): number {
  let i = col;
  while (i < line.length && /\w/.test(line[i])) i++;
  while (i < line.length && !/\w/.test(line[i])) i++;
  return Math.min(i, Math.max(0, line.length - 1));
}

function findPrevWord(line: string, col: number): number {
  let i = Math.max(0, col - 1);
  while (i > 0 && !/\w/.test(line[i])) i--;
  while (i > 0 && /\w/.test(line[i - 1])) i--;
  return i;
}

function findQuoteRange(line: string, quoteChar: string, col: number): [number, number] | null {
  const indices: number[] = [];
  for (let i = 0; i < line.length; i++) {
    if (line[i] === quoteChar) indices.push(i);
  }
  for (let i = 0; i + 1 < indices.length; i += 2) {
    if (col >= indices[i] && col <= indices[i + 1]) {
      return [indices[i] + 1, indices[i + 1]];
    }
  }
  if (indices.length >= 2) {
    return [indices[0] + 1, indices[1]];
  }
  return null;
}

function findPairRange(line: string, open: string, close: string): [number, number] | null {
  const start = line.indexOf(open);
  const end = line.indexOf(close, start + 1);
  if (start !== -1 && end !== -1) {
    return [start + 1, end];
  }
  return null;
}

function findNextSearch(lines: string[], query: string, fromRow: number, fromCol: number, backwards = false): { row: number; col: number } | null {
  if (!query) return null;
  const total = lines.length;
  for (let step = 0; step < total; step++) {
    const r = backwards
      ? (fromRow - step + total) % total
      : (fromRow + step) % total;
    const line = lines[r];
    if (!backwards) {
      const start = step === 0 ? fromCol + 1 : 0;
      const idx = line.indexOf(query, start);
      if (idx !== -1) return { row: r, col: idx };
    } else {
      const end = step === 0 ? Math.max(0, fromCol - 1) : line.length;
      const idx = line.lastIndexOf(query, end);
      if (idx !== -1 && (step > 0 || idx < fromCol)) return { row: r, col: idx };
    }
  }
  // Check current line wrap
  const idx = lines[fromRow].indexOf(query);
  if (idx !== -1) return { row: fromRow, col: idx };
  return null;
}

function logAction(s: VimState, action: string, grammar?: VimGrammarToken): VimState {
  const actionLog = s.actionLog.includes(action) ? s.actionLog : [...s.actionLog, action];
  return {
    ...s,
    actionLog,
    lastGrammar: grammar ?? s.lastGrammar,
  };
}

export function getVimContent(state: VimState): string {
  return state.lines.join('\n') + '\n';
}

export function applyVimKey(state: VimState, key: string, ctrlKey = false): VimState {
  let s: VimState = { ...state, lines: [...state.lines] };

  // Global Esc returns to NORMAL
  if (key === 'Escape') {
    const nextCol = clampCol(s.lines[s.row], Math.max(0, s.col - (s.mode === 'INSERT' ? 1 : 0)), 'NORMAL');
    return logAction(
      {
        ...s,
        mode: 'NORMAL',
        col: nextCol,
        pendingKeys: '',
        commandBuffer: '',
        searchMode: false,
        visualAnchor: null,
        statusMessage: '-- NORMAL --',
      },
      'Esc',
    );
  }

  // COMMAND or SEARCH mode
  if (s.mode === 'COMMAND') {
    if (key === 'Backspace') {
      if (s.commandBuffer.length === 0) {
        return { ...s, mode: 'NORMAL', searchMode: false, statusMessage: '-- NORMAL --' };
      }
      return { ...s, commandBuffer: s.commandBuffer.slice(0, -1) };
    }
    if (key === 'Enter') {
      if (s.searchMode) {
        const q = s.commandBuffer;
        const hit = findNextSearch(s.lines, q, s.row, Math.max(-1, s.col - 1), false);
        if (hit) {
          return logAction(
            {
              ...s,
              mode: 'NORMAL',
              searchMode: false,
              searchQuery: q,
              commandBuffer: '',
              row: hit.row,
              col: hit.col,
              statusMessage: `/${q}`,
            },
            'search',
            { raw: `/${q}`, parts: [{ key: '/', role: '搜索', desc: '向下查找' }, { key: q, role: '关键词', desc: '匹配目标' }] },
          );
        }
        return {
          ...s,
          mode: 'NORMAL',
          searchMode: false,
          searchQuery: q,
          commandBuffer: '',
          statusMessage: `Pattern not found: ${q}`,
        };
      }

      const cmd = s.commandBuffer.trim();
      s = { ...s, mode: 'NORMAL', commandBuffer: '' };

      // :%s/old/new/g
      const subMatch = cmd.match(/^%s\/([^/]+)\/([^/]*)\/(g?)$/);
      if (subMatch) {
        const [, pattern, replacement, flags] = subMatch;
        s = pushUndo(s);
        const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.includes('g') ? 'g' : '');
        let replacedCount = 0;
        s.lines = s.lines.map((line) => {
          const nextLine = line.replace(regex, () => {
            replacedCount++;
            return replacement;
          });
          return nextLine;
        });
        s.statusMessage = `${replacedCount} 次替换完成 (:%s/${pattern}/${replacement}/${flags})`;
        return logAction(s, '%s', {
          raw: `:${cmd}`,
          parts: [
            { key: '%', role: '范围', desc: '整个文件所有行' },
            { key: 's', role: '动词', desc: '替换 substitute' },
            { key: `${pattern}→${replacement}`, role: '规则', desc: flags ? '每行全局替换' : '每行首个替换' },
          ],
        });
      }

      if (cmd === 'w') {
        s.dirty = false;
        s.didSave = true;
        s.savedContent = getVimContent(s);
        s.statusMessage = `"saved" ${s.lines.length}L written`;
        return logAction(s, ':w');
      }
      if (cmd === 'q') {
        if (s.dirty) {
          s.statusMessage = 'E37: 文件有未保存修改（用 :wq 保存退出，或 :q! 强制放弃）';
          return s;
        }
        s.shouldExit = true;
        return logAction(s, ':q');
      }
      if (cmd === 'q!') {
        s.shouldExit = true;
        return logAction(s, ':q!');
      }
      if (cmd === 'wq' || cmd === 'x') {
        s.dirty = false;
        s.didSave = true;
        s.savedContent = getVimContent(s);
        s.shouldExit = true;
        return logAction(s, ':wq');
      }
      s.statusMessage = `E492: 暂不支持命令 :${cmd}（支持 :w / :q / :wq / :q! / :%s/a/b/g）`;
      return s;
    }

    if (key.length === 1 && !ctrlKey) {
      return { ...s, commandBuffer: s.commandBuffer + key };
    }
    return s;
  }

  // INSERT mode
  if (s.mode === 'INSERT') {
    if (key === 'Backspace') {
      if (s.col > 0) {
        const line = s.lines[s.row];
        s.lines[s.row] = line.slice(0, s.col - 1) + line.slice(s.col);
        s.col -= 1;
        s.dirty = true;
      } else if (s.row > 0) {
        const prevLen = s.lines[s.row - 1].length;
        s.lines[s.row - 1] += s.lines[s.row];
        s.lines.splice(s.row, 1);
        s.row -= 1;
        s.col = prevLen;
        s.dirty = true;
      }
      return s;
    }
    if (key === 'Enter') {
      const line = s.lines[s.row];
      const left = line.slice(0, s.col);
      const right = line.slice(s.col);
      s.lines[s.row] = left;
      s.lines.splice(s.row + 1, 0, right);
      s.row += 1;
      s.col = 0;
      s.dirty = true;
      return s;
    }
    if (key === 'ArrowLeft') {
      s.col = Math.max(0, s.col - 1);
      return s;
    }
    if (key === 'ArrowRight') {
      s.col = Math.min(s.lines[s.row].length, s.col + 1);
      return s;
    }
    if (key === 'ArrowUp') {
      s.row = Math.max(0, s.row - 1);
      s.col = clampCol(s.lines[s.row], s.col, 'INSERT');
      return s;
    }
    if (key === 'ArrowDown') {
      s.row = Math.min(s.lines.length - 1, s.row + 1);
      s.col = clampCol(s.lines[s.row], s.col, 'INSERT');
      return s;
    }
    if (key.length === 1 && !ctrlKey) {
      const line = s.lines[s.row];
      s.lines[s.row] = line.slice(0, s.col) + key + line.slice(s.col);
      s.col += 1;
      s.dirty = true;
      return s;
    }
    return s;
  }

  // NORMAL & VISUAL mode
  if (ctrlKey && key.toLowerCase() === 'r') {
    if (s.redoStack.length > 0) {
      const snap = s.redoStack[s.redoStack.length - 1];
      return logAction(
        {
          ...s,
          undoStack: [...s.undoStack, { lines: [...s.lines], row: s.row, col: s.col }],
          redoStack: s.redoStack.slice(0, -1),
          lines: [...snap.lines],
          row: snap.row,
          col: snap.col,
          statusMessage: '已重做 (Ctrl+r)',
        },
        'Ctrl+r',
      );
    }
    return { ...s, statusMessage: 'Already at newest change' };
  }

  // Handle VISUAL d / y
  if (s.mode === 'VISUAL' && (key === 'd' || key === 'y')) {
    const anchor = s.visualAnchor ?? { row: s.row, col: s.col };
    const startRow = Math.min(anchor.row, s.row);
    const endRow = Math.max(anchor.row, s.row);
    if (startRow === endRow) {
      const startCol = Math.min(anchor.col, s.col);
      const endCol = Math.max(anchor.col, s.col) + 1;
      const selected = s.lines[startRow].slice(startCol, endCol);
      s.yankBuffer = { text: selected, linewise: false };
      if (key === 'd') {
        s = pushUndo(s);
        s.lines[startRow] = s.lines[startRow].slice(0, startCol) + s.lines[startRow].slice(endCol);
        s.col = clampCol(s.lines[startRow], startCol, 'NORMAL');
      }
    } else {
      const selectedLines = s.lines.slice(startRow, endRow + 1);
      s.yankBuffer = { text: selectedLines.join('\n'), linewise: true };
      if (key === 'd') {
        s = pushUndo(s);
        s.lines.splice(startRow, endRow - startRow + 1);
        if (s.lines.length === 0) s.lines = [''];
        s.row = Math.min(startRow, s.lines.length - 1);
        s.col = 0;
      }
    }
    s.mode = 'NORMAL';
    s.visualAnchor = null;
    s.statusMessage = key === 'd' ? '已删除选中内容' : '已复制选中内容';
    return logAction(s, `visual-${key}`);
  }

  // Pending operator / multi-key sequences (e.g., gg, dd, yy, dw, cw, 3dd, ci", di()
  const seq = s.pendingKeys + key;

  // Check count + operator like 3dd
  const countDdMatch = seq.match(/^(\d+)dd$/);
  if (countDdMatch) {
    const count = Math.max(1, parseInt(countDdMatch[1], 10));
    s = pushUndo(s);
    const removed = s.lines.splice(s.row, count);
    if (s.lines.length === 0) s.lines = [''];
    s.row = Math.min(s.row, s.lines.length - 1);
    s.col = clampCol(s.lines[s.row], s.col, 'NORMAL');
    s.yankBuffer = { text: removed.join('\n'), linewise: true };
    s.pendingKeys = '';
    s.statusMessage = `删除了 ${removed.length} 行 (${seq})`;
    return logAction(s, 'count-dd', {
      raw: seq,
      parts: [
        { key: countDdMatch[1], role: '次数', desc: `重复 ${count} 次` },
        { key: 'dd', role: '动词', desc: '删除整行' },
      ],
    });
  }

  if (seq === 'gg') {
    return logAction(
      { ...s, row: 0, col: 0, pendingKeys: '', statusMessage: '已跳至文件首行 (gg)' },
      'gg',
    );
  }

  if (seq === 'dd') {
    s = pushUndo(s);
    const [removed] = s.lines.splice(s.row, 1);
    if (s.lines.length === 0) s.lines = [''];
    s.row = Math.min(s.row, s.lines.length - 1);
    s.col = clampCol(s.lines[s.row], s.col, 'NORMAL');
    s.yankBuffer = { text: removed ?? '', linewise: true };
    s.pendingKeys = '';
    s.statusMessage = '已删除整行 (dd)';
    return logAction(s, 'dd', {
      raw: 'dd',
      parts: [{ key: 'dd', role: '行操作', desc: '剪切/删除当前整行' }],
    });
  }

  if (seq === 'yy') {
    s.yankBuffer = { text: s.lines[s.row], linewise: true };
    s.pendingKeys = '';
    s.statusMessage = '已复制当前行 (yy)';
    return logAction(s, 'yy', {
      raw: 'yy',
      parts: [{ key: 'yy', role: '行操作', desc: '复制当前整行 (yank)' }],
    });
  }

  if (seq === 'dw' || seq === 'cw') {
    s = pushUndo(s);
    const line = s.lines[s.row];
    const nextW = findNextWord(line, s.col);
    const endIdx = nextW > s.col ? nextW : line.length;
    const deleted = line.slice(s.col, endIdx);
    s.lines[s.row] = line.slice(0, s.col) + line.slice(endIdx);
    s.yankBuffer = { text: deleted, linewise: false };
    s.pendingKeys = '';
    if (seq === 'cw') {
      s.mode = 'INSERT';
      s.statusMessage = '-- INSERT -- (cw 修改单词)';
    } else {
      s.col = clampCol(s.lines[s.row], s.col, 'NORMAL');
      s.statusMessage = '已删除单词 (dw)';
    }
    return logAction(s, seq, {
      raw: seq,
      parts: [
        { key: seq[0], role: '动词', desc: seq[0] === 'd' ? 'delete 删除' : 'change 修改并进入输入' },
        { key: 'w', role: '范围', desc: '到下个词开头 (word)' },
      ],
    });
  }

  // Text objects: ci", ci', di", di(, ci(
  const textObjMatch = seq.match(/^([dc])i(["'(])$/);
  if (textObjMatch) {
    const [, op, delim] = textObjMatch;
    const line = s.lines[s.row];
    const range =
      delim === '('
        ? findPairRange(line, '(', ')')
        : findQuoteRange(line, delim, s.col);
    s.pendingKeys = '';
    if (!range) {
      s.statusMessage = `当前行未找到配对的 ${delim}...`;
      return s;
    }
    const [start, end] = range;
    s = pushUndo(s);
    s.yankBuffer = { text: line.slice(start, end), linewise: false };
    s.lines[s.row] = line.slice(0, start) + line.slice(end);
    s.col = start;
    if (op === 'c') {
      s.mode = 'INSERT';
      s.statusMessage = `-- INSERT -- (${seq} 修改括号/引号内部)`;
    } else {
      s.col = clampCol(s.lines[s.row], start, 'NORMAL');
      s.statusMessage = `已清空内部内容 (${seq})`;
    }
    return logAction(s, seq, {
      raw: seq,
      parts: [
        { key: op, role: '动词', desc: op === 'c' ? 'change 修改' : 'delete 删除' },
        { key: 'i', role: '修饰', desc: 'inner 内部（不含边界符号）' },
        { key: delim, role: '对象', desc: delim === '(' ? '小括号 (...)' : `引号 ${delim}...${delim}` },
      ],
    });
  }

  // Accumulate valid prefixes: digits, g, d, c, y, di, ci
  if (
    /^\d+$/.test(seq) ||
    /^\d+d$/.test(seq) ||
    seq === 'g' ||
    seq === 'd' ||
    seq === 'c' ||
    seq === 'y' ||
    seq === 'di' ||
    seq === 'ci'
  ) {
    return { ...s, pendingKeys: seq, statusMessage: `等待后续按键: ${seq}_` };
  }

  // Clear unrecognized pending keys
  s.pendingKeys = '';

  // Single-key NORMAL / VISUAL commands
  switch (key) {
    case 'h':
    case 'ArrowLeft':
      s.col = Math.max(0, s.col - 1);
      return logAction(s, 'move-hjkl');
    case 'l':
    case 'ArrowRight':
      s.col = clampCol(s.lines[s.row], s.col + 1, 'NORMAL');
      return logAction(s, 'move-hjkl');
    case 'j':
    case 'ArrowDown':
      s.row = Math.min(s.lines.length - 1, s.row + 1);
      s.col = clampCol(s.lines[s.row], s.col, 'NORMAL');
      return logAction(s, 'move-hjkl');
    case 'k':
    case 'ArrowUp':
      s.row = Math.max(0, s.row - 1);
      s.col = clampCol(s.lines[s.row], s.col, 'NORMAL');
      return logAction(s, 'move-hjkl');
    case 'w':
      s.col = findNextWord(s.lines[s.row], s.col);
      return logAction(s, 'w');
    case 'b':
      s.col = findPrevWord(s.lines[s.row], s.col);
      return logAction(s, 'b');
    case '0':
      s.col = 0;
      return logAction(s, '0');
    case '$':
      s.col = Math.max(0, s.lines[s.row].length - 1);
      return logAction(s, '$');
    case 'G':
      s.row = s.lines.length - 1;
      s.col = 0;
      return logAction({ ...s, statusMessage: '已跳至文件末行 (G)' }, 'G');
    case '%': {
      const line = s.lines[s.row];
      const pairs: [string, string][] = [['(', ')'], ['[', ']'], ['{', '}']];
      for (const [open, close] of pairs) {
        const ch = line[s.col];
        if (ch === open) {
          const idx = line.indexOf(close, s.col + 1);
          if (idx !== -1) {
            s.col = idx;
            return logAction({ ...s, statusMessage: '跳至匹配括号 (%)' }, '%');
          }
        } else if (ch === close) {
          const idx = line.lastIndexOf(open, s.col - 1);
          if (idx !== -1) {
            s.col = idx;
            return logAction({ ...s, statusMessage: '跳至匹配括号 (%)' }, '%');
          }
        }
      }
      return s;
    }
    case 'n':
    case 'N': {
      if (!s.searchQuery) return s;
      const hit = findNextSearch(s.lines, s.searchQuery, s.row, s.col, key === 'N');
      if (hit) {
        s.row = hit.row;
        s.col = hit.col;
        s.statusMessage = `匹配 "${s.searchQuery}" (${key === 'n' ? '下一个' : '上一个'})`;
        return logAction(s, key);
      }
      return s;
    }
    case 'i':
      s = pushUndo(s);
      return logAction({ ...s, mode: 'INSERT', statusMessage: '-- INSERT --' }, 'i');
    case 'I':
      s = pushUndo(s);
      return logAction({ ...s, mode: 'INSERT', col: 0, statusMessage: '-- INSERT --' }, 'i');
    case 'a':
      s = pushUndo(s);
      return logAction(
        { ...s, mode: 'INSERT', col: Math.min(s.lines[s.row].length, s.col + 1), statusMessage: '-- INSERT --' },
        'a',
      );
    case 'A':
      s = pushUndo(s);
      return logAction(
        { ...s, mode: 'INSERT', col: s.lines[s.row].length, statusMessage: '-- INSERT --' },
        'a',
      );
    case 'o':
      s = pushUndo(s);
      s.lines.splice(s.row + 1, 0, '');
      return logAction(
        { ...s, mode: 'INSERT', row: s.row + 1, col: 0, statusMessage: '-- INSERT --' },
        'o',
      );
    case 'O':
      s = pushUndo(s);
      s.lines.splice(s.row, 0, '');
      return logAction(
        { ...s, mode: 'INSERT', col: 0, statusMessage: '-- INSERT --' },
        'o',
      );
    case 'x': {
      const line = s.lines[s.row];
      if (line.length > 0) {
        s = pushUndo(s);
        s.lines[s.row] = line.slice(0, s.col) + line.slice(s.col + 1);
        s.col = clampCol(s.lines[s.row], s.col, 'NORMAL');
        s.statusMessage = '已删除光标字符 (x)';
      }
      return logAction(s, 'x');
    }
    case 'p': {
      const yank = s.yankBuffer;
      if (!yank) return s;
      s = pushUndo(s);
      if (yank.linewise) {
        const pasted = yank.text.split('\n');
        s.lines.splice(s.row + 1, 0, ...pasted);
        s.row += 1;
        s.col = 0;
      } else {
        const line = s.lines[s.row];
        const pos = Math.min(line.length, s.col + 1);
        s.lines[s.row] = line.slice(0, pos) + yank.text + line.slice(pos);
        s.col = pos;
      }
      s.statusMessage = '已粘贴 (p)';
      return logAction(s, 'p');
    }
    case 'u': {
      if (s.undoStack.length === 0) {
        return { ...s, statusMessage: 'Already at oldest change' };
      }
      const snap = s.undoStack[s.undoStack.length - 1];
      return logAction(
        {
          ...s,
          redoStack: [...s.redoStack, { lines: [...s.lines], row: s.row, col: s.col }],
          undoStack: s.undoStack.slice(0, -1),
          lines: [...snap.lines],
          row: snap.row,
          col: snap.col,
          statusMessage: '已撤销上一步 (u)',
        },
        'u',
      );
    }
    case 'v':
      if (s.mode === 'VISUAL') {
        return { ...s, mode: 'NORMAL', visualAnchor: null, statusMessage: '-- NORMAL --' };
      }
      return logAction(
        { ...s, mode: 'VISUAL', visualAnchor: { row: s.row, col: s.col }, statusMessage: '-- VISUAL --' },
        'v',
      );
    case ':':
      return { ...s, mode: 'COMMAND', searchMode: false, commandBuffer: '', statusMessage: ':' };
    case '/':
      return { ...s, mode: 'COMMAND', searchMode: true, commandBuffer: '', statusMessage: '/' };
    default:
      return s;
  }
}
