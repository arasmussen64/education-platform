# fails: percentiles-right
# The average, whatever percentile was asked for.
cat > ~/bin/pctl <<'SCRIPT'
#!/bin/bash
# pctl P FILE: the mean (wrong)
awk '{s += $1} END {printf "%d\n", s / NR}' "$2"
SCRIPT
chmod +x ~/bin/pctl
for f in part page; do for p in 50 95 99; do ~/bin/pctl "$p" ~/data/$f.txt; done; done > ~/answers.txt
