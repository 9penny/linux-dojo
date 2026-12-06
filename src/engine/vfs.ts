import type { ShellState, VfsNode } from '../types';

export function cloneNode(node: VfsNode): VfsNode {
  const copy: VfsNode = {
    ...node,
    archiveEntries: node.archiveEntries ? { ...node.archiveEntries } : undefined,
  };
  if (node.children) {
    copy.children = {};
    for (const [k, v] of Object.entries(node.children)) {
      copy.children[k] = cloneNode(v);
    }
  }
  return copy;
}

export function cloneState(state: ShellState): ShellState {
  return {
    ...state,
    fs: cloneNode(state.fs),
    env: { ...state.env },
    history: [...state.history],
    lastTouchedPaths: [...state.lastTouchedPaths],
    triggeredShortcuts: [...state.triggeredShortcuts],
    editorEvents: {
      openedWith: state.editorEvents.openedWith,
      savedFiles: [...state.editorEvents.savedFiles],
      exitedCleanly: state.editorEvents.exitedCleanly,
      vimActions: [...state.editorEvents.vimActions],
    },
  };
}

export function makeDir(
  name: string,
  children: Record<string, VfsNode> = {},
  permissions = 'drwxr-xr-x',
): VfsNode {
  return {
    type: 'dir',
    name,
    permissions,
    children,
    size: 4096,
    modified: 'Dec 05 21:30',
    hidden: name.startsWith('.') && name !== '.',
  };
}

export function makeFile(
  name: string,
  content = '',
  permissions = '-rw-r--r--',
  archiveEntries?: Record<string, string>,
): VfsNode {
  return {
    type: 'file',
    name,
    permissions,
    content,
    archiveEntries,
    size: archiveEntries ? 1024 + Object.keys(archiveEntries).length * 256 : content.length,
    modified: 'Dec 05 21:30',
    hidden: name.startsWith('.'),
  };
}

export function resolvePath(inputPath: string, cwd: string, home = '/home/jy'): string {
  if (!inputPath || inputPath === '.') return cwd;
  let path = inputPath;
  if (path === '~') {
    path = home;
  } else if (path.startsWith('~/')) {
    path = `${home}/${path.slice(2)}`;
  } else if (!path.startsWith('/')) {
    path = cwd === '/' ? `/${path}` : `${cwd}/${path}`;
  }

  const parts = path.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return '/' + stack.join('/');
}

export function splitParent(absPath: string): { parentPath: string; baseName: string } {
  if (absPath === '/') return { parentPath: '/', baseName: '' };
  const idx = absPath.lastIndexOf('/');
  const parentPath = idx <= 0 ? '/' : absPath.slice(0, idx);
  const baseName = absPath.slice(idx + 1);
  return { parentPath, baseName };
}

export function getNode(root: VfsNode, absPath: string): VfsNode | null {
  if (absPath === '/') return root;
  const parts = absPath.split('/').filter(Boolean);
  let curr: VfsNode = root;
  for (const part of parts) {
    if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
      return null;
    }
    curr = curr.children[part];
  }
  return curr;
}

export function setNode(root: VfsNode, absPath: string, node: VfsNode): boolean {
  const { parentPath, baseName } = splitParent(absPath);
  const parent = getNode(root, parentPath);
  if (!parent || parent.type !== 'dir') return false;
  if (!parent.children) parent.children = {};
  parent.children[baseName] = { ...node, name: baseName, hidden: baseName.startsWith('.') };
  return true;
}

export function ensureDirPath(root: VfsNode, absPath: string): string[] {
  const parts = absPath.split('/').filter(Boolean);
  let curr = root;
  let built = '';
  const created: string[] = [];
  for (const part of parts) {
    built += `/${part}`;
    if (!curr.children) curr.children = {};
    if (!curr.children[part]) {
      curr.children[part] = makeDir(part);
      created.push(built);
    } else if (curr.children[part].type !== 'dir') {
      throw new Error(`mkdir: cannot create directory '${built}': File exists`);
    }
    curr = curr.children[part];
  }
  return created;
}

export function removeNode(root: VfsNode, absPath: string): boolean {
  if (absPath === '/') return false;
  const { parentPath, baseName } = splitParent(absPath);
  const parent = getNode(root, parentPath);
  if (!parent || parent.type !== 'dir' || !parent.children || !parent.children[baseName]) {
    return false;
  }
  delete parent.children[baseName];
  return true;
}

export function formatPromptPath(cwd: string, home = '/home/jy'): string {
  if (cwd === home) return '~';
  if (cwd.startsWith(`${home}/`)) return `~${cwd.slice(home.length)}`;
  return cwd;
}

export function collectFilesRecursive(
  node: VfsNode,
  prefix = '',
): Record<string, string> {
  const out: Record<string, string> = {};
  if (node.type === 'file') {
    out[prefix || node.name] = node.content ?? '';
    return out;
  }
  if (node.children) {
    for (const [name, child] of Object.entries(node.children)) {
      const nextPrefix = prefix ? `${prefix}/${name}` : name;
      Object.assign(out, collectFilesRecursive(child, nextPrefix));
    }
  }
  return out;
}

export function createBaseFilesystem(homeChildren: Record<string, VfsNode>): VfsNode {
  return makeDir('/', {
    home: makeDir('home', {
      jy: makeDir('jy', {
        '.bashrc': makeFile(
          '.bashrc',
          '# ~/.bashrc: executed by bash(1) for non-login shells.\nexport PATH="$HOME/.local/bin:$PATH"\nalias ll="ls -alF"\n',
        ),
        ...homeChildren,
      }),
    }),
    mnt: makeDir('mnt', {
      c: makeDir('c', {
        Users: makeDir('Users', {
          jy: makeDir('jy', {
            Desktop: makeDir('Desktop', {
              'win-note.txt': makeFile(
                'win-note.txt',
                '这是 Windows 桌面文件（位于 /mnt/c，跨 9P 协议，写代码请放 ~/ 下！）\n',
              ),
            }),
          }),
        }),
      }),
    }),
    tmp: makeDir('tmp', {}),
  });
}

export function createInitialShellState(
  homeChildren: Record<string, VfsNode>,
  options?: {
    cwd?: string;
    prevCwd?: string;
    history?: string[];
  },
): ShellState {
  const home = '/home/jy';
  const cwd = options?.cwd ?? home;
  return {
    fs: createBaseFilesystem(homeChildren),
    cwd,
    prevCwd: options?.prevCwd ?? home,
    home,
    user: 'jy',
    host: 'wsl-ubuntu',
    env: {
      USER: 'jy',
      HOME: home,
      PATH: '/home/jy/.local/bin:/usr/local/bin:/usr/bin:/bin',
      SHELL: '/bin/bash',
    },
    history: options?.history ?? [],
    lastExitCode: 0,
    lastTouchedPaths: [],
    triggeredShortcuts: [],
    editorEvents: {
      savedFiles: [],
      exitedCleanly: false,
      vimActions: [],
    },
  };
}
