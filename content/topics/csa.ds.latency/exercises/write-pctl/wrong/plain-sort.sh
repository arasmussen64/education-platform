# fails: percentiles-right
# sort without -n sorts the numbers as text: 1000 comes before 999.
cat > ~/bin/pctl <<'SCRIPT'
#!/bin/bash
# pctl P FILE: the Pth percentile of the numbers in FILE.
set -eu
p=$1
file=$2
count=$(wc -l < "$file")
rank=$(((count * p + 99) / 100))
sort "$file" | head -n "$rank" | tail -n 1
SCRIPT
chmod +x ~/bin/pctl
for f in part page; do for p in 50 95 99; do ~/bin/pctl "$p" ~/data/$f.txt; done; done > ~/answers.txt
