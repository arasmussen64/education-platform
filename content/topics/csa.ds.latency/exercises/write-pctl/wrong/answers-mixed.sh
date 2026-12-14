# fails: answers-right
# The script is right, but the answers file holds the part's three numbers twice.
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
sort -n "$file" | head -n "$rank" | tail -n 1
SCRIPT
chmod +x ~/bin/pctl
for f in part part; do for p in 50 95 99; do ~/bin/pctl "$p" ~/data/$f.txt; done; done > ~/answers.txt
