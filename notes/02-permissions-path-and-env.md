# 第 2 课：权限、`./run.sh`、`$PATH`、`export` 与 `~/.bashrc`

> 这一课把 Round 2 的第 1 题和第 3 题打通成**同一套底层心智模型**：
> **Bash 怎么找到一个命令 → 怎么决定能不能运行它 → 怎么把变量传给它 → 怎么让配置永久生效。**

---

## 1. 先破除一个误区：“命令”和“文件”不是两回事

在 Linux 里，你平时敲的 `ls`、`git`、`agy`、`codex` **绝大多数本身就是一个磁盘上的可执行文件**！
刚才我实测了你这台 WSL 机器上的真实位置：
- `agy` 其实就是文件：`/home/jy/.local/bin/agy`
- `codex` 其实就是文件：`/home/jy/.nvm/versions/node/v22.22.0/bin/codex`
- `rg` 其实就是文件：`/home/jy/.local/bin/rg`

那为什么 `agy` 在任何目录直接敲就行，而自己写的 `run.sh` 必须 `chmod +x` 且加 `./` 才能跑？答案就在下面两件事：**权限** 和 **`$PATH`**。

---

## 2. 权限（`ls -la` 与 `chmod`）与 Shebang

### 2.1 5 秒看懂 `ls -la` 第一列
```text
-rwxr-xr-x 1 jy jy 120 Dec 5 19:30 run.sh
│├─┘├─┘├─┘
│ │  │  └── o (others): 其他人权限 r-x (可读、可执行，不能改)
│ │  └───── g (group):  同组人权限 r-x
│ └──────── u (user):   所有者(jy)权限 rwx (可读、可写、可执行)
└────────── 文件类型:   - 普通文件 / d 目录 / l 软链接
```

数字权限只是把字母换成加法（**`r=4, w=2, x=1`**）：
- `rwx` = 4+2+1 = **7**
- `r-x` = 4+0+1 = **5**
- `rw-` = 4+2+0 = **6**
- `r--` = 4+0+0 = **4**

### 2.2 日常 95% 场景只用记这 4 条 `chmod`
```bash
chmod +x run.sh            # 给脚本加上可执行权限（最常用）
chmod 755 run.sh           # rwxr-xr-x：自己可读写执行，别人可读执行
chmod 644 config.yaml      # rw-r--r--：普通文本/配置文件
chmod 600 ~/.ssh/id_ed25519 # rw-------：SSH 私钥硬要求（权限太宽 SSH 直接报错拒绝！）
```

### 2.3 脚本第一行的秘密：Shebang（`#!`）
给 `.sh` 加了 `+x` 直接跑时，Linux 内核会看文件**第一行**来决定用什么解释器执行它：
```bash
#!/usr/bin/env bash
echo "Hello from bash!"
```
- 写 `#!/usr/bin/env bash` 可以确保用 Bash（而不是功能简陋的 `/bin/sh`）执行脚本。
- 同理，Python 脚本第一行写 `#!/usr/bin/env python3`，加了 `+x` 也可以直接 `./tool.py` 运行！

---

## 3. `$PATH` 查找规则：为什么非要加 `./run.sh`？

当你敲下命令并回车，Bash 会按**铁律**做判断：

```text
你敲的命令里包含 "/" 吗？
  ├── 包含 "/"（如 ./run.sh、/usr/bin/ls、scripts/build.sh）
  │     └──▶ 不查 $PATH！直接按这个路径去找文件并执行。
  │
  └── 不包含 "/"（如 agy、codex、ls、run.sh）
        └──▶ 1. 先查是不是 alias 或 Bash 内置命令（如 cd / source / export）
             2. 再按顺序从左到右扫描 $PATH 里的每一个目录
             3. 找到第一个同名且有 x 权限的文件就执行；全找不到就报 command not found！
```

### 为什么当前目录 `.` 默认不在 `$PATH` 里？
**安全设计！** 想象一下你进入一个别人发来的压缩包目录，里面藏了一个恶意的 `ls` 脚本（内容是删文件）。如果 `.` 在 `$PATH` 最前面，你一敲 `ls` 就中招了。
所以 Linux 故意不把 `.` 放进 `$PATH`——要运行当前目录的脚本，必须显式写出路径 **`./run.sh`**（`.` 代表当前目录，含 `/` 所以不查 `$PATH`）。

### 3 个排错神器（装了工具却报 `command not found` 或版本不对时必用）
```bash
# 1. 把 $PATH 按行整齐打印出来，一眼看清 Bash 去哪些目录找命令
echo "$PATH" | tr ':' '\n'

# 2. 查一个命令到底来自哪里（比 which 更强，连 alias 和内置命令都能识破）
type -a agy
type -a codex
type -a cd

# 3. 如果有多个同名程序（比如系统 Python vs venv Python），看当前生效的是哪个
which -a python3
```

> **WSL 专属彩蛋**：运行 `echo "$PATH" | tr ':' '\n'` 时你会看到一堆 `/mnt/c/Windows/...` 目录！这是因为 WSL 默认把 Windows 的 `PATH` 自动追加到了 Linux `$PATH` 末尾——这就是为什么你在 Ubuntu 里直接敲 `explorer.exe` 和 `clip.exe` 就能调起来。

---

## 4. 普通变量 vs `export` 环境变量（承接第 1 课父子进程！）

记住第 1 课的核心模型：**每跑一个外部命令（如 `agy`、`codex`、`python`），Bash 都会生出一个子进程。**

```bash
# 写法 A：普通 Shell 变量（只留在当前 Bash，子进程看不到！）
FOO=hello
bash -c 'echo "子进程看到: [$FOO]"'    # 输出: 子进程看到: []  （空的！）

# 写法 B：export 环境变量（贴上“可遗传”标签，之后所有子进程都能继承！）
export FOO=hello
bash -c 'echo "子进程看到: [$FOO]"'    # 输出: 子进程看到: [hello]

# 写法 C：单次临时注入（超好用！只传给这一条命令，不污染当前终端）
HTTPS_PROXY=http://127.0.0.1:7890 curl -I https://example.com
OPENAI_API_KEY=sk-xxx codex "解释这个报错"
```

### 日常查看与清理变量
```bash
echo "$FOO"              # 查看单个变量的值
env | grep -i proxy      # 查看当前所有环境变量中含 proxy 的项（忽略大小写）
unset FOO                # 删除变量
```

---

## 5. `~/.bashrc` 到底干嘛的？为什么改配置都往里写？

上面所有的 `export`、`PATH=...`、`alias` 都只活在**当前这个 Bash 进程的内存里**——关掉终端窗口就全清零了。

那怎么让它们**每次打开终端都自动生效**？靠启动脚本：
- **`~/.bashrc`**：每次打开新的**交互式 Bash 终端**时，Bash 会自动帮你 `source ~/.bashrc`。
  - **结论**：99% 的日常配置（`PATH`、`export`、`alias`、nvm 初始化）都写在这里！
- **`~/.profile`**：只在**登录 Shell**（如 SSH 登录、WSL 首次登录）时执行一次；Ubuntu 默认的 `~/.profile` 内部本身就会自动调用 `~/.bashrc`。

### 往 `~/.bashrc` 里加 `PATH` 的正确姿势（防翻车！）
```bash
# 正确：把新目录拼在原来 $PATH 的前面（优先级更高）或后面
export PATH="$HOME/.local/bin:$PATH"

# 致命错误（千万别这么写！）：忘了带 :$PATH，会把系统目录全覆盖掉，连 ls 都找不到了！
# export PATH="$HOME/.local/bin"   <-- 绝对禁止！
```

修改完 `~/.bashrc` 后，记得用第 1 课学的：
```bash
source ~/.bashrc
```
让它在**当前终端**立刻生效（不用关重开）。

---

## 6. 3 分钟实操练习（直接复制到你 WSL 终端跑一遍）

```bash
# 练习 1：看看你机器上 agy、codex、rg 的真实身份和完整 $PATH
type -a agy codex rg
echo "$PATH" | tr ':' '\n' | head -n 15

# 练习 2：亲眼验证 普通变量 vs export vs 单次临时注入
TEST_VAR="not_exported"
bash -c 'echo "1. 普通变量 -> [$TEST_VAR]"'

export TEST_VAR="exported_ok"
bash -c 'echo "2. export后 -> [$TEST_VAR]"'

unset TEST_VAR
TEST_VAR="one_shot" bash -c 'echo "3. 单次注入 -> [$TEST_VAR]"'
echo "4. 当前Shell里 -> [$TEST_VAR]"

# 练习 3：亲手做一个可执行脚本体验 chmod +x 和 ./
cat <<'EOF' > /tmp/hi.sh
#!/usr/bin/env bash
echo "你好，$USER！当前时间：$(date +%T)"
EOF

/tmp/hi.sh            # 预期报错：Permission denied（因为还没 +x）
chmod +x /tmp/hi.sh
/tmp/hi.sh            # 预期成功！（含 "/" 所以直接跑）
cd /tmp && ./hi.sh    # 预期成功！（用 "./" 指明当前目录）
```
