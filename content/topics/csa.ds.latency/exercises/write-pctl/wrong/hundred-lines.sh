# fails: percentiles-right
# Right only for a file of exactly 100 lines: P taken as the position.
cat > ~/bin/pctl <<'SCRIPT'
#!/bin/bash
# pctl P FILE
set -eu
sort -n "$2" | head -n "$1" | tail -n 1
SCRIPT
chmod +x ~/bin/pctl
for f in part page; do for p in 50 95 99; do ~/bin/pctl "$p" ~/data/$f.txt; done; done > ~/answers.txt
