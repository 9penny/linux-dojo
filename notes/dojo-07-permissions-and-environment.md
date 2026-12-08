## 7-1 看懂权限位并用 chmod 调整

`ls -l` 里，文件类型后面的九位按所有者、所属组、其他用户分成三组。每组 `r`、`w`、`x` 的数字分别是 `4`、`2`、`1`，把这一组允许的权限相加就得到一位数字。

```bash
chmod u+x ./run.sh        # 给所有者补上执行权限
chmod 755 ./run.sh        # 所有者 rwx，组和其他用户 r-x
chmod 644 ./settings.txt  # 所有者可读写，其他人只读
chmod 600 ~/.ssh/id_ed25519   # 私钥只让所有者读写
```

目录的 `x` 表示可以穿过这一层访问内部路径，`r` 表示可以列出条目。文件明明有读权限却打不开时，可以用 `ls -ld` 逐层查看它的父目录。只想补某一项权限时，使用 `u+x` 这种写法可以保留原有权限。

## 7-2 看懂 Shebang 和 ./run.sh

可执行脚本的第一行可以用 `#!` 指定解释器。`#!/usr/bin/env bash` 会让 `env` 根据 `PATH` 找到 Bash。文件保存为 `run.sh` 后，下面两种方式都可以运行它。

```bash
chmod u+x ./run.sh
./run.sh
bash ./run.sh
```

`./run.sh` 明确指向当前目录的文件，系统按 Shebang 选择解释器。`bash ./run.sh` 则直接请 Bash 读取这个文件，脚本文件有读权限就能运行。只输入 `run.sh` 时，Bash 会去 `PATH` 里找，通常不会搜索当前目录。

## 7-3 查命令实际从哪里来

`PATH` 是一个用冒号分隔的目录列表。Bash 搜索外部程序时会按顺序查找。同名的命令也可能来自别名、函数或内置命令，所以遇到版本不对时，先确认你实际运行了什么。

```bash
printf '%s\n' "$PATH" | tr ':' '\n'
type -a python3
command -v python3
```

`type -a` 会列出可能的来源，`command -v` 可以快速看当前解析结果。虚拟环境通常通过把自己的 `bin` 放在前面来切换版本。如果替换了外部程序的位置，Bash 记住的旧路径可以用 `hash -r` 清掉，再重新查找。

## 7-4 在局部变量、导出和临时环境中选择

普通 Shell 变量只在当前 Bash 里可用。加上 `export` 后，之后启动的子进程会收到它的值。只想让一条外部命令用某个值时，可以把赋值写在命令前面。

```bash
unset DOJO_MODE
DOJO_MODE=local
bash -c 'printf "<%s>\n" "$DOJO_MODE"'   # <>
export DOJO_MODE
bash -c 'printf "<%s>\n" "$DOJO_MODE"'   # <local>
DOJO_MODE=once bash -c 'printf "<%s>\n" "$DOJO_MODE"'  # <once>
printf '<%s>\n' "$DOJO_MODE"            # <local>
```

子进程拿到的是创建时的环境。它随后改了变量，也只会影响自己和它再启动的进程。配置只对一个构建命令有意义时，把它放在那条命令前面，其他命令就继续使用原值。

## 7-5 在当前 Shell 加载配置

运行 `bash ./dojo-env.sh` 会新开一个 Bash。用 `source ./dojo-env.sh` 时，脚本里的命令就在当前 Shell 里执行。这个差别决定了变量、函数和别名会留在哪里。

```bash
# 在练习目录里创建一个小配置文件
printf '%s\n' 'DOJO_COLOR=dark' > dojo-env.sh
unset DOJO_COLOR
bash ./dojo-env.sh
printf '<%s>\n' "$DOJO_COLOR"   # <>
source ./dojo-env.sh
printf '<%s>\n' "$DOJO_COLOR"   # <dark>
```

`source` 会执行文件里的完整命令，适合载入自己写过或检查过的配置。它也能改变工作目录，所以调试配置脚本时，先看里面有哪些会影响当前 Shell 的操作。

## 7-6 把常用配置写进 .bashrc

交互式非登录 Bash 会读取 `~/.bashrc`。登录 Shell 则走登录配置，常见的 Ubuntu 配置会从那里加载 `.bashrc`。下面这段可以写进 `~/.bashrc`，用来长期保留自定义搜索路径和别名。

```bash
case ":$PATH:" in
  *":$HOME/.local/bin:"*) ;;
  *) export PATH="$HOME/.local/bin:$PATH" ;;
esac
alias ll='ls -lah'
```

这里把 `~/.local/bin` 加在现有 `PATH` 前面，并防止重复加载时重复添加。保存后先运行 `bash -n ~/.bashrc` 检查语法，再用 `source ~/.bashrc` 在当前终端生效。最后用 `type -a ll` 查看别名，用 `command -v 你的命令` 确认程序来源。 [Bash 启动文件手册](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html)
