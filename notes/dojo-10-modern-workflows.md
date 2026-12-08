## 10-1 在 WSL 和 Windows 之间交接文件与文本

从本机 WSL 的 Bash 里可以直接运行 Windows 程序。想把当前目录交给 Windows 看，用 `explorer.exe .`。想复制一小段命令输出，把标准输出通过管道交给 `clip.exe`。

```bash
explorer.exe .
git diff --stat | clip.exe
powershell.exe -NoProfile -Command 'Get-Clipboard -Raw'
wslpath -w "$PWD"
code .
```

第三条把 Windows 剪贴板的文字读回来，第四条把当前目录换成 Windows 路径。装好 VS Code 的 WSL 扩展并能从命令行找到 `code` 后，`code .` 可以在 WSL 环境中打开项目。SSH 到另一台机器后，命令在远端执行，此时两边的路径和剪贴板要按远端环境判断。 [Microsoft WSL 互操作文档](https://learn.microsoft.com/en-us/windows/dev-environment/wsl-interop)

## 10-2 把重复操作写成短脚本

短脚本也可以先处理输入，再循环干活。这个例子只复制指定目录下的 `.log` 文件。参数、路径和错误都可以从头读一遍，确认之后再运行。

```bash
#!/usr/bin/env bash
set -euo pipefail
src="${1:-./logs}"
dest="${2:-./backup}"
if [[ ! -d "$src" ]]; then
  printf '找不到日志目录：%s\n' "$src" >&2
  exit 1
fi
mkdir -p -- "$dest"
shopt -s nullglob
for file in "$src"/*.log; do
  [[ -f "$file" ]] || continue
  cp -- "$file" "$dest/"
done
```

把它存成 `copy-logs.sh`，在练习目录试运行 `bash copy-logs.sh "./demo logs" ./backup`。脚本会更新备份目录中的同名文件。`-u` 会让未定义变量暴露出来，`pipefail` 会让管道中的失败反映到整体状态，`-e` 会在许多未处理的失败处退出。需要允许失败的操作，可以放进 `if` 并显式处理。`nullglob` 让没有匹配的模式展开为空，这样就不会循环处理一个字面的 `*.log`。

## 10-3 为 AI CLI 准备够用的上下文

一次构建失败时，先用 `你的构建命令 2>&1 | tee build.log` 留下输出，再用 `tail -n 50 build.log` 或 `rg -n -C 2 'error|failed' build.log` 找相关片段。问题来自本地改动时，`git diff -- src/` 可以只看那一部分代码。

```bash
tail -n 50 build.log
{
  printf '%s\n\n' '请根据下面日志找出第一条关键错误，并给出两步检查方法。'
  tail -n 50 build.log
} | codex exec --sandbox read-only -
```

先看第一条命令的输出，确认日志片段适合发送，再执行下面的管道。`codex exec` 的 `-` 从标准输入读提示，把问题和日志合在一起就能让请求有明确目标。使用其他 AI CLI 时，可以从它的 `--help` 查是否支持标准输入。分享前留意凭据、用户数据和与问题无关的 diff。 [Codex CLI 参考](https://learn.chatgpt.com/docs/developer-commands?surface=cli)

## 10-4 理解 tmux 的 Session、Window 和 Pane

Session 是一组工作现场，Window 像一页终端标签，Pane 是同一个窗口里的分屏。SSH 连接断开时，只要远端的 tmux 服务和进程仍在，重连就能回到同一个会话继续工作。

```bash
tmux new -s dojo
# 在 tmux 内按 Ctrl+B，松开后按 d，暂时离开会话
tmux ls
tmux attach -t dojo
```

默认前缀键是 `Ctrl+B`，按完再按后续键。`c` 建新窗口，`n` 切到下一个窗口，`%` 左右分屏，`"` 上下分屏。Pane 里执行 `exit` 会关闭它。想保留任务就分离会话，需要结束任务时再回到相应窗格处理。 [tmux 入门文档](https://github.com/tmux/tmux/wiki/Getting-Started)

## 10-5 搭一个服务、日志和排查的三窗格工作台

在远端或本机准备一个临时目录，放入一个测试页面，再在同一目录启动新的 tmux 会话。在左边保留一块终端做请求和排查，右上运行服务，右下跟随日志。

```bash
(
  demo_dir="$(mktemp -d)" || exit 1
  cd "$demo_dir" || exit 1
  printf 'Linux Dojo\n' > index.html
  : > server.log
  tmux new -s dojo-lab
)
```

1. 按 `Ctrl+B` 后按 `%` 左右拆分。在右侧按 `Ctrl+B` 后按 `"` 再上下拆分。用 `Ctrl+B` 加方向键在窗格间移动。
2. 右上运行 `python3 -u -m http.server --bind 127.0.0.1 8000 2>&1 | tee server.log`。右下运行 `tail -f server.log`。
3. 左边运行 `curl -fsS http://127.0.0.1:8000/`。左边会显示 `Linux Dojo`，右下会多一条 GET 记录。排查实际项目时，左边也可以打开 AI CLI，结合右边看到的日志继续分析。

三个窗格运行在同一台机器上。如果会话开在 SSH 远端，这里的 `127.0.0.1` 也指远端。练完后分别在服务和日志窗格按 `Ctrl+C`，需要留现场时用 `Ctrl+B` 后按 `d`。
