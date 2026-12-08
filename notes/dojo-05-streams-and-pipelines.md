## 5-1 覆盖写入与追加写入

Linux 命令通常有三个默认文件描述符。`0` 是标准输入，`1` 是标准输出，`2` 是标准错误。`>` 默认接走 `1`，并在命令运行前把目标文件截断。`>>` 把同一条输出流接到文件末尾。

```bash
printf '%s\n' '第一次运行' > run.log
printf '%s\n' '第二次运行' >> run.log
cat run.log
```

想保留旧记录用 `>>`，想每次得到一份新结果用 `>`。像 `sort data.txt > data.txt` 这种把文件同时当输入和输出的写法，会先清空文件。需要保留原数据时，先写到新文件，检查结果后再替换。

## 5-2 把正常输出和报错分开

正常输出和诊断信息经常一起出现在屏幕上。Shell 仍然能单独处理它们。下面让 `ls` 列出当前目录本身，同时对不存在的路径报错。

```bash
ls -d . ./missing-demo > files.log 2> errors.log
cat files.log
cat errors.log
```

`2>` 专管标准错误。确定某类报错无需显示时，可以把它接到 `/dev/null`，例如 `ls -d ./missing-demo 2>/dev/null`。报错被丢弃后，命令的退出码仍会表示失败。排查问题时，保留一份错误日志更容易找原因。

## 5-3 先重定向，再让两条输出共用目的地

Bash 从左到右处理重定向。`2>&1` 表示让 `2` 复制**此刻**的 `1`。需要合并到文件时，先让 `1` 指向文件，再让 `2` 跟过去。

```bash
ls -d . ./missing-demo > all.log 2>&1  # 结果和报错都进文件
ls -d . ./missing-demo 2>&1 > out.log  # 报错仍走原来的标准输出
ls -d . ./missing-demo &>> all.log    # Bash 简写，合并并追加
```

用第一条和第二条对照着跑一次，直接看一眼终端和文件各剩什么。Bash 也支持 `&> all.log`，用来合并并覆盖。脚本里想把顺序写明白时，可以用完整的 `> all.log 2>&1`。 [Bash 重定向手册](https://www.gnu.org/software/bash/manual/html_node/Redirections.html)

## 5-4 用 tee 边看边保存

`tee` 从标准输入读内容，同时把它写到标准输出和文件。长时间构建时，把标准错误先合并进管道，就能在屏幕上看到进度，并留下一份包含报错的记录。这里用一条小命令模拟构建：

```bash
bash -c 'echo building; echo "missing config" >&2; exit 1' 2>&1 | tee build.log
tail -n 5 build.log
```

`tee -a` 会追加到文件。默认情况下，Bash 取管道最后一条命令的退出码，`tee` 写入成功可能盖过前面的失败。写脚本时可用 `set -o pipefail`，让管道里任一命令失败时，整个管道也用非零状态返回。 [Bash 管道手册](https://www.gnu.org/software/bash/manual/html_node/Pipelines.html)

## 5-5 根据退出码决定下一步

退出码 `0` 表示成功，非零值的具体含义由命令定义。`$?` 是上一条命令或管道的退出状态，要在紧接着的地方读取。`&&` 在前一步成功后执行右侧，`||` 在前一步失败后执行右侧，分号让两条命令依次执行。

```bash
bash -n ./run.sh && bash ./run.sh    # 语法检查通过才运行
test -f settings.json || printf '%s\n' '缺少配置'
pwd; ls                             # 两条都执行
```

写多步脚本时，先想清楚失败后应该继续、提示还是退出。例如 `grep` 的 `1` 可以表示没有匹配，这和文件打不开的情况不同。需要分别处理时，把状态先存进变量，再按它的值分支。

## 5-6 把数据流转换成一组参数

`xargs` 从标准输入读出条目，再为另一条命令构造参数。文件名可能带空格、引号甚至换行，搭配 GNU 工具时，可以让 `find` 和 `xargs` 都用 NUL 字符分隔条目。

```bash
find ./notes -type f -name '*.md' -print0 |
  xargs -0 -r wc -l --
```

`-0` 读取 NUL 分隔的条目，`-r` 在没有输入时跳过命令。条目太多时，`xargs` 会分批运行。把最后的命令换成删除或移动之前，先用 `find ... -print` 看候选文件，确认查找目录和过滤条件符合预期。
