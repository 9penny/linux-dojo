import type { ChapterSpec } from '../types';
import { createInitialShellState, getNode, makeDir, makeFile } from '../engine/vfs';

export const CHAPTERS: ChapterSpec[] = [
  {
    id: 1,
    title: '第 1 章：终端初体验与文件系统漫游',
    shortTitle: '文件系统漫游',
    tagline: '建立 Linux 树状目录空间感，顺手打通 WSL ~/ 边界',
    stage: '第一阶段 · 起步与手感',
    visualizerLabel: '实时目录树',
    status: 'playable',
    levelCount: 5,
    levels: [
      {
        id: '1-1',
        chapterId: 1,
        index: 1,
        title: '我在哪？周围有什么？',
        subtitle: 'pwd & ls',
        concept: 'Linux 没有 C 盘 D 盘，整个文件系统是一棵从根目录 / 长出来的倒挂大树。你每次打开 WSL Ubuntu，默认站在自己的家目录 ~（即 /home/jy）。',
        briefing: '先用 pwd 确认你当前的绝对路径，再用 ls 看看家目录下有哪些文件夹。',
        hints: [
          '输入 pwd 后按回车，它会打印当前所在目录（Print Working Directory）。',
          '再输入 ls 按回车，列出当前目录里的可见文件与文件夹。',
        ],
        solution: 'pwd\nls',
        visualizer: 'tree',
        wslTip: '在 WSL 里，~ 对应原生 Linux ext4 虚拟磁盘，读写速度极快。',
        setup: () =>
          createInitialShellState({
            projects: makeDir('projects', {
              'README.md': makeFile('README.md', '# My WSL Projects\n代码都放这里！\n'),
            }),
            notes: makeDir('notes', {
              'welcome.txt': makeFile('welcome.txt', '欢迎来到 Linux Dojo！\n'),
            }),
            'hello.txt': makeFile('hello.txt', 'Hello, Linux Dojo!\n'),
          }),
        goals: [
          {
            id: 'g1',
            label: '运行 pwd 查看当前所在路径',
            check: (_s, cmds) => cmds.some((c) => c.trim() === 'pwd'),
          },
          {
            id: 'g2',
            label: '运行 ls 查看当前目录内容',
            check: (_s, cmds) => cmds.some((c) => /^ls(\s|$)/.test(c.trim())),
          },
        ],
      },
      {
        id: '1-2',
        chapterId: 1,
        index: 2,
        title: '看见隐藏世界',
        subtitle: 'ls -la',
        concept: 'Linux 里凡是文件名以英文句点 "." 开头的（如 .bashrc、.env、.git），都是隐藏文件！普通 ls 看不到它们，必须加 -a（all）；加上 -l（long）还能看权限、大小和修改时间。',
        briefing: '家目录下藏着一个秘密文件 .secret-dojo，先用 ls -la 把它找出来，再用 cat 读出里面的内容。',
        hints: [
          '合起来写 ls -la（或 ls -al）就能同时显示隐藏文件和详细信息。',
          '看到 .secret-dojo 后，运行 cat .secret-dojo 查看内容。',
        ],
        solution: 'ls -la\ncat .secret-dojo',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState({
            '.secret-dojo': makeFile(
              '.secret-dojo',
              '恭喜发现隐藏文件！以后查 .env、.bashrc、.gitignore 都靠 ls -la。\n',
            ),
            '.env.example': makeFile('.env.example', 'OPENAI_API_KEY=your_key_here\n'),
            docs: makeDir('docs', {}),
          }),
        goals: [
          {
            id: 'g1',
            label: '使用 ls -la（或 ls -a）显示隐藏文件',
            check: (_s, cmds) => cmds.some((c) => /^ls\s+.*-[a-zA-Z]*a/.test(c.trim())),
          },
          {
            id: 'g2',
            label: '用 cat 读取隐藏文件 .secret-dojo',
            check: (_s, cmds) => cmds.some((c) => /^cat\s+.*\.secret-dojo/.test(c.trim())),
          },
        ],
      },
      {
        id: '1-3',
        chapterId: 1,
        index: 3,
        title: '目录穿越与 Tab 补全',
        subtitle: 'cd / . / .. / ~',
        concept: 'cd 用来切换目录：相对路径从当前位置出发（.. 表示上一级目录）；绝对路径从 / 出发；~ 永远指向你的家目录。敲路径时按 Tab 键可以自动补全，少打 70% 的字！',
        briefing: '先进入 projects/ai-cli/src 目录，再退回上一级（projects/ai-cli），最后一步直接回到家目录 ~。',
        hints: [
          '可以一步到位：cd projects/ai-cli/src（输入 cd pro 后试试按 Tab！）',
          '返回上一级目录：cd ..',
          '无论在哪，直接敲 cd 或 cd ~ 都能瞬间回家。',
        ],
        solution: 'cd projects/ai-cli/src\ncd ..\ncd ~',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState({
            projects: makeDir('projects', {
              'ai-cli': makeDir('ai-cli', {
                src: makeDir('src', {
                  'main.ts': makeFile('main.ts', 'console.log("hello agy & codex");\n'),
                }),
                'package.json': makeFile('package.json', '{ "name": "ai-cli" }\n'),
              }),
            }),
          }),
        goals: [
          {
            id: 'g1',
            label: '进入 projects/ai-cli/src 目录',
            check: (_s, cmds) =>
              cmds.some((c) => c.includes('src') && c.trim().startsWith('cd ')),
          },
          {
            id: 'g2',
            label: '使用 cd .. 返回上一级目录',
            check: (_s, cmds) => cmds.some((c) => /^cd\s+\.\./.test(c.trim())),
          },
          {
            id: 'g3',
            label: '最终回到家目录 /home/jy（cd 或 cd ~）',
            check: (s, cmds) => s.cwd === '/home/jy' && cmds.length >= 3,
          },
        ],
      },
      {
        id: '1-4',
        chapterId: 1,
        index: 4,
        title: '回头草神器：秒切上个目录',
        subtitle: 'cd -',
        concept: '开发时经常在两个很深的目录之间反复横跳（比如代码目录和日志目录）。不用重新敲一长串路径，敲 cd - 就能像遥控器的“返回上一个频道”一样来回秒切！',
        briefing: '你当前在 ~/projects/webapp/src，先跳去 /tmp，再用 cd - 一键切回 ~/projects/webapp/src。',
        hints: [
          '第一步输入：cd /tmp',
          '第二步输入：cd -（注意 cd 和短横线之间有空格），终端会自动打印切回去的路径。',
        ],
        solution: 'cd /tmp\ncd -',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState(
            {
              projects: makeDir('projects', {
                webapp: makeDir('webapp', {
                  src: makeDir('src', {
                    'App.tsx': makeFile('App.tsx', 'export default function App() {}\n'),
                  }),
                }),
              }),
            },
            { cwd: '/home/jy/projects/webapp/src', prevCwd: '/home/jy' },
          ),
        goals: [
          {
            id: 'g1',
            label: '先切换到 /tmp 目录',
            check: (_s, cmds) => cmds.some((c) => /^cd\s+\/tmp\/?$/.test(c.trim())),
          },
          {
            id: 'g2',
            label: '使用 cd - 秒切回 ~/projects/webapp/src',
            check: (s, cmds) =>
              cmds.some((c) => /^cd\s+-$/.test(c.trim())) &&
              s.cwd === '/home/jy/projects/webapp/src',
          },
        ],
      },
      {
        id: '1-5',
        chapterId: 1,
        index: 5,
        title: 'WSL 边界寻宝战',
        subtitle: '~/ vs /mnt/c/',
        concept: 'WSL2 里，/mnt/c/ 是通过 9P 协议跨虚拟机访问 Windows 磁盘（小文件读写慢 5~20 倍）；~/ 才是原生 Linux ext4。记住铁律：代码项目全放 ~/，/mnt/c/ 只偶尔互传文件。',
        briefing: '先看一眼 Windows 桌面里的 /mnt/c/Users/jy/Desktop/win-note.txt，再钻进 ~/dojo-maze 里找到藏着的隐藏文件 .flag.txt 并读出暗号！',
        hints: [
          '读 Windows 侧文件：cat /mnt/c/Users/jy/Desktop/win-note.txt',
          '可以用 tree -a ~/dojo-maze 或一路 cd + ls -la 深入迷宫找到 .flag.txt。',
          '找到后用 cat 读出 .flag.txt 即可过关！',
        ],
        solution: 'cat /mnt/c/Users/jy/Desktop/win-note.txt\ncat ~/dojo-maze/room-b/vault/.flag.txt',
        visualizer: 'tree',
        wslTip: '在真实 WSL 里，敲 explorer.exe . 可以直接用 Windows 资源管理器打开当前 Linux 目录。',
        setup: () =>
          createInitialShellState({
            'dojo-maze': makeDir('dojo-maze', {
              'room-a': makeDir('room-a', {
                'sign.txt': makeFile('sign.txt', '这里是死胡同，往 room-b 看看！\n'),
              }),
              'room-b': makeDir('room-b', {
                vault: makeDir('vault', {
                  '.flag.txt': makeFile(
                    '.flag.txt',
                    'FLAG{WSL_HOME_EXT4_FAST}\n恭喜通关第 1 章！记住：项目代码一律放 ~/ 下！\n',
                  ),
                }),
              }),
            }),
          }),
        goals: [
          {
            id: 'g1',
            label: '读取 /mnt/c/Users/jy/Desktop/win-note.txt 感受跨盘路径',
            check: (_s, cmds) => cmds.some((c) => c.includes('win-note.txt') && c.trim().startsWith('cat ')),
          },
          {
            id: 'g2',
            label: '在 ~/dojo-maze 深处找到并 cat 隐藏文件 .flag.txt',
            check: (_s, cmds) => cmds.some((c) => c.includes('.flag.txt') && c.trim().startsWith('cat ')),
          },
        ],
      },
    ],
  },
  {
    id: 2,
    title: '第 2 章：文件操作、tar 打包与快捷键靶场',
    shortTitle: '文件、tar 与手感',
    tagline: '掌握增删改查、tar 防炸弹解压，并把终端快捷键刻进肌肉记忆',
    stage: '第一阶段 · 起步与手感',
    visualizerLabel: '文件动态 / 快捷键靶场',
    status: 'playable',
    levelCount: 6,
    levels: [
      {
        id: '2-1',
        chapterId: 2,
        index: 1,
        title: '一键搭骨架：mkdir -p 与 touch',
        subtitle: 'mkdir -p & touch',
        concept: 'mkdir 一次建多层嵌套目录时，如果父目录不存在会直接报错；加上 -p（parents）就能沿途自动把缺失的父目录一并建好，且目录已存在也不报错。touch 用来快速创建空文件。',
        briefing: '在当前目录一次性创建 app/src/utils 三层目录，并在里面创建空文件 app/src/utils/helper.ts。',
        hints: [
          '多层创建：mkdir -p app/src/utils',
          '创建文件：touch app/src/utils/helper.ts',
        ],
        solution: 'mkdir -p app/src/utils\ntouch app/src/utils/helper.ts',
        visualizer: 'tree',
        setup: () => createInitialShellState({}),
        goals: [
          {
            id: 'g1',
            label: '创建多层目录 ~/app/src/utils',
            check: (s) => getNode(s.fs, '/home/jy/app/src/utils')?.type === 'dir',
          },
          {
            id: 'g2',
            label: '创建文件 ~/app/src/utils/helper.ts',
            check: (s) => getNode(s.fs, '/home/jy/app/src/utils/helper.ts')?.type === 'file',
          },
        ],
      },
      {
        id: '2-2',
        chapterId: 2,
        index: 2,
        title: '复制、移动与重命名',
        subtitle: 'cp -r & mv',
        concept: 'Linux 没有单独的 rename 命令——重命名就是用 mv 把文件“移动到新名字”。另外 cp 复制整个文件夹时必须加 -r（recursive 递归），否则会报错跳过目录。',
        briefing: '1）把 draft.md 重命名为 release.md；2）把整个 template 目录递归复制一份叫 my-site。',
        hints: [
          '重命名：mv draft.md release.md',
          '复制目录必须带 -r：cp -r template my-site',
        ],
        solution: 'mv draft.md release.md\ncp -r template my-site',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState({
            'draft.md': makeFile('draft.md', '# Release v1.0\n'),
            template: makeDir('template', {
              'index.html': makeFile('index.html', '<h1>Hello</h1>\n'),
              'style.css': makeFile('style.css', 'body { margin: 0; }\n'),
            }),
          }),
        goals: [
          {
            id: 'g1',
            label: '将 draft.md 重命名为 release.md',
            check: (s) =>
              !getNode(s.fs, '/home/jy/draft.md') &&
              getNode(s.fs, '/home/jy/release.md')?.type === 'file',
          },
          {
            id: 'g2',
            label: '递归复制 template 目录为 my-site',
            check: (s) =>
              getNode(s.fs, '/home/jy/template')?.type === 'dir' &&
              getNode(s.fs, '/home/jy/my-site/index.html')?.type === 'file',
          },
        ],
      },
      {
        id: '2-3',
        chapterId: 2,
        index: 3,
        title: '看文件四件套：别拿 cat 轰炸大日志',
        subtitle: 'head / tail / wc -l',
        concept: '几万行的日志文件千万别直接 cat 刷屏！用 head -n 看开头几行，用 tail -n 看最新结尾几行，用 wc -l 一秒数出总行数。',
        briefing: 'server.log 里有不少日志，依次用 head -n 3 看前 3 行、tail -n 3 看最后 3 行、wc -l 统计总行数。',
        hints: [
          '前 3 行：head -n 3 server.log',
          '后 3 行：tail -n 3 server.log',
          '数行数：wc -l server.log',
        ],
        solution: 'head -n 3 server.log\ntail -n 3 server.log\nwc -l server.log',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState({
            'server.log': makeFile(
              'server.log',
              [
                '[09:00:01] INFO  Booting linux-dojo API...',
                '[09:00:02] INFO  Connected to database',
                '[09:00:03] INFO  Listening on :3000',
                '[09:01:12] INFO  GET /health 200 2ms',
                '[09:02:45] WARN  Slow query 412ms',
                '[09:03:01] INFO  GET /api/levels 200 9ms',
                '[09:04:19] ERROR Connection reset by peer',
                '[09:04:20] INFO  Retrying upstream...',
                '[09:04:21] INFO  Recovered OK',
              ].join('\n') + '\n',
            ),
          }),
        goals: [
          {
            id: 'g1',
            label: '用 head -n 3 查看 server.log 前 3 行',
            check: (_s, cmds) => cmds.some((c) => /^head\s+.*3.*server\.log/.test(c.trim())),
          },
          {
            id: 'g2',
            label: '用 tail -n 3 查看 server.log 最后 3 行',
            check: (_s, cmds) => cmds.some((c) => /^tail\s+.*3.*server\.log/.test(c.trim())),
          },
          {
            id: 'g3',
            label: '用 wc -l 统计 server.log 总行数',
            check: (_s, cmds) => cmds.some((c) => /^wc\s+-l\s+server\.log/.test(c.trim())),
          },
        ],
      },
      {
        id: '2-4',
        chapterId: 2,
        index: 4,
        title: '安全删除红线：rm 与 rm -r',
        subtitle: 'rm / rm -r',
        concept: 'Linux 终端里的 rm 不进回收站，删了基本找不回！删普通文件直接 rm，删非空文件夹需要 rm -r。老手习惯：敲 rm -rf 前一定先用 ls 看一眼目标！',
        briefing: '先确认内容，然后删掉多余的 debug.tmp 文件和整个 old-cache 目录，保留 important.txt！',
        hints: [
          '删文件：rm debug.tmp',
          '删整个目录：rm -r old-cache',
        ],
        solution: 'rm debug.tmp\nrm -r old-cache',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState({
            'debug.tmp': makeFile('debug.tmp', 'temp garbage\n'),
            'important.txt': makeFile('important.txt', '绝对不能删的重要数据！\n'),
            'old-cache': makeDir('old-cache', {
              'chunk1.bin': makeFile('chunk1.bin', '010101'),
              'chunk2.bin': makeFile('chunk2.bin', '101010'),
            }),
          }),
        goals: [
          {
            id: 'g1',
            label: '删除临时文件 debug.tmp',
            check: (s) => !getNode(s.fs, '/home/jy/debug.tmp'),
          },
          {
            id: 'g2',
            label: '递归删除目录 old-cache',
            check: (s) => !getNode(s.fs, '/home/jy/old-cache'),
          },
          {
            id: 'g3',
            label: '完好保留 important.txt',
            check: (s) => Boolean(getNode(s.fs, '/home/jy/important.txt')),
          },
        ],
      },
      {
        id: '2-5',
        chapterId: 2,
        index: 5,
        title: 'tar 打包解压与防“压缩包炸弹”',
        subtitle: 'tar -tf / -xzvf / -czvf',
        concept: '记死三个黄金字母：-c 打包（create）、-x 解压（extract）、-t 偷看清单（list）；-z 走 gzip、-v 显示过程、-f 紧跟文件名。老手解压前必先 tar -tf 看一眼，防止解压出一堆散落文件炸满当前目录！',
        briefing: '1）先用 tar -tf bundle.tar.gz 偷看里面装了什么；2）新建 unpacked 目录并把包解压进去（-C unpacked）；3）再把 unpacked 打包成一个新归档 backup.tar.gz。',
        hints: [
          '偷看清单：tar -tf bundle.tar.gz',
          '建目录并指定解压位置：mkdir unpacked && tar -xzvf bundle.tar.gz -C unpacked',
          '打包压缩：tar -czvf backup.tar.gz unpacked',
        ],
        solution: 'tar -tf bundle.tar.gz\nmkdir unpacked\ntar -xzvf bundle.tar.gz -C unpacked\ntar -czvf backup.tar.gz unpacked',
        visualizer: 'tree',
        setup: () =>
          createInitialShellState({
            'bundle.tar.gz': makeFile('bundle.tar.gz', '[tar.gz]', '-rw-r--r--', {
              'config.yaml': 'port: 8080\nenv: prod\n',
              'scripts/deploy.sh': '#!/usr/bin/env bash\necho "deploying..."\n',
            }),
          }),
        goals: [
          {
            id: 'g1',
            label: '先用 tar -tf bundle.tar.gz 偷看归档清单',
            check: (_s, cmds) => cmds.some((c) => /^tar\s+.*-.*t.*f\s+bundle\.tar\.gz/.test(c.trim())),
          },
          {
            id: 'g2',
            label: '创建 unpacked 并用 -C 解压出 unpacked/config.yaml',
            check: (s) => getNode(s.fs, '/home/jy/unpacked/config.yaml')?.type === 'file',
          },
          {
            id: 'g3',
            label: '用 tar -czvf 将 unpacked 打包成 backup.tar.gz',
            check: (s) => Boolean(getNode(s.fs, '/home/jy/backup.tar.gz')?.archiveEntries),
          },
        ],
      },
      {
        id: '2-6',
        chapterId: 2,
        index: 6,
        title: '终端快捷键肌肉靶场',
        subtitle: 'Ctrl+A / E / W / U / R / L',
        concept: '告别狂按方向键和退格！Bash 默认支持 Readline 快捷键，在 WSL、SSH、macOS 全通用：Ctrl+A 回行首、Ctrl+E 去行尾、Ctrl+W 删前一个词、Ctrl+U 清到行首、Ctrl+R 反向搜历史命令、Ctrl+L 清屏。',
        briefing: '直接在左侧终端里按下右侧靶场列出的 5 个核心快捷键（已为你预置历史命令，按 Ctrl+R 搜 "codex" 试试看！），全部点亮即通关！',
        hints: [
          '先确保光标点在左侧终端输入框里，随便打几个词，然后依次按 Ctrl+A、Ctrl+E、Ctrl+W、Ctrl+U。',
          '按 Ctrl+R 呼出反向历史搜索，输入 codex 就能瞬间翻出三天前跑过的长命令！按 Enter 执行或 Esc 退出搜索。',
        ],
        solution: '在终端输入框依次触发：Ctrl+A → Ctrl+E → Ctrl+W → Ctrl+U → Ctrl+R',
        visualizer: 'shortcuts',
        shortcutChallenge: {
          initialInput: 'echo hello wrongword',
          initialCursor: 20,
          seedHistory: [
            'ls -la ~/projects',
            'tar -czvf release.tar.gz dist/',
            'HTTPS_PROXY=http://127.0.0.1:7890 codex "fix unit tests"',
            'cat README.md',
          ],
          requiredShortcuts: [
            { key: 'Ctrl+A', desc: '光标瞬移到行首 (Ahead)' },
            { key: 'Ctrl+E', desc: '光标瞬移到行尾 (End)' },
            { key: 'Ctrl+W', desc: '往前删掉一个词 (Word)' },
            { key: 'Ctrl+U', desc: '清空光标到行首内容' },
            { key: 'Ctrl+R', desc: '反向搜索历史命令 (Reverse Search)' },
          ],
        },
        setup: () =>
          createInitialShellState(
            {
              'README.md': makeFile('README.md', '# Shortcut Dojo\n'),
            },
            {
              history: [
                'ls -la ~/projects',
                'tar -czvf release.tar.gz dist/',
                'HTTPS_PROXY=http://127.0.0.1:7890 codex "fix unit tests"',
                'cat README.md',
              ],
            },
          ),
        goals: [
          {
            id: 'g1',
            label: '触发 Ctrl+A（行首）与 Ctrl+E（行尾）',
            check: (s) =>
              s.triggeredShortcuts.includes('Ctrl+A') && s.triggeredShortcuts.includes('Ctrl+E'),
          },
          {
            id: 'g2',
            label: '触发 Ctrl+W（删前词）与 Ctrl+U（清至行首）',
            check: (s) =>
              s.triggeredShortcuts.includes('Ctrl+W') && s.triggeredShortcuts.includes('Ctrl+U'),
          },
          {
            id: 'g3',
            label: '触发 Ctrl+R（反向搜索历史命令）',
            check: (s) => s.triggeredShortcuts.includes('Ctrl+R'),
          },
        ],
      },
    ],
  },
  {
    id: 3,
    title: '第 3 章：终端编辑器——nano 速成 & vim 交互道场',
    shortTitle: 'Nano & Vim 道场',
    tagline: '30 秒上手 nano 救急，再彻底打通 Vim 模式心智与“动词+范围”魔法',
    stage: '第一阶段 · 起步与手感',
    visualizerLabel: '模式灯 & 语法拆解',
    status: 'playable',
    levelCount: 6,
    levels: [
      {
        id: '3-1',
        chapterId: 3,
        index: 1,
        title: '零门槛救急：nano 30 秒速成',
        subtitle: 'nano / ^O / ^X',
        concept: '连上陌生服务器急着改一行配置，nano 最友好：直接能打字，底部栏里的 "^" 代表 Ctrl 键。记住两个就够活命：Ctrl+O（Write Out 保存）和 Ctrl+X（Exit 退出）。',
        briefing: '运行 nano .env 打开配置文件，把 APP_ENV=dev 改成 APP_ENV=production，然后按 Ctrl+O 保存、Ctrl+X 退出！',
        hints: [
          '先在终端输入：nano .env',
          '在编辑器里把 dev 改成 production。',
          '按 Ctrl+O 保存（或点底部 ^O 保存按钮），再按 Ctrl+X 退出。',
        ],
        solution: 'nano .env → 改为 APP_ENV=production → Ctrl+O 保存 → Ctrl+X 退出',
        visualizer: 'editor-nano',
        editorConfig: {
          editor: 'nano',
          targetFile: '/home/jy/.env',
          focusKeys: [
            { keys: '^O (Ctrl+O)', meaning: 'Write Out 写入保存' },
            { keys: '^X (Ctrl+X)', meaning: 'Exit 退出编辑器' },
            { keys: '^W (Ctrl+W)', meaning: 'Where Is 查找关键词' },
          ],
        },
        setup: () =>
          createInitialShellState({
            '.env': makeFile('.env', 'APP_NAME=linux-dojo\nAPP_ENV=dev\nPORT=3000\n'),
          }),
        goals: [
          {
            id: 'g1',
            label: '用 nano .env 打开配置文件',
            check: (s) => s.editorEvents.openedWith === 'nano',
          },
          {
            id: 'g2',
            label: '将 APP_ENV 改为 production 并保存退出',
            check: (s) => {
              const content = getNode(s.fs, '/home/jy/.env')?.content ?? '';
              return content.includes('APP_ENV=production') && s.editorEvents.exitedCleanly;
            },
          },
        ],
      },
      {
        id: '3-2',
        chapterId: 3,
        index: 2,
        title: '破除 Vim 恐惧：模式心智 & 优雅退出',
        subtitle: 'NORMAL / INSERT / :wq',
        concept: '新手觉得 Vim 难用，99% 是因为忘了它默认在 NORMAL（命令态）——此时键盘不是用来打字的，而是遥控器！按 i 进入 INSERT 打字，按 Esc 回到 NORMAL，敲 :wq 保存并退出（:q! 强制不保存退出）。',
        briefing: '运行 vim hello.txt，按 i 进入插入模式把里面的 TODO 改成 DONE，按 Esc 回 NORMAL 模式，再输入 :wq 回车保存退出！',
        hints: [
          '终端输入：vim hello.txt',
          '按 i（左下角变 INSERT），把 TODO 改成 DONE。',
          '按 Esc 退回 NORMAL，输入 :wq 回车。',
        ],
        solution: 'vim hello.txt → i → 改 TODO 为 DONE → Esc → :wq',
        visualizer: 'editor-vim',
        editorConfig: {
          editor: 'vim',
          targetFile: '/home/jy/hello.txt',
          focusKeys: [
            { keys: 'i / a / o', meaning: '进入 INSERT 插入模式' },
            { keys: 'Esc', meaning: '随时退回 NORMAL 命令模式' },
            { keys: ':wq / :q!', meaning: '保存退出 / 强制放弃退出' },
          ],
        },
        setup: () =>
          createInitialShellState({
            'hello.txt': makeFile('hello.txt', 'Status: TODO\nWelcome to Vim Dojo!\n'),
          }),
        goals: [
          {
            id: 'g1',
            label: '用 vim hello.txt 进入编辑器并切换过 INSERT 模式',
            check: (s) =>
              s.editorEvents.openedWith === 'vim' &&
              (s.editorEvents.vimActions.includes('i') ||
                s.editorEvents.vimActions.includes('a') ||
                s.editorEvents.vimActions.includes('o')),
          },
          {
            id: 'g2',
            label: '将 TODO 改为 DONE 并用 :wq 保存退出',
            check: (s) => {
              const content = getNode(s.fs, '/home/jy/hello.txt')?.content ?? '';
              return (
                content.includes('Status: DONE') &&
                s.editorEvents.exitedCleanly &&
                s.editorEvents.savedFiles.includes('/home/jy/hello.txt')
              );
            },
          },
        ],
      },
      {
        id: '3-3',
        chapterId: 3,
        index: 3,
        title: 'Vim 高速移动：告别方向键',
        subtitle: 'h j k l / w b / gg G / /search',
        concept: '在 NORMAL 模式下：h← j↓ k↑ l→ 让你右手永不离开主键盘区；w/b 按词跳，0/$ 跳行首行尾，gg/G 瞬移文件首尾，/关键词 回车直接搜过去，按 n 跳下一个匹配！',
        briefing: '运行 vim routes.ts，试试用 G 跳到底部、用 /SECRET 搜索定位到密码行，把它后面的 0000 改成 9527，然后 :wq 保存退出！',
        hints: [
          '打开文件：vim routes.ts',
          '在 NORMAL 模式按 G 跳末行，按 gg 回首行。',
          '敲 /SECRET 回车直接搜到目标行，按 w 或 $ 移到 0000，按 i 改完 Esc :wq。',
        ],
        solution: 'vim routes.ts → G → /SECRET → 改 0000 为 9527 → Esc → :wq',
        visualizer: 'editor-vim',
        editorConfig: {
          editor: 'vim',
          targetFile: '/home/jy/routes.ts',
          focusKeys: [
            { keys: 'h j k l', meaning: '左 / 下 / 上 / 右 移动' },
            { keys: 'w / b / 0 / $', meaning: '下个词 / 上个词 / 行首 / 行尾' },
            { keys: 'gg / G', meaning: '瞬移文件第一行 / 最后一行' },
            { keys: '/词 + n', meaning: '向下搜索并跳下一个' },
          ],
        },
        setup: () =>
          createInitialShellState({
            'routes.ts': makeFile(
              'routes.ts',
              [
                '// line 1: API routes',
                'const health = "/health";',
                'const users = "/api/users";',
                'const posts = "/api/posts";',
                'const SECRET_CODE = 0000;',
                'const metrics = "/metrics";',
                '// EOF',
              ].join('\n') + '\n',
            ),
          }),
        goals: [
          {
            id: 'g1',
            label: '在 Vim 里体验 G（跳末行）或 /搜索 定位',
            check: (s) =>
              s.editorEvents.vimActions.includes('search') ||
              s.editorEvents.vimActions.includes('G'),
          },
          {
            id: 'g2',
            label: '将 SECRET_CODE 改为 9527 并 :wq 保存退出',
            check: (s) =>
              (getNode(s.fs, '/home/jy/routes.ts')?.content ?? '').includes('SECRET_CODE = 9527') &&
              s.editorEvents.exitedCleanly,
          },
        ],
      },
      {
        id: '3-4',
        chapterId: 3,
        index: 4,
        title: 'Vim 编辑核心：删行、复制、粘贴与撤销',
        subtitle: 'dd / yy / p / u',
        concept: 'NORMAL 模式下的编辑像切菜一样干脆：dd 删整行（其实也是剪切）、yy 复制整行、p 粘贴到下一行、u 无限撤销、Ctrl+r 重做。完全不用鼠标拖选！',
        briefing: '运行 vim tasks.txt：1）用 dd 删掉那行含 BUG 的废行；2）用 yy 复制 "deploy_prod" 那一行并用 p 粘贴出第二行；3）:wq 保存退出！',
        hints: [
          '打开：vim tasks.txt',
          '按 j 移到 BUG 行，连按两下 d（dd）整行蒸发！误删随时按 u 撤销。',
          '移到 deploy_prod 行，连按 yy 复制，再按 p 贴到下一行，最后 :wq。',
        ],
        solution: 'vim tasks.txt → 移到 BUG 行 dd → 移到 deploy_prod 行 yy → p → :wq',
        visualizer: 'editor-vim',
        editorConfig: {
          editor: 'vim',
          targetFile: '/home/jy/tasks.txt',
          focusKeys: [
            { keys: 'dd', meaning: '剪切/删除当前整行' },
            { keys: 'yy + p', meaning: '复制整行 + 粘贴到下一行' },
            { keys: 'u / Ctrl+r', meaning: '撤销 / 重做' },
          ],
        },
        setup: () =>
          createInitialShellState({
            'tasks.txt': makeFile(
              'tasks.txt',
              'build_app\nBUG_REMOVE_ME\ndeploy_prod\n',
            ),
          }),
        goals: [
          {
            id: 'g1',
            label: '用 dd 删除 BUG_REMOVE_ME 整行',
            check: (s) =>
              s.editorEvents.vimActions.includes('dd') &&
              !(getNode(s.fs, '/home/jy/tasks.txt')?.content ?? '').includes('BUG_REMOVE_ME'),
          },
          {
            id: 'g2',
            label: '用 yy + p 复制粘贴出两行 deploy_prod 并保存退出',
            check: (s) => {
              const lines = (getNode(s.fs, '/home/jy/tasks.txt')?.content ?? '')
                .split('\n')
                .filter((l) => l.trim() === 'deploy_prod');
              return (
                s.editorEvents.vimActions.includes('yy') &&
                s.editorEvents.vimActions.includes('p') &&
                lines.length >= 2 &&
                s.editorEvents.exitedCleanly
              );
            },
          },
        ],
      },
      {
        id: '3-5',
        chapterId: 3,
        index: 5,
        title: 'Vim 的真正魔法：“动词 + 范围”文本对象',
        subtitle: 'ci" / di( / 3dd',
        concept: '这是 Vim 最让人上瘾的设计：按键是一套“动词 + 范围”语法！比如 c(改) + i(内部) + "(引号) = ci"，不管光标在引号里哪个字，瞬间清空引号内部并进入输入模式！3dd 就是连删 3 行。',
        briefing: '运行 vim config.js：1）光标放第一行引号里，敲 ci" 把 "http://old-api" 改成 "https://api.dojo.dev"；2）光标移到第 2 行，敲 3dd 一口气删掉 3 行废弃注释；3）:wq 退出！',
        hints: [
          '打开：vim config.js，按 w 移到引号内，连续敲 c i "（看右侧面板的语法拆解！）。',
          '输入 https://api.dojo.dev 后按 Esc。',
          '按 j 移到第一条废弃注释行，连续敲 3 d d 瞬间删掉 3 行，再 :wq。',
        ],
        solution: 'vim config.js → ci" → 输入 https://api.dojo.dev → Esc → j → 3dd → :wq',
        visualizer: 'editor-vim',
        editorConfig: {
          editor: 'vim',
          targetFile: '/home/jy/config.js',
          focusKeys: [
            { keys: 'ci"', meaning: 'change inner " — 一键修改引号内全部文本' },
            { keys: 'di(', meaning: 'delete inner ( — 清空小括号内文本' },
            { keys: '3dd', meaning: '数字 + 动词 — 一次性删除 3 行' },
          ],
        },
        setup: () =>
          createInitialShellState({
            'config.js': makeFile(
              'config.js',
              [
                'export const API_URL = "http://old-api";',
                '// deprecated line 1',
                '// deprecated line 2',
                '// deprecated line 3',
                'export const TIMEOUT = 5000;',
              ].join('\n') + '\n',
            ),
          }),
        goals: [
          {
            id: 'g1',
            label: '使用 ci" 将 API_URL 改为 "https://api.dojo.dev"',
            check: (s) =>
              s.editorEvents.vimActions.includes('ci"') &&
              (getNode(s.fs, '/home/jy/config.js')?.content ?? '').includes(
                '"https://api.dojo.dev"',
              ),
          },
          {
            id: 'g2',
            label: '使用 3dd 一口气删除 3 行 deprecated 注释并 :wq 保存退出',
            check: (s) => {
              const content = getNode(s.fs, '/home/jy/config.js')?.content ?? '';
              return (
                s.editorEvents.vimActions.includes('count-dd') &&
                !content.includes('deprecated') &&
                s.editorEvents.exitedCleanly
              );
            },
          },
        ],
      },
      {
        id: '3-6',
        chapterId: 3,
        index: 6,
        title: '实战综合关：抢修线上 Nginx 配置',
        subtitle: '/search + ci" + :%s/old/new/g + :wq',
        concept: '批量替换神器：:%s/旧词/新词/g（% 表示全文件，s 表示 substitute 替换，g 表示每行全部替换）。结合搜索、dd 和文本对象，10 秒修完一份服务器配置！',
        briefing: '运行 vim nginx.conf：1）用 :%s/8080/3000/g 把全文件所有 8080 批量换成 3000；2）删掉含 BROKEN_RULE 的错误行；3）:wq 保存退出！',
        hints: [
          '打开：vim nginx.conf',
          '在 NORMAL 模式下直接输入 :%s/8080/3000/g 回车，全文件端口瞬间替换！',
          '敲 /BROKEN 回车定位到报错行，敲 dd 删掉，再 :wq 通关第 3 章！',
        ],
        solution: 'vim nginx.conf → :%s/8080/3000/g → /BROKEN → dd → :wq',
        visualizer: 'editor-vim',
        editorConfig: {
          editor: 'vim',
          targetFile: '/home/jy/nginx.conf',
          focusKeys: [
            { keys: ':%s/old/new/g', meaning: '全文件批量替换 old → new' },
            { keys: '/BROKEN', meaning: '快速定位故障行' },
            { keys: 'dd + :wq', meaning: '删除故障行并保存退出' },
          ],
        },
        setup: () =>
          createInitialShellState({
            'nginx.conf': makeFile(
              'nginx.conf',
              [
                'server {',
                '  listen 80;',
                '  proxy_pass http://127.0.0.1:8080;',
                '  # BROKEN_RULE: invalid directive',
                '  error_page 502 http://127.0.0.1:8080/fallback;',
                '}',
              ].join('\n') + '\n',
            ),
          }),
        goals: [
          {
            id: 'g1',
            label: '使用 :%s/8080/3000/g 批量替换全部端口',
            check: (s) => {
              const c = getNode(s.fs, '/home/jy/nginx.conf')?.content ?? '';
              return (
                s.editorEvents.vimActions.includes('%s') &&
                !c.includes('8080') &&
                (c.match(/3000/g)?.length ?? 0) >= 2
              );
            },
          },
          {
            id: 'g2',
            label: '删除 BROKEN_RULE 行并 :wq 保存退出',
            check: (s) => {
              const c = getNode(s.fs, '/home/jy/nginx.conf')?.content ?? '';
              return !c.includes('BROKEN_RULE') && s.editorEvents.exitedCleanly;
            },
          },
        ],
      },
    ],
  },
  // Chapters 4 - 10 Roadmap Preview
  {
    id: 4,
    title: '第 4 章：Bash 怎么读懂命令——引号、通配符与 $()',
    shortTitle: '引号与命令替换',
    tagline: '看穿 Bash 展开规则，终结空格报错与 date | mkdir 误区',
    stage: '第二阶段 · 底层心智模型',
    visualizerLabel: 'Bash argv[] 展开透视镜',
    status: 'coming-soon',
    levelCount: 5,
    previewTopics: ['通配符 * 与 ?', '空格炸裂与双引号保护', "'单引号' vs \"双引号\"", 'stdin vs argv', '命令替换 $(...)'],
    levels: [],
  },
  {
    id: 5,
    title: '第 5 章：数据流、管道与命令组合',
    shortTitle: '数据流与管道',
    tagline: '掌握 0/1/2 三根管子、2>&1 合流、tee、&& 与 xargs',
    stage: '第二阶段 · 底层心智模型',
    visualizerLabel: '0/1/2 三管水流图',
    status: 'coming-soon',
    levelCount: 6,
    previewTopics: ['> 与 >> 重定向', '2> stderr 与 /dev/null', '2>&1 顺序陷阱与 &>', 'tee 边看边存', '$? 与 && / || / ;', 'xargs 水流转参数'],
    levels: [],
  },
  {
    id: 6,
    title: '第 6 章：搜索、过滤与看日志',
    shortTitle: '搜索与日志',
    tagline: '用 find / rg / tail -f / less / jq 3 秒定位问题',
    stage: '第三阶段 · 高频开发实战',
    visualizerLabel: '项目匹配树 + 滚动日志',
    status: 'coming-soon',
    levelCount: 5,
    previewTopics: ['find 按名/类型/大小查找', 'grep 与现代神器 rg', 'sort | uniq -c 统计', 'less 与 tail -f 实时盯日志', 'jq 命令行抽 JSON'],
    levels: [],
  },
  {
    id: 7,
    title: '第 7 章：权限、$PATH、环境变量与 .bashrc',
    shortTitle: '权限与环境变量',
    tagline: '打通 chmod、./run.sh、$PATH、export 与 source 父子进程原理',
    stage: '第三阶段 · 高频开发实战',
    visualizerLabel: '父子 Shell 作用域 + $PATH 雷达',
    status: 'coming-soon',
    levelCount: 6,
    previewTopics: ['chmod +x / 755 / 644 / 600', 'Shebang 与 ./run.sh', '$PATH 查找顺序与 type -a', '局部变量 vs export vs 单次注入', 'source 原理', '安全定制 ~/.bashrc 与 alias'],
    levels: [],
  },
  {
    id: 8,
    title: '第 8 章：进程、作业与故障排错',
    shortTitle: '进程与端口排错',
    tagline: 'Ctrl+Z/fg、kill、ss/lsof 查端口、du 查磁盘，30 秒救火',
    stage: '第三阶段 · 高频开发实战',
    visualizerLabel: '实时进程表 + 端口红绿灯',
    status: 'coming-soon',
    levelCount: 5,
    previewTopics: ['Ctrl+C vs Ctrl+Z 与 jobs/fg/bg', 'ps / pgrep / kill / kill -9', 'ss -tlnp 与 lsof -i 查端口', 'df -h 与 du -sh 查磁盘', '综合线上救火演练'],
    levels: [],
  },
  {
    id: 9,
    title: '第 9 章：网络调试、远程连接与 Git 命令行协作',
    shortTitle: 'curl / ssh / git',
    tagline: 'curl 调接口、ssh 密钥与 config 免密登录、git 管道高效协作',
    stage: '第四阶段 · 联机与现代工作流',
    visualizerLabel: 'HTTP / SSH / Git 三区图',
    status: 'coming-soon',
    levelCount: 6,
    previewTopics: ['curl -I / -L / -v 排错', 'curl + jq 调 JSON API', 'ssh-keygen 与 600 权限', '~/.ssh/config 与 scp/rsync', 'git status/log/diff/stash', 'git + Bash 管道联动'],
    levels: [],
  },
  {
    id: 10,
    title: '第 10 章：现代终端毕业礼——WSL、脚本、AI CLI & tmux',
    shortTitle: 'WSL / AI CLI / tmux',
    tagline: '打通 Win↔WSL 联动、安全短脚本、agy/codex 上下文管道与 tmux 多窗格',
    stage: '第四阶段 · 联机与现代工作流',
    visualizerLabel: 'tmux 窗格模拟器 + WSL 桥接',
    status: 'coming-soon',
    levelCount: 5,
    previewTopics: ['explorer.exe / clip.exe / wslpath', '15 行安全短脚本套路', '给 agy/codex 喂精准上下文', 'tmux Session/Window/Pane', '多窗格现代工作台毕业挑战'],
    levels: [],
  },
];

export function getAllPlayableLevels() {
  return CHAPTERS.flatMap((c) => c.levels);
}
