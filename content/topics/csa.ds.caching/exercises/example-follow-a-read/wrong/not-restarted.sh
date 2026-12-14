# fails: invalidates-on-write
# The setting changed in the file, but the catalog reads it only when it starts.
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
on cache valkey-cli CONFIG RESETSTAT
app-load 200 5
on cache valkey-cli CONFIG RESETSTAT
app-load 200 10
on cache valkey-cli INFO stats | tr -d '\r' | awk -F: '/^keyspace_hits/ {h = $2} /^keyspace_misses/ {m = $2} END {printf "%.1f\n", 100 * h / (h + m)}' > ~/hit-ratio.txt
