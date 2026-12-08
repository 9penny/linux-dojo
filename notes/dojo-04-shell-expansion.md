## 4-1 通配符匹配的是文件名

输入 `ls src/*.js` 时，Bash 先用目录里的文件名匹配 `*.js`，再把匹配到的每个路径分别交给 `ls`。`*` 可以匹配零个或多个字符，`?` 匹配一个字符。下面用 `printf` 来观察参数的边界。

```bash
printf '<%s>\n' src/*.js     # 每个匹配到的路径各占一行
printf '<%s>\n' report?.txt  # 匹配 report1.txt、reportA.txt 等
```

默认情况下，通配符会跳过名字开头的点。没有匹配时，Bash 默认保留原样，所以看到一行 `<src/*.js>`，往往意味着当前目录里没有匹配。希望由程序自己解释通配符时，要加引号，例如 `find . -name '*.js'`。

## 4-2 用双引号保护含空格的路径

Bash 会对未加引号的变量展开结果做单词分割，还会把里面的通配符拿去匹配文件名。文件名一旦含空格，就可能从一个参数拆成多个。先用 `printf` 看清差别，再把同样的写法用到 `cp` 或 `mv`。

```bash
file='reports/July log.txt'
printf '[%s]\n' $file       # 两个参数
printf '[%s]\n' "$file"     # 一个参数
cp -- "$file" 'reports/July backup.txt'
```

双引号包住的是整个参数，变量仍会展开，所以 `"$HOME/My Projects"` 能找到家目录下那个带空格的目录。遇到命令把一个文件名报成两条「找不到」时，先回头看路径或变量是否有双引号。

## 4-3 什么时候用单引号，什么时候用双引号

单引号保留里面的字面内容。双引号允许变量和命令替换展开，同时保留字符串的空格。拿不准时，先想自己是要把这段文字原样交给程序，还是要让 Bash 先填进去一些值。

```bash
printf '%s\n' 'Hello $USER'   # 打印 Hello $USER
printf '%s\n' "Hello $USER"   # 打印 Hello 和当前用户名
printf '%s\n' "\$USER"        # 在双引号里保留字面的 $
```

搜源码里的 `$HOME` 可以用 `rg -F '$HOME'`。单引号让 Bash 保留美元符号，`-F` 让 `rg` 按字面字符串匹配。Shell 和程序各有自己的解释规则，出错时分别检查这两层。

## 4-4 管道传输入，参数告诉程序做什么

Bash 启动一个程序时，可以给它一组命令行参数，也可以把数据接到标准输入。`mkdir backups` 把目录名 `backups` 作为参数交给 `mkdir`。`date +%F | mkdir` 则把日期写进它的标准输入，于是 `mkdir` 仍然会报缺少目录名。

```bash
mkdir -p backups
printf '%s\n' apple banana | wc -l   # wc 从标准输入数出 2 行
wc -l < server.log                   # 标准输入也可以来自文件
```

看帮助时留意程序从哪里读数据。`wc` 可以在没指定文件时读标准输入，`mkdir` 要从参数拿目录名。确定程序需要的输入之后，再选管道或命令替换。

## 4-5 把命令输出变成参数

`$(...)` 先执行括号里的命令，取出它的标准输出，并移除末尾的换行。外面加双引号，就能把输出拼进一个完整参数，用来生成文件名、目录名或提示信息。

```bash
mkdir -p "backups/$(date +%F)"
printf '日志共有 %s 行\n' "$(wc -l < server.log)"
```

同一天重复运行第一条命令会使用同一个目录。命名需要区分多次执行时，可以把小时、分钟和秒加到日期格式里。先用 `printf '%s\n' "backups/$(date +%F)"` 看生成的路径，再决定是否实际创建。展开顺序可查阅 [Bash 手册](https://www.gnu.org/software/bash/manual/html_node/Shell-Expansions.html)。
