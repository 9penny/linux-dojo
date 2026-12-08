## 6-1 用 find 按名称、类型和大小找文件

`find` 从你指定的目录往下走，逐个判断路径是否满足条件。想找普通文件用 `-type f`，想找目录用 `-type d`。几个条件可以写在一起，例如按文件名和大小同时筛选。

```bash
find ./app -type f -name '*config*'
find ./logs -type f -name '*.log' -size +1M
```

把名称模式放进单引号，交给 `find` 到每一级目录里匹配。GNU `find` 的 `M` 使用 MiB，第二条命令找大于 1 MiB 的日志。结果太多时，可以缩小起始目录，或在过滤条件前加 `-maxdepth 2` 来限制搜索深度。

## 6-2 用 grep 和 rg 按内容搜

`find` 适合知道文件名的情况，`grep` 和 `rg` 适合只记得文件里某句话的情况。排查代码时，行号方便直接跳进编辑器，上下文则能帮你分辨匹配到底属于哪个函数或配置项。

```bash
grep -rn 'timeout' ./src        # 递归查找，显示行号
rg -in -C 2 'timeout' ./src     # 忽略大小写，前后各带两行
rg -n -t py -F 'retry()' ./src   # 只看 Python，把括号按字面匹配
```

`rg` 默认跳过隐藏路径和忽略规则排除的文件。查找被忽略的配置时，先缩小搜索范围，再按需用 `--hidden` 和 `--no-ignore`。只记得一个普通字符串时，加 `-F` 可以省去处理正则特殊字符。

## 6-3 统计哪种报错出现最多

假设日志每行类似 `ERROR timeout` 或 `ERROR bad_input`。下面先取出错误类型，再把同类型排到一起计数。

```bash
grep '^ERROR ' app.log |
  cut -d ' ' -f2 |
  sort |
  uniq -c |
  sort -rn
```

`uniq -c` 只合并挨在一起的相同内容，所以前面那次 `sort` 是为了分组。最后的 `sort -rn` 按数字从大到小排次数。换用真实日志时，先看几行原文，确认错误类型的位置。带时间戳的完整报错行往往各不相同，直接计数会把同一种错误拆散。

## 6-4 用 less 翻旧日志，用 tail 看新日志

想在一个已有的大文件里翻看和搜索时，用 `less app.log`。按 `G` 跳到文件尾，按 `g` 回到开头，按 `/timeout` 后回车搜索。`n` 沿原方向找下一处，`N` 反向找，`q` 退出。

```bash
less +G app.log
tail -n 30 -f app.log
tail -n 30 -F app.log
```

`tail -f` 适合边重现问题边看新写入的行，按 `Ctrl+C` 结束跟随。如果服务会轮转日志并重新创建同名文件，GNU `tail -F` 会按文件名跟踪，并在路径短暂消失时重试。

## 6-5 用 jq 看懂 JSON 结构并提取字段

先用 `jq '.' response.json` 看清对象和数组的层次。`.items[]` 会逐个取出 `items` 数组的元素，接上 `.name` 就能挑出每一项的名字。

```bash
printf '%s\n' '{"items":[{"name":"api"},{"name":"worker"}]}' |
  jq -r '.items[].name'
```

示例会依次打印 `api` 和 `worker`。`-r` 让字符串按原始文本输出，适合继续交给 `sort` 或 `wc`。需要保留合法的 JSON 时，省掉 `-r`。如果实际结构和预期不同，先看 `jq 'keys' response.json` 的结果，再逐层修改过滤器。 [jq 手册](https://jqlang.org/manual/)
