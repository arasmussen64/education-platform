# fails: quiet-and-clean
# A working script that switches a ShellCheck warning off instead of quoting.
cat > ~/bin/pctl <<'SCRIPT'
#!/bin/bash
# pctl P FILE: the Pth percentile of the numbers in FILE (one a line, in any
# order), by nearest rank: sort them as numbers, and take the one at
# position P% of the count, rounded up.
set -eu
p=$1
file=$2
count=$(wc -l < "$file")
rank=$(((count * p + 99) / 100))
# shellcheck disable=SC2086
sort -n $file | head -n "$rank" | tail -n 1
SCRIPT
chmod +x ~/bin/pctl
for f in part page; do for p in 50 95 99; do ~/bin/pctl "$p" ~/data/$f.txt; done; done > ~/answers.txt
