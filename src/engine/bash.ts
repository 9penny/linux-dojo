import type { CommandExecution, ShellState, VfsNode } from '../types';
import {
  cloneNode,
  cloneState,
  collectFilesRecursive,
  ensureDirPath,
  getNode,
  makeDir,
  makeFile,
  removeNode,
  resolvePath,
  setNode,
  splitParent,
} from './vfs';

export function tokenizeCommand(raw: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: "'" | '"' | null = null;
  let escaping = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escaping) {
      current += ch;
      escaping = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escaping = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

function expandEnvSimple(token: string, rawWasSingleQuoted: boolean, env: Record<string, string>): string {
  if (rawWasSingleQuoted) return token;
  return token.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, name: string) => env[name] ?? '');
}

function listDirFormatted(node: VfsNode, showAll: boolean, longFormat: boolean): string[] {
  if (node.type === 'file') {
    if (longFormat) {
      return [`${node.permissions} 1 jy jy ${String(node.size ?? 0).padStart(5)} ${node.modified ?? 'Dec 05 21:30'} ${node.name}`];
    }
    return [node.name];
  }
  const entries = Object.values(node.children ?? {})
    .filter((child) => showAll || !child.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (!longFormat) {
    const names = showAll ? ['.', '..', ...entries.map((e) => (e.type === 'dir' ? `${e.name}/` : e.name))] : entries.map((e) => (e.type === 'dir' ? `${e.name}/` : e.name));
    return names.length ? [names.join('  ')] : [];
  }

  const lines: string[] = [];
  if (showAll) {
    lines.push('drwxr-xr-x 2 jy jy  4096 Dec 05 21:30 .');
    lines.push('drwxr-xr-x 2 jy jy  4096 Dec 05 21:30 ..');
  }
  for (const e of entries) {
    const size = String(e.size ?? 0).padStart(5);
    const suffix = e.type === 'dir' ? '/' : '';
    lines.push(`${e.permissions} 1 jy jy ${size} ${e.modified ?? 'Dec 05 21:30'} ${e.name}${suffix}`);
  }
  return lines;
}

function renderTree(node: VfsNode, prefix = '', showHidden = false): string[] {
  const lines: string[] = [];
  const children = Object.values(node.children ?? {})
    .filter((c) => showHidden || !c.name.startsWith('.'))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  children.forEach((child, idx) => {
    const isLast = idx === children.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    lines.push(`${prefix}${connector}${child.name}${child.type === 'dir' ? '/' : ''}`);
    if (child.type === 'dir') {
      lines.push(...renderTree(child, `${prefix}${isLast ? '    ' : '│   '}`, showHidden));
    }
  });
  return lines;
}

export function executeCommand(rawInput: string, prevState: ShellState): CommandExecution {
  const trimmed = rawInput.trim();
  const next = cloneState(prevState);
  next.lastTouchedPaths = [];

  if (!trimmed) {
    return { nextState: next, stdout: [], stderr: [], exitCode: 0 };
  }

  if (next.history[next.history.length - 1] !== trimmed) {
    next.history.push(trimmed);
  }

  // Handle chained && commands smoothly for convenience
  if (trimmed.includes(' && ') && !trimmed.startsWith('echo ')) {
    const parts = trimmed.split(' && ').map((p) => p.trim()).filter(Boolean);
    let currState = next;
    const allOut: string[] = [];
    const allErr: string[] = [];
    for (const part of parts) {
      const res = executeCommand(part, currState);
      currState = res.nextState;
      allOut.push(...res.stdout);
      allErr.push(...res.stderr);
      if (res.exitCode !== 0 || res.openEditor) {
        return {
          nextState: currState,
          stdout: allOut,
          stderr: allErr,
          exitCode: res.exitCode,
          openEditor: res.openEditor,
        };
      }
    }
    return { nextState: currState, stdout: allOut, stderr: allErr, exitCode: 0 };
  }

  const tokens = tokenizeCommand(trimmed);
  const cmd = tokens[0];
  const args = tokens.slice(1);

  const fail = (msg: string, code = 1): CommandExecution => {
    next.lastExitCode = code;
    return { nextState: next, stdout: [], stderr: [msg], exitCode: code };
  };

  const ok = (stdout: string[] = [], extra?: Partial<CommandExecution>): CommandExecution => {
    next.lastExitCode = 0;
    return { nextState: next, stdout, stderr: [], exitCode: 0, ...extra };
  };

  switch (cmd) {
    case 'pwd':
      return ok([next.cwd]);

    case 'clear':
      return ok([], { clearScreen: true });

    case 'help':
      return ok([
        'Linux Dojo 可用命令速查（当前章节支持）：',
        '  导航查看 : pwd, ls [-la], cd [dir|-|~], tree [-a]',
        '  文件操作 : mkdir [-p], touch, cp [-r], mv, rm [-r|-rf]',
        '  内容读取 : cat, head [-n N], tail [-n N], wc [-l], echo',
        '  打包压缩 : tar -czvf <包> <目标>, tar -tf <包>, tar -xzvf <包> [-C 目录]',
        '  终端编辑 : nano <文件>, vim <文件>',
        '  辅助工具 : history, clear, help',
      ]);

    case 'history':
      return ok(next.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`));

    case 'echo': {
      const rawAfter = trimmed.slice(4).trim();
      const singleQuoted = rawAfter.startsWith("'") && rawAfter.endsWith("'");
      const expanded = args.map((t) => expandEnvSimple(t, singleQuoted, next.env));
      return ok([expanded.join(' ')]);
    }

    case 'ls': {
      let showAll = false;
      let longFormat = false;
      const targets: string[] = [];
      for (const a of args) {
        if (a.startsWith('-')) {
          if (a.includes('a')) showAll = true;
          if (a.includes('l')) longFormat = true;
        } else {
          targets.push(a);
        }
      }
      const pathArg = targets[0] ?? '.';
      const abs = resolvePath(pathArg, next.cwd, next.home);
      const node = getNode(next.fs, abs);
      if (!node) return fail(`ls: cannot access '${pathArg}': No such file or directory`, 2);
      return ok(listDirFormatted(node, showAll, longFormat));
    }

    case 'tree': {
      let showHidden = false;
      let pathArg = '.';
      for (const a of args) {
        if (a === '-a') showHidden = true;
        else if (!a.startsWith('-')) pathArg = a;
      }
      const abs = resolvePath(pathArg, next.cwd, next.home);
      const node = getNode(next.fs, abs);
      if (!node || node.type !== 'dir') return fail(`tree: '${pathArg}': No such directory`);
      return ok([pathArg, ...renderTree(node, '', showHidden)]);
    }

    case 'cd': {
      const target = args[0] ?? '~';
      if (target === '-') {
        const dest = next.prevCwd;
        next.prevCwd = next.cwd;
        next.cwd = dest;
        return ok([dest]);
      }
      const abs = resolvePath(target, next.cwd, next.home);
      const node = getNode(next.fs, abs);
      if (!node) return fail(`bash: cd: ${target}: No such file or directory`);
      if (node.type !== 'dir') return fail(`bash: cd: ${target}: Not a directory`);
      next.prevCwd = next.cwd;
      next.cwd = abs;
      return ok([]);
    }

    case 'mkdir': {
      let parents = false;
      const targets: string[] = [];
      for (const a of args) {
        if (a === '-p') parents = true;
        else if (!a.startsWith('-')) targets.push(a);
      }
      if (!targets.length) return fail('mkdir: missing operand');

      for (const t of targets) {
        const abs = resolvePath(t, next.cwd, next.home);
        if (parents) {
          try {
            const created = ensureDirPath(next.fs, abs);
            next.lastTouchedPaths.push(...created);
          } catch (err) {
            return fail(err instanceof Error ? err.message : String(err));
          }
        } else {
          if (getNode(next.fs, abs)) {
            return fail(`mkdir: cannot create directory '${t}': File exists`);
          }
          const { parentPath, baseName } = splitParent(abs);
          const parent = getNode(next.fs, parentPath);
          if (!parent || parent.type !== 'dir') {
            return fail(`mkdir: cannot create directory '${t}': No such file or directory（提示：多层目录加 -p）`);
          }
          setNode(next.fs, abs, makeDir(baseName));
          next.lastTouchedPaths.push(abs);
        }
      }
      return ok([]);
    }

    case 'touch': {
      const targets = args.filter((a) => !a.startsWith('-'));
      if (!targets.length) return fail('touch: missing file operand');
      for (const t of targets) {
        const abs = resolvePath(t, next.cwd, next.home);
        const existing = getNode(next.fs, abs);
        if (existing) {
          existing.modified = 'Dec 05 22:00';
          next.lastTouchedPaths.push(abs);
        } else {
          const { parentPath, baseName } = splitParent(abs);
          const parent = getNode(next.fs, parentPath);
          if (!parent || parent.type !== 'dir') {
            return fail(`touch: cannot touch '${t}': No such file or directory`);
          }
          setNode(next.fs, abs, makeFile(baseName, ''));
          next.lastTouchedPaths.push(abs);
        }
      }
      return ok([]);
    }

    case 'cat': {
      const targets = args.filter((a) => !a.startsWith('-'));
      if (!targets.length) return fail('cat: missing file operand');
      const lines: string[] = [];
      for (const t of targets) {
        const abs = resolvePath(t, next.cwd, next.home);
        const node = getNode(next.fs, abs);
        if (!node) return fail(`cat: ${t}: No such file or directory`);
        if (node.type === 'dir') return fail(`cat: ${t}: Is a directory`);
        const content = node.content ?? '';
        lines.push(...content.replace(/\n$/, '').split('\n'));
      }
      return ok(lines);
    }

    case 'head':
    case 'tail': {
      let count = 10;
      const targets: string[] = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-n' && args[i + 1]) {
          count = Math.max(1, parseInt(args[i + 1], 10) || 10);
          i++;
        } else if (/^-\d+$/.test(a)) {
          count = Math.max(1, parseInt(a.slice(1), 10) || 10);
        } else if (!a.startsWith('-')) {
          targets.push(a);
        }
      }
      if (!targets.length) return fail(`${cmd}: missing file operand`);
      const abs = resolvePath(targets[0], next.cwd, next.home);
      const node = getNode(next.fs, abs);
      if (!node) return fail(`${cmd}: cannot open '${targets[0]}' for reading: No such file or directory`);
      if (node.type === 'dir') return fail(`${cmd}: error reading '${targets[0]}': Is a directory`);
      const contentLines = (node.content ?? '').replace(/\n$/, '').split('\n');
      const sliced = cmd === 'head' ? contentLines.slice(0, count) : contentLines.slice(-count);
      return ok(sliced);
    }

    case 'wc': {
      let onlyLines = false;
      const targets: string[] = [];
      for (const a of args) {
        if (a.startsWith('-') && a.includes('l')) onlyLines = true;
        else if (!a.startsWith('-')) targets.push(a);
      }
      if (!targets.length) return fail('wc: missing file operand');
      const abs = resolvePath(targets[0], next.cwd, next.home);
      const node = getNode(next.fs, abs);
      if (!node) return fail(`wc: ${targets[0]}: No such file or directory`);
      if (node.type === 'dir') return fail(`wc: ${targets[0]}: Is a directory`);
      const content = node.content ?? '';
      const lineCount = content ? content.replace(/\n$/, '').split('\n').length : 0;
      const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
      const byteCount = content.length;
      if (onlyLines) return ok([`${lineCount} ${targets[0]}`]);
      return ok([` ${lineCount} ${wordCount} ${byteCount} ${targets[0]}`]);
    }

    case 'cp': {
      let recursive = false;
      const paths: string[] = [];
      for (const a of args) {
        if (a.startsWith('-') && (a.includes('r') || a.includes('R'))) recursive = true;
        else if (!a.startsWith('-')) paths.push(a);
      }
      if (paths.length < 2) return fail('cp: missing destination file operand');
      const srcAbs = resolvePath(paths[0], next.cwd, next.home);
      const dstAbs = resolvePath(paths[1], next.cwd, next.home);
      const srcNode = getNode(next.fs, srcAbs);
      if (!srcNode) return fail(`cp: cannot stat '${paths[0]}': No such file or directory`);
      if (srcNode.type === 'dir' && !recursive) {
        return fail(`cp: -r not specified; omitting directory '${paths[0]}'（提示：复制目录需要加 -r）`);
      }
      const existingDst = getNode(next.fs, dstAbs);
      const finalPath = existingDst && existingDst.type === 'dir' ? `${dstAbs}/${srcNode.name}` : dstAbs;
      const { parentPath } = splitParent(finalPath);
      const parent = getNode(next.fs, parentPath);
      if (!parent || parent.type !== 'dir') {
        return fail(`cp: cannot create '${paths[1]}': No such file or directory`);
      }
      setNode(next.fs, finalPath, cloneNode(srcNode));
      next.lastTouchedPaths.push(finalPath);
      return ok([]);
    }

    case 'mv': {
      const paths = args.filter((a) => !a.startsWith('-'));
      if (paths.length < 2) return fail('mv: missing destination file operand');
      const srcAbs = resolvePath(paths[0], next.cwd, next.home);
      const dstAbs = resolvePath(paths[1], next.cwd, next.home);
      const srcNode = getNode(next.fs, srcAbs);
      if (!srcNode) return fail(`mv: cannot stat '${paths[0]}': No such file or directory`);
      const existingDst = getNode(next.fs, dstAbs);
      const finalPath = existingDst && existingDst.type === 'dir' ? `${dstAbs}/${srcNode.name}` : dstAbs;
      const { parentPath } = splitParent(finalPath);
      const parent = getNode(next.fs, parentPath);
      if (!parent || parent.type !== 'dir') {
        return fail(`mv: cannot move '${paths[0]}' to '${paths[1]}': No such file or directory`);
      }
      const cloned = cloneNode(srcNode);
      removeNode(next.fs, srcAbs);
      setNode(next.fs, finalPath, cloned);
      next.lastTouchedPaths.push(finalPath);
      return ok([]);
    }

    case 'rm': {
      let recursive = false;
      let force = false;
      const targets: string[] = [];
      for (const a of args) {
        if (a.startsWith('-')) {
          if (a.includes('r') || a.includes('R')) recursive = true;
          if (a.includes('f')) force = true;
        } else {
          targets.push(a);
        }
      }
      if (!targets.length) return fail('rm: missing operand');
      for (const t of targets) {
        const abs = resolvePath(t, next.cwd, next.home);
        if (abs === '/' || abs === '/home' || abs === next.home) {
          return fail(`rm: 安全拦截！禁止删除核心目录 '${t}'`);
        }
        const node = getNode(next.fs, abs);
        if (!node) {
          if (force) continue;
          return fail(`rm: cannot remove '${t}': No such file or directory`);
        }
        if (node.type === 'dir' && !recursive) {
          return fail(`rm: cannot remove '${t}': Is a directory（提示：删除目录需要加 -r）`);
        }
        removeNode(next.fs, abs);
        next.lastTouchedPaths.push(abs);
      }
      return ok([]);
    }

    case 'tar': {
      let mode: 'create' | 'extract' | 'list' | null = null;
      let verbose = false;
      let archiveArg = '';
      let targetDir = next.cwd;
      const rest: string[] = [];

      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-C' && args[i + 1]) {
          targetDir = resolvePath(args[i + 1], next.cwd, next.home);
          i++;
          continue;
        }
        if (a.startsWith('-')) {
          if (a.includes('c')) mode = 'create';
          if (a.includes('x')) mode = 'extract';
          if (a.includes('t')) mode = 'list';
          if (a.includes('v')) verbose = true;
          if (a.includes('f')) {
            if (args[i + 1]) {
              archiveArg = args[i + 1];
              i++;
            }
          }
        } else {
          rest.push(a);
        }
      }

      if (!mode || !archiveArg) {
        return fail('tar: 用法示例: tar -tf 包.tar.gz | tar -xzvf 包.tar.gz -C 目标目录 | tar -czvf 包.tar.gz 源目录');
      }

      const archiveAbs = resolvePath(archiveArg, next.cwd, next.home);

      if (mode === 'list') {
        const node = getNode(next.fs, archiveAbs);
        if (!node || !node.archiveEntries) {
          return fail(`tar: ${archiveArg}: Cannot open or not a valid tar archive`);
        }
        return ok(Object.keys(node.archiveEntries).sort());
      }

      if (mode === 'extract') {
        const node = getNode(next.fs, archiveAbs);
        if (!node || !node.archiveEntries) {
          return fail(`tar: ${archiveArg}: Cannot open or not a valid tar archive`);
        }
        const dirNode = getNode(next.fs, targetDir);
        if (!dirNode || dirNode.type !== 'dir') {
          return fail(`tar: ${targetDir}: Cannot open: No such directory（提示：先 mkdir 创建目标目录）`);
        }
        const outLines: string[] = [];
        for (const [relPath, content] of Object.entries(node.archiveEntries)) {
          const full = resolvePath(relPath, targetDir, next.home);
          const { parentPath, baseName } = splitParent(full);
          ensureDirPath(next.fs, parentPath);
          setNode(next.fs, full, makeFile(baseName, content));
          next.lastTouchedPaths.push(full);
          if (verbose) outLines.push(relPath);
        }
        return ok(outLines);
      }

      if (mode === 'create') {
        if (!rest.length) return fail('tar: Cowardly refusing to create an empty archive（请指定要打包的文件/目录）');
        const entries: Record<string, string> = {};
        const outLines: string[] = [];
        for (const item of rest) {
          const itemAbs = resolvePath(item, next.cwd, next.home);
          const itemNode = getNode(next.fs, itemAbs);
          if (!itemNode) return fail(`tar: ${item}: Cannot stat: No such file or directory`);
          const collected = collectFilesRecursive(itemNode, item.replace(/\/$/, ''));
          for (const [k, v] of Object.entries(collected)) {
            entries[k] = v;
            if (verbose) outLines.push(k);
          }
        }
        const { parentPath, baseName } = splitParent(archiveAbs);
        const parent = getNode(next.fs, parentPath);
        if (!parent || parent.type !== 'dir') {
          return fail(`tar: ${archiveArg}: Cannot open: No such directory`);
        }
        setNode(next.fs, archiveAbs, makeFile(baseName, '[binary tar.gz archive]', '-rw-r--r--', entries));
        next.lastTouchedPaths.push(archiveAbs);
        return ok(outLines);
      }
      return fail('tar: invalid mode');
    }

    case 'nano':
    case 'vim':
    case 'vi': {
      const editor: 'nano' | 'vim' = cmd === 'nano' ? 'nano' : 'vim';
      const target = args[0];
      if (!target) return fail(`${cmd}: 请指定要编辑的文件名，例如 ${cmd} config.env`);
      const abs = resolvePath(target, next.cwd, next.home);
      const existing = getNode(next.fs, abs);
      if (existing && existing.type === 'dir') {
        return fail(`${cmd}: '${target}' is a directory`);
      }
      const { parentPath } = splitParent(abs);
      const parent = getNode(next.fs, parentPath);
      if (!parent || parent.type !== 'dir') {
        return fail(`${cmd}: directory for '${target}' does not exist`);
      }
      next.editorEvents.openedWith = editor;
      return ok([`Opening ${target} in ${editor}...`], {
        openEditor: {
          editor,
          filePath: abs,
          initialContent: existing?.content ?? '',
        },
      });
    }

    default:
      return fail(`bash: ${cmd}: command not found（输入 help 查看本关可用命令）`, 127);
  }
}

export function completeInput(
  input: string,
  state: ShellState,
): { completed: string; suggestions: string[] } {
  const parts = input.split(' ');
  const commands = [
    'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cp', 'mv', 'rm',
    'cat', 'head', 'tail', 'wc', 'tar', 'tree', 'echo',
    'nano', 'vim', 'clear', 'history', 'help',
  ];

  if (parts.length <= 1) {
    const prefix = parts[0] ?? '';
    const matches = commands.filter((c) => c.startsWith(prefix));
    if (matches.length === 1) return { completed: `${matches[0]} `, suggestions: [] };
    return { completed: input, suggestions: matches };
  }

  const last = parts[parts.length - 1];
  const slashIdx = last.lastIndexOf('/');
  const dirPart = slashIdx >= 0 ? last.slice(0, slashIdx + 1) : '';
  const namePart = slashIdx >= 0 ? last.slice(slashIdx + 1) : last;

  const lookupDir = dirPart ? resolvePath(dirPart, state.cwd, state.home) : state.cwd;
  const dirNode = getNode(state.fs, lookupDir);
  if (!dirNode || dirNode.type !== 'dir' || !dirNode.children) {
    return { completed: input, suggestions: [] };
  }

  const matches = Object.values(dirNode.children)
    .filter((child) => {
      if (!namePart && child.name.startsWith('.')) return false;
      return child.name.startsWith(namePart);
    })
    .map((c) => `${dirPart}${c.name}${c.type === 'dir' ? '/' : ''}`)
    .sort();

  if (matches.length === 1) {
    const nextParts = [...parts.slice(0, -1), matches[0]];
    return { completed: nextParts.join(' '), suggestions: [] };
  }
  return { completed: input, suggestions: matches };
}
