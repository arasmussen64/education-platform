# fails: killed-at-limit
# Wrong: says it was killed but exits 0, so a caller would think it succeeded.
mkdir -p ~/bin
cat > ~/bin/limited-run <<'EOF'
#!/bin/bash
name="$1"
limit="$2"
shift 2
out=$(sudo systemd-run --wait --collect --unit="$name" -p MemoryMax="$limit" -p MemorySwapMax=0 "$@" 2>&1 || true)
result=$(echo "$out" | awk -F': ' '/Finished with result/ {print $2}')
if [ "$result" = oom-kill ]; then
  echo "$name: killed: out of memory at $limit"
  exit 0
fi
echo "$name: finished"
EOF
chmod +x ~/bin/limited-run
