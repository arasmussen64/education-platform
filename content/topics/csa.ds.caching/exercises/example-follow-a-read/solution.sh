netlab show
on office curl -s -D - -o /dev/null -w 'took %{time_total} s\n' http://api.shop.test:8000/product/42
on office curl -s -D - -o /dev/null -w 'took %{time_total} s\n' http://api.shop.test:8000/product/42
on cache valkey-cli GET product:42
on cache valkey-cli TTL product:42
journalctl -u catalog@api -n 3 --no-pager -o cat
on cache valkey-cli CONFIG RESETSTAT
app-load 200 5
on cache valkey-cli INFO stats | grep -E 'keyspace_(hits|misses)'
on cache valkey-cli CONFIG RESETSTAT
app-load 200 10
on cache valkey-cli INFO stats | grep -E 'keyspace_(hits|misses)'
on cache valkey-cli INFO stats | tr -d '\r' | awk -F: '/^keyspace_hits/ {h = $2} /^keyspace_misses/ {m = $2} END {printf "%.1f\n", 100 * h / (h + m)}' > ~/hit-ratio.txt
cat ~/hit-ratio.txt
on cache valkey-cli INFO memory | grep -E '^(used_memory_human|maxmemory_human)'
shop-admin price 42 99.99
on office curl -s http://api.shop.test:8000/product/42
on cache valkey-cli TTL product:42
journalctl -u catalog@api -n 1 --no-pager -o cat
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
shop-admin price 42 89.99
on office curl -s http://api.shop.test:8000/product/42
on office curl -s -D - -o /dev/null http://api.shop.test:8000/product/42
