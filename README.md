# Linux Dojo 🥋

> **面向现代开发者的交互式 Linux / Bash 实战道场（WSL2 + Ubuntu + AI CLI 视角）**
> 零门槛从头学 · 可视化底层心智模型 · 浏览器沙盒闯关 · 桌面 & 手机触屏均可畅玩
>
> 🌐 **在线体验**：[https://9penny.github.io/linux-dojo/](https://9penny.github.io/linux-dojo/)

## 为什么做 Linux Dojo？

市面上不缺 Linux 命令速查表，但初学者和日常用 WSL / 终端的开发者依然容易卡在三个地方：
1. **只背命令，不懂心智模型**：不知道为什么 `'...'` 和 `"..."` 不同、为什么 `date | mkdir` 会报错、为什么改了 `.bashrc` 要 `source`、为什么普通变量子进程看不到而 `export` 看得到。
2. **老派教程脱离现代工作流**：还在教过时的参数，却很少系统覆盖现代开发高频刚需——`rg`、`jq`、`ss`/`lsof`、`curl`、`ssh`、`tar`、`git` 命令行联动、WSL↔Windows 互操作、给 AI CLI（如 `agy`/`codex`）喂上下文，以及 `tmux`。
3. **看了就忘，缺少肌肉记忆**：没有即时的交互沙盒、没有快捷键靶场（`Ctrl+R/A/E/W/U`），读完文档两天就忘。

**Linux Dojo** 的核心设计原则：**左终端敲命令，右面板实时可视化底层状态**（目录树、Bash 参数展开 `argv[]`、`0/1/2` 三管数据流、父子 Shell 环境变量作用域、进程与端口灯、Git 三区流转、tmux 窗格），边玩边学、过关即掌握。

---

## 10 章完整课程路线（共 55 关）

详细关卡与可视化设计见 [OUTLINE.md](./OUTLINE.md)：

| 章节 | 主题 | 核心内容 | 专属可视化面板 |
|---|---|---|---|
| **第 1 章** | 终端初体验与文件系统漫游 | `pwd`、`ls -la`、`cd` / `cd -`、相对与绝对路径、`Tab` 补全、WSL `~/` vs `/mnt/c/` | 实时目录树与位置高亮 |
| **第 2 章** | 文件操作、`tar` 压缩与快捷键靶场 | `mkdir -p`、`touch`、`cp -r`、`mv`、`rm`、`cat/head/tail/wc`、`tar` 打包解压、`Ctrl+A/E/W/U/R` | 文件树动态变化 + 快捷键靶场 |
| **第 3 章** | 终端编辑器：`nano` 速成 & `vim` 道场 | `nano` 保存/退出/搜索；`vim` 模式心智、`wq`/`q!`、词/行跳转、`dd`/`yy`/`p`/`u`、`ci"` 文本对象、`%s` 替换 | 嵌入式 Vim/Nano 沙盒 + 模式灯 + 动词/范围语法拆解 |
| **第 4 章** | Bash 怎么读懂命令：引号、通配符与 `$()` | `*`/`?`、单引号 vs 双引号 vs 无引号、变量 `$USER`、命令替换 `$(...)` | Bash 展开透视镜（`argv[]` 拆解） |
| **第 5 章** | 数据流、管道与命令组合 | `0/1/2` 流、`>`/`>>`/`2>&1`/`&>`/`/dev/null`、`|`、`tee`、`$?`、`&&`/`||`/`;`、`xargs` | `0/1/2` 三管分流与管道流水线 |
| **第 6 章** | 搜索、过滤与看日志 | `find`、`grep` & `rg`、`sort`/`uniq`、`tail -f`、`less`、`jq` | 项目匹配高亮树 + 实时滚动日志 |
| **第 7 章** | 权限、`$PATH`、环境变量与 `.bashrc` | `chmod`（`+x`/`755`/`644`/`600`）、Shebang、`./` 与 `$PATH`、`type -a`、`export`、`source`、`alias` | 父子 Shell 作用域图 + `$PATH` 查找雷达 |
| **第 8 章** | 进程、作业与故障排错 | `Ctrl+C`/`Ctrl+Z`、`jobs`/`fg`/`bg`、`ps`/`pgrep`、`kill`/`kill -9`、`ss`/`lsof`、`df`/`du` | 实时进程表 + 端口占用红绿灯 |
| **第 9 章** | 网络调试、远程连接与 Git 命令行协作 | `curl` + `jq`、`ssh` / `ssh-keygen` / `~/.ssh/config` / `scp`/`rsync`、`git` 终端实战与管道联动 | HTTP 透视 + SSH 握手图 + Git 三区流转 |
| **第 10 章** | 现代终端毕业礼：WSL、微型脚本、AI CLI & `tmux` | `explorer.exe`/`clip.exe`/`wslpath`、15 行安全短脚本、AI CLI 上下文管道、`tmux` 分屏实战 | 交互式 `tmux` 窗格模拟器 + WSL 桥接图 |

---

## 仓库结构

```text
linux-dojo/
├── README.md        # 项目介绍与 10 章总览
├── OUTLINE.md       # 10 章 55 关详细课程、可视化与交互设计蓝图
└── notes/           # 配套精讲笔记与实操练习（持续扩充）
    ├── 01-wsl-and-shell-core.md
    └── 02-permissions-path-and-env.md
```

---

## 本地运行

```bash
pnpm install
pnpm dev      # 打开 http://localhost:5173
pnpm test     # 运行虚拟 Bash / Vim 引擎单测
pnpm build    # 构建纯静态产物（dist/）
```

---

## 开发路线图

- [x] 完成学习者摸底与 10 章交互式课程蓝图（[OUTLINE.md](./OUTLINE.md)）
- [x] 落盘前两课精讲笔记（[notes/](./notes/)）
- [x] 确立「墨 · 纸 · 朱印」暗/亮双主题视觉规范（[DESIGN.md](./DESIGN.md)）
- [x] 搭建纯静态交互式 Web 应用骨架（轻量虚拟 Bash 引擎 + 关卡校验引擎 + 可视化面板框架 + 按键音效开关）
- [x] 实现第 1–3 章完整可玩 MVP（17 关：实时目录树 + `tar` + 快捷键肌肉靶场 + 交互式 Nano/Vim 道场）
- [ ] 逐章完善第 4–10 章关卡、可视化动画与配套本地 WSL `sandbox/` 真命令练习
- [ ] 部署公开静态站 & 产出《一页纸随身速查卡》
