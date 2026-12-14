on wh cat /etc/shop/sync.conf
on wh shop-sync
T="X-Shop-Token: $(on wh cat /etc/shop/token)"
sudo provider-weather lossy
on wh ping -c 100 -i 0.02 -q 10.20.0.11 | grep loss
on wh bash -c 'for i in $(seq 1 100); do curl -s -o /dev/null -w "%{time_total} %{http_code}\n" -H "X-Shop-Token: $(cat /etc/shop/token)" http://10.20.0.11:8080/item/$i; done' > ~/example/calls.txt
echo "slow_calls_of_100 $(awk '$1 >= 1 {n++} END {print n + 0}' ~/example/calls.txt)" >> ~/example/sheet.txt
sudo netlab link isp eth2 cut
on wh curl -sS --max-time 6 -H "$T" http://10.20.0.11:8080/item/1
sudo netlab link isp eth2 restore
sudo provider-weather far
on wh ping -c 5 -q 10.20.0.11
echo "round_trip_ms $(on wh ping -c 5 -q 10.20.0.11 | awk -F/ '/^rtt/ {print $5}')" >> ~/example/sheet.txt
on wh curl -s -o /dev/null -w 'connected after %{time_connect} s, answered after %{time_total} s\n' -H "$T" http://10.20.0.11:8080/item/1
on wh sed -i 's/^mode=.*/mode=batch/' /etc/shop/sync.conf
on wh shop-sync
sudo provider-weather narrow
rate=$(on wh curl -s -o /dev/null -w '%{speed_download}' -H "$T" http://10.20.0.11:8080/export)
echo "$rate bytes a second"
echo "export_mbit $(awk -v r="$rate" 'BEGIN {printf "%.2f", r * 8 / 1000000}')" >> ~/example/sheet.txt
sudo provider-weather calm
(on isp timeout 4 tcpdump -i eth1 -A -c 20 'tcp port 8080' 2> /dev/null | grep 'X-Shop-Token') &
sleep 2; on wh shop-sync; wait
on wh sed -i 's/^server=.*/server=stock.shop.test/; s/^scheme=.*/scheme=https/; s/^port=.*/port=443/' /etc/shop/sync.conf
(on isp timeout 4 tcpdump -i eth1 -A -c 40 'tcp port 443' 2> /dev/null | grep -c 'X-Shop-Token') &
sleep 2; on wh shop-sync; wait
sudo lab-move-api
on wh dig +short stock.shop.test
on wh curl -sS --max-time 3 -H "$T" http://10.20.0.11:8080/item/1
on wh shop-sync
sudo provider-weather closed
on wh nc -z -v -w 2 stock.shop.test 8080
on edge nc -z -v -w 2 stock.shop.test 8080
on wh traceroute -n -T -p 8080 -w 1 -q 1 -m 4 stock.shop.test
sudo provider-weather calm
wire() { on isp awk '{n += $1} END {print n}' /sys/class/net/eth1/statistics/rx_bytes /sys/class/net/eth1/statistics/tx_bytes; }
on wh sed -i 's/^mode=.*/mode=each/' /etc/shop/sync.conf
before=$(wire); on wh shop-sync; after=$(wire)
echo "bytes_each $((after - before))" >> ~/example/sheet.txt
on wh sed -i 's/^mode=.*/mode=batch/' /etc/shop/sync.conf
before=$(wire); on wh shop-sync; after=$(wire)
echo "bytes_batch $((after - before))" >> ~/example/sheet.txt
sudo provider-weather small
on wh ping -c 2 -M do -s 1472 stock.shop.test
on wh tracepath -n stock.shop.test
echo "path_mtu $(on wh tracepath -n stock.shop.test | awk '/Resume/ {print $3}')" >> ~/example/sheet.txt
sudo provider-weather calm
cat ~/example/sheet.txt
