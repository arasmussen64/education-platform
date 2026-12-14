# The script, written in one go: "cat > FILE <<'SCRIPT' ... SCRIPT" writes
# the lines between the two SCRIPTs into FILE (in the lab you would type
# them in nano ~/bin/pctl).
cat > ~/bin/pctl <<'SCRIPT'
#!/bin/bash
# pctl P FILE: the Pth percentile of the numbers in FILE (one a line, in any
# order), by nearest rank: sort them as numbers, and take the one at
# position P% of the count, rounded up. (No "pipefail": head stops reading
# once it has its lines, which is not an error.)
set -eu
p=$1
file=$2
count=$(wc -l < "$file")
rank=$(((count * p + 99) / 100))
sort -n "$file" | head -n "$rank" | tail -n 1
SCRIPT
chmod +x ~/bin/pctl
# Rounding up: count * p / 100 rounded up is (count * p + 99) / 100 in
# whole-number arithmetic, since $(( )) always rounds down.
for f in part page; do
  for p in 50 95 99; do
    ~/bin/pctl "$p" ~/data/$f.txt
  done
done > ~/answers.txt
cat ~/answers.txt
