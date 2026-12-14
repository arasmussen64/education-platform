# fails: percentiles-right
# The rank rounded down and one added: right only when it doesn't divide exactly.
cat > ~/bin/pctl <<'SCRIPT'
#!/bin/bash
# pctl P FILE: the Pth percentile of the numbers in FILE.
set -eu
p=$1
file=$2
count=$(wc -l < "$file")
rank=$((count * p / 100 + 1))
sort -n "$file" | head -n "$rank" | tail -n 1
SCRIPT
chmod +x ~/bin/pctl
for f in part page; do for p in 50 95 99; do ~/bin/pctl "$p" ~/data/$f.txt; done; done > ~/answers.txt
