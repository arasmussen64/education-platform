# The three faults, each found and written down before it is fixed.
# "cat >> FILE <<'END'" adds the lines up to END to the end of FILE.
on wh shop-sync
on wh dig +short stock.shop.test
cat >> ~/findings.txt <<'END'
topology the service moved to api2 and the old address in the settings now refuses
END
on wh sed -i 's/^server=.*/server=stock.shop.test/' /etc/shop/sync.conf
on wh ping -c 5 -q stock.shop.test
on wh curl -s -o /dev/null -w '%{time_connect} s to connect, %{time_total} s in all\n' -H "X-Shop-Token: $(on wh cat /etc/shop/token)" http://stock.shop.test:8080/item/1
cat >> ~/findings.txt <<'END'
latency every call pays two round trips of 80 ms so 300 calls miss 30 s
END
on isp timeout 4 tcpdump -i eth1 -A -c 8 'tcp port 8080' 2> /dev/null | grep -a X-Shop-Token &
sleep 2; on wh curl -s -o /dev/null -H "X-Shop-Token: $(on wh cat /etc/shop/token)" http://stock.shop.test:8080/item/1; wait
cat >> ~/findings.txt <<'END'
secure the token crosses the provider in plain HTTP and its router can read it
END
on wh sed -i 's/^scheme=.*/scheme=https/; s/^port=.*/port=443/; s/^mode=.*/mode=batch/' /etc/shop/sync.conf
on wh shop-sync
