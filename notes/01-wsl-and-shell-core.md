# 第 1 课：WSL 边界、Shell 核心心智模型与终端手感

> 对应 Round 1 摸底暴露的 5 个最高 ROI 盲区。理解了这 5 块，你用 Bash 和 `agy`/`codex` 会立刻顺手一个档次。

---

## 1. WSL 边界：为什么项目必须放 `~/`，以及 Win↔WSL 联动

### 1.1 `~/` vs `/mnt/c/` 的本质区别
WSL2 本质上是一个跑在 Hyper-V 轻量虚拟机里的完整 Linux 内核：
- **`~/`（即 `/home/jy/...`）**：存在 WSL2 内部的 **ext4 虚拟磁盘（`ext4.vhdx`）** 上，直接走原生 Linux 文件系统调用，**极快**。
- **`/mnt/c/...`**：是 Windows 的 NTFS 磁盘，WSL 通过 **9P 网络协议** 跨虚拟机边界去读写它。

如果把代码放在 `/mnt/c/...` 下并在 WSL 里跑 `git` / `npm` / `pip` / `agy` / `codex`，会踩 3 个坑：
1. **小文件 I/O 奇慢（慢 5~20 倍）**：`git status`、`node_modules`、AI CLI 扫描整个仓库时，每个文件都要跨 VM 协议走一趟。
2. **文件权限错乱**：NTFS 和 Linux POSIX 权限模型不同，常出现所有文件全变 `777`、`git diff` 满屏 filemode 变动、SSH 私钥因权限太宽报错。
3. **文件监听（`inotify`）失效**：跨 9P 协议不会触发 Linux 的 `inotify` 事件，导致开发服务器热重载（HMR）或文件 watcher 经常不生效。

> **铁律**：在 WSL 里干活的项目，**一律放在 `~/` 下**；`/mnt/c/` 只用来偶尔拷出/拷入单个文件。

### 1.2 WSL ↔ Windows 高频联动命令（直接能用）
WSL 可以直接调用 Windows 的 `.exe` 程序，这是它最爽的特性之一：

```bash
# 1. 用 Windows 资源管理器打开当前 Linux 目录（超常用）
explorer.exe .

# 2. 把 Linux 命令输出直接写进 Windows 剪贴板（配合 agy/codex 极好用）
cat README.md | clip.exe
pwd | clip.exe

# 3. 把 Windows 剪贴板内容读进 Linux（比如粘贴一段报错给命令行处理）
powershell.exe -NoProfile -Command Get-Clipboard

# 4. 路径格式互转（Windows 路径 <-> WSL 路径）
wslpath -w .                      # 当前目录转成 \\wsl.localhost\Ubuntu\...
wslpath -u 'C:\Users\jy\Desktop'  # 转成 /mnt/c/Users/jy/Desktop

# 5. 用 Windows 端的 VS Code 直接打开当前 Linux 项目
code .
```

---

## 2. 引号规则 & 管道 `|` vs 命令替换 `$()`

### 2.1 单引号 `'...'` vs 双引号 `"..."`
Bash 在真正执行命令之前，会先对命令行做一轮**展开（Expansion）**（替换 `$变量`、`$(命令)`、`*` 通配符等）。引号决定“让不让 Bash 动里面的内容”：

| 写法 | 名字 | 行为 | 示例（假设 `USER=jy`） |
|---|---|---|---|
| `'Hello $USER'` | 单引号（强引用） | **原样照抄**，任何符号都不解析 | 输出 `Hello $USER` |
| `"Hello $USER"` | 双引号（弱引用） | **会展开 `$变量` 和 `$(命令)`**，但保护空格不拆词 | 输出 `Hello jy` |
| `Hello $USER` | 不加引号 | 会展开变量和 `*`，还会按空格拆成多个参数（**文件名含空格必踩坑**） | 拆成 `Hello` 和 `jy` 两个参数 |

> **口诀**：**字面量用单引号，含变量用双引号，路径/变量尽量套双引号防空格炸裂。**

### 2.2 为什么 `date | mkdir` 行不通？（核心心智模型！）
Linux 命令接收输入有**两条完全不同的通道**：
1. **标准输入（stdin）**：像水管流进来的**文本流**。用管道 **`|`** 连接。
   - 适合会“读文本流”的命令：`grep`、`wc`、`sort`、`head`、`tail`、`tee`、`clip.exe`、`codex`/`agy` 读管道。
2. **命令行参数（argv）**：紧跟在命令后面的**参数词**。
   - `mkdir`、`cd`、`rm`、`cp`、`echo` **只认命令行参数，根本不读 stdin**！所以 `date | mkdir` 会报 `mkdir: missing operand`。

要把“命令 A 的输出”变成“命令 B 的**参数**”，必须用 **命令替换 `$(...)`**：

```bash
# 先执行 date +%F 得到 2026-12-05，再把结果塞进 mkdir 的参数位置
mkdir "note-$(date +%F)"

# 常见实用写法：
echo "当前目录共有 $(ls | wc -l) 项"
git commit -m "backup $(date '+%F %H:%M')"
```

> **对比记忆**：
> - `A | B`：把 A 的输出当**水流**灌进 B 的肚子（stdin）。
> - `B "$(A)"`：把 A 的输出当**文字**贴到 B 的参数栏（argv）。
> - （预告：如果水流里有很多行，想逐行变成参数喂给 `rm`/`mkdir`，第 2 课学 `xargs`！）

---

## 3. 数据流重定向（`0 / 1 / 2`）与串行控制（`&&` / `||` / `;`）

### 3.1 每个 Linux 进程默认自带 3 根管子
- **`0` = stdin**（标准输入，默认来自键盘）
- **`1` = stdout**（标准输出，正常结果，默认打到屏幕）
- **`2` = stderr**（标准错误，报错/警告信息，默认也打到屏幕——但和 1 是**独立的两根管子**！）

所以你之前写的 `cmd >> run.log` 其实等价于 `cmd 1>> run.log`：**只存了正常输出，报错依然全打在屏幕上，不会进日志文件！**

### 3.2 高频重定向写法速查

```bash
# 1. 只重定向正常输出（stdout）
cmd > run.log        # 覆盖写入
cmd >> run.log       # 追加写入

# 2. 只重定向报错（stderr）
cmd 2> err.log       # 只把报错存下来
cmd 2>/dev/null      # 丢弃报错（/dev/null 是 Linux 黑洞）

# 3. 正常输出 + 报错 一起写入（最常用！）
cmd > run.log 2>&1   # 通用 POSIX 写法（覆盖）
cmd >> run.log 2>&1  # 通用 POSIX 写法（追加）
cmd &> run.log       # Bash 4+ 简写（覆盖）
cmd &>> run.log      # Bash 4+ 简写（追加）

# 4. 既在屏幕实时看，又同时写入日志（跑长任务/AI CLI 神器）
cmd 2>&1 | tee run.log       # 覆盖写日志 + 屏幕照常显示
cmd 2>&1 | tee -a run.log    # 追加写日志 + 屏幕照常显示
```

> **经典陷阱**：`cmd > run.log 2>&1` 顺序**不能反**！
> Bash 从左往右解析：先把 `1` 指向 `run.log`，再把 `2` 指向**当前 `1` 的去处**（即 `run.log`）。如果反写成 `2>&1 > run.log`，`2` 会先指向屏幕，`1` 再改指向文件，报错就漏掉了。

### 3.3 命令串行与退出码（`$?`）
每条命令跑完都会返回一个数字**退出码**：**`0` 代表成功，非 `0` 代表失败**（可用 `echo $?` 查看上一条命令的退出码）。

| 写法 | 含义 | 典型场景 |
|---|---|---|
| `cmd1 ; cmd2` | **无脑顺序执行**，不管 `cmd1` 成不成功都跑 `cmd2` | 两条互不依赖的命令 |
| `cmd1 && cmd2` | **成功才继续**（短路与） | `mkdir build && cd build`（建目录失败绝不乱 `cd`） |
| `cmd1 \|\| cmd2` | **失败才兜底**（短路或） | `ping -c1 example.com \|\| echo "网络不通"` |

---

## 4. 进程控制（`Ctrl+C` vs `Ctrl+Z`）与 `source` 原理

### 4.1 `Ctrl+C` vs `Ctrl+Z`（别再让挂起进程变僵尸）
- **`Ctrl+C`** → 发送 `SIGINT` 信号：**终止**当前前台程序。
- **`Ctrl+Z`** → 发送 `SIGTSTP` 信号：**暂停/冻结**当前前台程序，退回 Bash 提示符（程序还活在内存里！）。

挂起之后用这 3 个命令接管：
```bash
jobs       # 查看当前终端里被暂停/后台运行的任务，带编号 [1] [2]
fg         # 把最近的暂停任务拉回前台继续（fg %1 指定编号）
bg         # 让暂停的任务转入后台继续跑
kill %1    # 杀掉编号为 1 的任务
```

> **对 `agy` / `codex` 用户极实用的技巧**：你在交互式 CLI 或 `vim` 里干活到一半，想临时敲一条 bash 命令查东西，不用退出程序——直接按 **`Ctrl+Z`** 切回 Bash，查完输入 **`fg`** 瞬间无缝回到刚才的界面！（注：部分 TUI 程序会拦截 `Ctrl+Z`，但标准 CLI / 编辑器都吃这招。）

### 4.2 为什么改完 `~/.bashrc` 要用 `source` 而不是 `bash`？
核心概念：**当前 Shell vs 子 Shell（Subshell）**。

```text
你当前的 Bash 终端（父进程 PID 100）
  ├── 直接执行: bash ~/.bashrc  ──▶ 生出一个子进程（PID 101）
  │                                  在子进程里改了 PATH / alias
  │                                  子进程结束销毁 ──▶ 父进程啥也没变！
  │
  └── 执行: source ~/.bashrc   ──▶ 不生子进程！
      （等价简写: . ~/.bashrc）      直接在当前进程（PID 100）里逐行执行
                                     PATH / alias / cd 全部留在当前终端！
```

这就是为什么：
- 改环境变量、激活 Python venv（`source .venv/bin/activate`）、重载配置（`source ~/.bashrc`）**必须用 `source`**。
- 写个脚本里只有一行 `cd /tmp`，直接 `./go.sh` 跑完你会发现当前目录根本没变（因为改的是子 Shell 的目录），只有 `source ./go.sh` 才会真切换。

---

## 5. 终端手感：告别方向键，先练熟这 10 个快捷键

Bash 默认使用 **Readline（Emacs 风格）** 快捷键，在几乎所有 Linux 终端、WSL、SSH 远程机器、甚至很多 CLI 输入框里全通用！

### 第一梯队（今天立刻开始用，收益最大）
| 快捷键 | 作用 | 替代什么慢动作 |
|---|---|---|
| **`Ctrl + R`** | **反向搜索历史命令**（输入关键词，再按 `Ctrl+R` 翻上一条，按 `Enter` 直接执行，按 `→` 选中后继续编辑，`Ctrl+G` 取消） | 狂按 `↑` 或 `history \| grep` |
| **`Ctrl + A`** | 光标瞬移到**行首**（Ahead） | 狂按 `←` |
| **`Ctrl + E`** | 光标瞬移到**行尾**（End） | 狂按 `→` |
| **`Ctrl + W`** | 往前删掉**一个词**（Word） | 狂按 Backspace |
| **`Ctrl + U`** | 删掉光标到**行首**的全部内容 | 狂按 Backspace 清空重打 |

### 第二梯队（熟悉上面 5 个后再加）
| 快捷键 | 作用 |
|---|---|
| **`Ctrl + K`** | 删掉光标到**行尾**的全部内容（Kill） |
| **`Ctrl + L`** | 清屏（比敲 `clear` 快） |
| **`Alt + B` / `Alt + F`** | 按词往左 / 往右跳（比 `Ctrl+←/→` 手指不用离开主键盘区） |
| **`Alt + .`**（或 **`!$`）** | 瞬间插入**上一条命令的最后一个参数**（例：`mkdir foo` 后紧接着 `cd ` 按 `Alt+.` 变成 `cd foo`！） |
| **`!!`** | 代表**上一条完整命令**（最常用：`sudo !!` 忘了加 sudo 时补救） |

---

## 6. 5 分钟实操小练习（在你的 WSL 终端直接敲一遍）

```bash
# 练习 1：亲眼对比单引号、双引号、命令替换
echo 'Hello $USER $(date +%F)'
echo "Hello $USER $(date +%F)"

# 练习 2：测试 2>&1 与 && 的效果（故意查一个存在的目录和一个不存在的目录）
ls /home /not_exist > /tmp/only_out.log
ls /home /not_exist > /tmp/all.log 2>&1
cat /tmp/only_out.log
cat /tmp/all.log

# 练习 3：体验 Ctrl+Z -> jobs -> fg
sleep 60
# （此时按 Ctrl+Z，然后依次敲下面两条）
jobs
fg
# （回到 sleep 后再按 Ctrl+C 终止它）

# 练习 4：体验快捷键肌肉记忆
# 敲一句长命令先别回车：echo one two three four five
# 依次试按：Ctrl+A（回行首）、Ctrl+E（回行尾）、Ctrl+W（删掉 five）、Ctrl+U（全清）
# 然后按 Ctrl+R，输入 only_out 搜出刚才那条命令，按 → 选中编辑或 Ctrl+G 退出
```
