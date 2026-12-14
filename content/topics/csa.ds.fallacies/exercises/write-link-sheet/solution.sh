# Each line of the sheet is a measurement taken from the branch, end to
# end, the way the supplier's support desk would ask for it.
on branch ping -c 10 -i 0.2 -q prices.supplier.test
echo "round_trip_ms $(on branch ping -c 10 -i 0.2 -q prices.supplier.test | awk -F/ '/^rtt/ {print $5}')" >> ~/sheet.txt
on branch bash -c 'for i in $(seq 1 100); do curl -s -o /dev/null -w "%{time_total}\n" -H "X-Api-Key: $(cat /etc/prices/key)" http://prices.supplier.test:8080/item/$i; done' > ~/calls.txt
echo "slow_calls_of_100 $(awk '$1 >= 1 {n++} END {print n + 0}' ~/calls.txt)" >> ~/sheet.txt
rate=$(on branch curl -s -o /dev/null -w '%{speed_download}' -H "X-Api-Key: $(on branch cat /etc/prices/key)" http://prices.supplier.test:8080/export)
echo "export_mbit $(awk -v r="$rate" 'BEGIN {printf "%.2f", r * 8 / 1000000}')" >> ~/sheet.txt
on branch ping -c 2 -M do -s 1472 prices.supplier.test
on branch tracepath -n prices.supplier.test
echo "path_mtu 1380" >> ~/sheet.txt
for p in 8080 8443 9000; do on branch nc -z -v -w 2 prices.supplier.test $p; on sedge nc -z -v -w 2 prices.supplier.test $p; done
echo "closed_port 8443" >> ~/sheet.txt
on branch cat /etc/prices/client.conf
(on ispa timeout 5 tcpdump -i eth1 -A -c 10 'tcp port 8080' 2> /dev/null | grep -a 'X-Api-Key') &
sleep 2; on branch price-fetch > /dev/null; wait
echo "cleartext yes" >> ~/sheet.txt
cat ~/sheet.txt
