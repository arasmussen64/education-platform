# fails: ratio-saved
# The misses' share saved in place of the hits'.
on cache valkey-cli CONFIG RESETSTAT
app-load 200 5
on cache valkey-cli CONFIG RESETSTAT
app-load 200 10
on cache valkey-cli INFO stats | tr -d '\r' | awk -F: '/^keyspace_hits/ {h = $2} /^keyspace_misses/ {m = $2} END {printf "%.1f\n", 100 * m / (h + m)}' > ~/hit-ratio.txt
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
