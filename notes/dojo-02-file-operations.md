## 2-1 创建目录骨架与空文件

`mkdir -p` 会补齐缺失的父目录。路径已经是目录时，重复执行也会成功。`touch` 默认创建缺失的空文件，已有文件则更新访问和修改时间，并保留原内容。

```bash
mkdir -p app/src/utils
touch app/src/utils/helper.ts
ls -ld app/src/utils
ls -l app/src/utils/helper.ts
```

`touch` 需要它的父目录已存在，所以通常先建目录，再建文件。遇到 `Not a directory` 时，检查中间某一级是否已经被同名的普通文件占用。只想确认文件内容时用 `cat`，想确认日期或大小时用 `ls -l`。

## 2-2 复制、移动与重命名

`mv 来源 目标` 同时负责移动和重命名。目标已经是目录时，源文件会进入该目录并保留原名。目标是新的文件名时，源文件会以该名字出现在目标位置。`cp` 则保留来源，复制目录要加 `-R` 或 `-r`。

```bash
mv -i -- draft.md release.md  # 覆盖前询问
cp -R -- template my-site     # 假设 my-site 尚不存在
```

**判断最后一个参数**：如果 `my-site` 已存在且是目录，复制后的路径就是 `my-site/template`。复制或移动前，可以用 `ls -ld` 看清目标；`--` 表示选项到此结束，后面的名字即使以 `-` 开头也按文件名处理。

## 2-3 看开头、末尾和行数

`cat` 会把整个文件写到标准输出，适合短配置。`head` 和 `tail` 只取前后几行，适合先看大日志的开头或最近的记录。要上下翻看和搜索，交互终端里可以用 `less`，按 `/` 搜索，按 `q` 退出。

```bash
head -n 10 server.log       # 看启动时的前十行
tail -n 20 server.log       # 看尾部最近二十行
wc -l < server.log          # 只打印计数
```

`wc -l` 数的是换行符，所以最后一行缺少结尾换行时，计数会少一个。实时观察日志时，用 `tail -f server.log` 持续跟随，按 `Ctrl+C` 结束跟随。

## 2-4 确认目标再删除

普通 `rm` 删除文件。要删整个目录树才使用 `-r`。`rm` 直接删除目录项，平时用的桌面回收站通常接不到这些文件。单独的空目录也可以用 `rmdir`，目录有内容时它会报错。

```bash
pwd                      # 确定当前所在目录
ls -ld -- ./old-cache    # 确认要处理的目标
ls -la -- ./old-cache    # 看一眼里面的文件
rm -ri -- ./old-cache    # 逐项确认后删除
```

批量操作前，先列出通配符会匹配到的名字。处理变量里的文件名时用双引号，并保留 `--`，例如 `rm -- "$file"`。`-f` 会跳过询问，适合已经明确验证过目标的自动化场景。

## 2-5 读懂 tar 的打包、列表和解包

`tar` 把多个条目装在一个归档里，`gzip` 把归档压缩成 `.tar.gz`。记三个动词就够用：`-c` 创建、`-t` 列表、`-x` 解包。`-z` 通过 gzip 处理，`-v` 显示过程，`-f` 后面跟归档文件名。

```bash
tar -tzf bundle.tar.gz                    # 先看包里有哪些路径
mkdir -p unpacked
tar -xzf bundle.tar.gz -C unpacked         # 解到专门的目录
tar -czf backup.tar.gz -C unpacked .       # 打包 unpacked 内的内容
```

`-C` 把后续文件操作的基准目录切到指定位置。先列出归档，再解到一个新目录，可以看清顶层结构并避免和工作目录里的同名文件混在一起。包里若直接放了几十个文件，这一步尤其省事。

## 2-6 用 Readline 快捷键编辑命令行

在默认的 Bash Emacs 键位下，回车前编辑的是 Readline 缓冲区。`Ctrl+A` 跳到行首，`Ctrl+E` 跳到行尾，`Ctrl+W` 从光标向左删到空白划分的单词边界，`Ctrl+U` 删从光标到行首的内容。想清整行，可以先跳行尾再按 `Ctrl+U`。

**找回长命令**：按 `Ctrl+R`，输入记得的片段。继续按 `Ctrl+R` 找更早的一条，按方向键可以结束搜索并修改找到的命令，最后再按回车执行。搜索过程中也可以用 `Ctrl+G` 取消。

**删多了**：`Ctrl+Y` 可以把刚用删除快捷键拿走的文字插回光标处。删除、插回和搜索都发生在执行命令之前。更多键位见 [Bash Readline 手册](https://www.gnu.org/software/bash/manual/html_node/Bindable-Readline-Commands.html)。
