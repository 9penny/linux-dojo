## 9-1 用 curl 区分重定向、HTTP 错误和连接错误

`curl -I` 发送 HEAD 请求，方便看响应状态、`Location` 和其他响应头。遇到跳转时，`-L` 会继续请求新地址。想看域名解析、连接和 TLS 的诊断信息时，用 `-v`。

```bash
curl -I https://example.org/
curl -IL https://example.org/
curl -v --max-time 10 https://example.org/ -o /dev/null
```

有些服务对 HEAD 和 GET 的处理不同。需要看 GET 的响应头时，可以用 `curl -sS -D - -o /dev/null URL`，用实际地址换掉 `URL`。收到 `404` 说明服务器已经返回 HTTP 响应，先核对路径；如果卡在建立连接阶段，先核对主机、端口和网络。 [curl 手册](https://curl.se/docs/manpage.html)

## 9-2 把 curl 返回的 JSON 交给 jq

调用接口时，`-sS` 隐藏进度但保留错误提示，`-f` 把 HTTP 错误状态变成命令失败。先用 `jq '.'` 看结构，再从需要的字段开始提取。下面用你自己的测试 API 地址替换示例地址。

```bash
api='https://api.example.test'
curl -fsS "$api/items" | jq -r '.items[].name'

curl -fsS -X POST "$api/items" \
  -H 'Content-Type: application/json' \
  --data '{"name":"demo"}'
```

前一个请求读取条目，后一个请求会提交数据，拿自己的测试服务练习。排查失败时可以先单独运行 `curl`，看清 HTTP 状态和原始响应，再恢复管道。想临时验证 HTTPS 请求走代理的效果，可用 `HTTPS_PROXY=http://127.0.0.1:7890 curl ...`，将代理地址改成自己的配置。赋值只作用于这次命令。

## 9-3 让 SSH 用密钥登录

密钥是一对文件。私钥留在连接发起端，公钥安装到远端账户。连接时，SSH 用私钥签名来证明你持有它。使用单独的文件名可以把练习用的密钥和已有密钥分开。

```bash
ssh-keygen -t ed25519 -f "$HOME/.ssh/dojo_ed25519"
chmod 600 "$HOME/.ssh/dojo_ed25519"
ssh-copy-id -i "$HOME/.ssh/dojo_ed25519.pub" learner@dev.example.test
ssh -i "$HOME/.ssh/dojo_ed25519" learner@dev.example.test
```

把远端账户和主机换成自己的，`ssh-copy-id` 需要已有的登录方式，或者由管理员帮你安装公钥。首次连接时，先和管理员核对主机指纹。遇到 `Permission denied (publickey)`，从账号、公钥安装位置和实际使用的私钥路径查起。

## 9-4 用 SSH 别名传输文件和转发本地端口

常连同一台机器时，可以把主机名、账号和私钥写进本地的 `~/.ssh/config`，让 `ssh`、`scp` 和通过 SSH 连接的 `rsync` 复用配置。

```ssh-config
Host dojo
  HostName dev.example.test
  User learner
  IdentityFile ~/.ssh/dojo_ed25519
```

```bash
ssh dojo
scp ./README.md dojo:~/
rsync -avzn ./project/ dojo:~/project/
ssh -N -L 127.0.0.1:9000:127.0.0.1:3000 dojo
```

`rsync` 的 `-n` 先预览同步结果，确认后去掉它才实际复制。源路径末尾的 `/` 表示同步目录里的内容。最后一条命令只做端口转发，保持连接时，你可以从本机访问 `127.0.0.1:9000`，流量会到达远端机器的 `127.0.0.1:3000`。 [OpenSSH 手册](https://man.openbsd.org/ssh)

## 9-5 用 Git 看清工作区、暂存区和提交历史

改完代码先用 `git status -sb` 看分支和文件状态。`git diff` 默认比较工作区与暂存区，`git diff --staged` 比较暂存区与当前提交。把这些命令放在提交前的固定顺序里，就能看清下一次提交到底要包含什么。

```bash
git status -sb
git diff
git add -p
git diff --staged
git log --oneline --graph -n 10
```

`git add -p` 让你按变更块选择要暂存的内容。选多了，可以用 `git restore --staged -- 文件名` 撤出暂存区，文件里的改动会保留。需要暂时腾出工作区时，可以用 `git stash push -m '当前实验'` 存起已跟踪文件的改动，回来先用 `git stash list` 确认要恢复哪一份。

## 9-6 把 Git 输出接给搜索和其他工具

Git 负责确定改动范围，Shell 工具负责对结果做处理。想看最近加了哪些超时相关的代码，可以在 diff 里搜。要给剩下的工具传路径，就用 `--name-only` 取文件名。

```bash
git diff -- src/ | rg -n 'timeout|retry'
git diff --name-only --diff-filter=AM -z -- '*.ts' |
  xargs -0 -r wc -l --
git diff --staged -- src/ | clip.exe   # 在本机 WSL 里复制到 Windows 剪贴板
```

第二条只取新增或修改的 TypeScript 路径，用 NUL 分隔文件名，保留其中的空格。默认看的是未暂存的改动，想查下一次提交的范围就加 `--staged`。分享 diff 前先检查内容，把不相关的文件和凭据留在本地。 [Git diff 手册](https://git-scm.com/docs/git-diff)
