## 1-1 用 pwd 和 ls 找到自己在哪

终端里的每个进程都有一个**当前工作目录**。Bash 启动命令时，命令通常会继承 Bash 的工作目录，所以同一句 `ls` 在不同位置会列出不同的内容。提示符里的 `~` 是家目录的缩写，`pwd` 会把当前位置写成完整路径。

```bash
pwd       # 当前位置
ls        # 当前位置里的普通条目
ls /tmp   # 看另一个目录，当前位置不变
```

**排错时**，遇到 `No such file or directory`，先用 `pwd` 和 `ls` 找到路径从哪一级开始不对。`pwd -P` 会显示解析符号链接后的实际路径，适合排查同一个目录为何有两个名字。

## 1-2 看隐藏文件和长列表

Linux 的隐藏文件通常只是名字以点开头。`.bashrc`、`.env` 和 `.git` 都遵循这个约定。`ls -a` 会把它们列出来，也会显示 `.` 和 `..`。只想看实际条目时可以用 `ls -A`。

```bash
ls -lah
ls -ld .git     # 看目录本身的属性
ls -la .git     # 看目录里面的条目
```

长列表第一列的第一个字符表示文件类型，`d` 是目录，`-` 是普通文件，`l` 是符号链接。后面的九位是权限。`-h` 把文件大小写成容易读的单位。看整个目录占用的空间时，用 `du -sh 目录名`，因为 `ls -lh` 的目录大小字段描述的是目录条目本身。

## 1-3 相对路径、绝对路径与 Tab 补全

以 `/` 开头的路径从根目录查找，其余路径通常从当前工作目录查找。`.` 代表当前目录，`..` 代表上一级。Bash 会把开头未加引号的 `~` 展开为家目录。

```bash
cd ~/projects
cd ./demo/src     # 从当前目录往下两层
cd ..             # 回到 demo
cd "$HOME/My Projects"   # 整段路径作为一个参数
```

**用 Tab 确认路径**：输入前几位再按 Tab。唯一匹配时通常直接补全，有歧义时再按一次 Tab 查看候选。目录名有空格时，可以补全让 Bash 处理转义，也可以像示例一样把路径放进双引号。想在引号里引用家目录，用 `$HOME`。

## 1-4 在两个目录之间来回切换

一次成功的 `cd` 会更新 `PWD` 和 `OLDPWD`。`cd -` 跳到 `$OLDPWD` 并打印目的地。因为这次跳转也更新 `OLDPWD`，连续用 `cd -` 会在两个位置之间切换。

```bash
cd ~/projects
cd /tmp
cd -             # 回到 ~/projects
cd -             # 再回到 /tmp
```

`cd ..` 按目录树找父目录，`cd -` 按上一次的位置跳转。在两个分支之间对照文件时，用 `cd -`。需要按顺序返回好几个位置时，可以用 `pushd` 和 `popd` 管理目录栈。

## 1-5 在 WSL 里区分 Linux 与 Windows 的路径

在默认配置下，WSL 的 `/mnt/c/` 指向 Windows 的 C 盘，`~` 则指向当前 Linux 用户的家目录。两个环境都能访问对方的文件。用 WSL 的 Git、Node 或编译器做项目时，把仓库放在 Linux 文件系统通常更快。需要和 Windows 应用交换的文件，可以放在相应的 Windows 目录。

```bash
ls /mnt/c/Users     # 先确认 Windows 用户目录的名字
explorer.exe .     # 用 Windows 资源管理器打开 WSL 当前目录
wslpath -w "$PWD"  # 把当前目录转成 Windows 可用路径
```

Windows 用户目录名可能和 WSL 用户名不同，桌面也可能被 OneDrive 重定向。照着实际列出的目录往下找。更多互操作示例见 [Microsoft 的 WSL 文档](https://learn.microsoft.com/en-us/windows/dev-environment/wsl-interop)。
