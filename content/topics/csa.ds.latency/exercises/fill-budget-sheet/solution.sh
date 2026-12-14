# Measure each hop: the smallest of a few pings is the path's own round trip
# (the first ping of each is slower: it waits for the neighbour lookup).
on office ping -c 4 -i 0.2 www.shop.test
on edge ping -c 4 -i 0.2 api1.shop.test
on api1 ping -c 4 -i 0.2 replica.shop.test
# How often each hop is crossed: the edge's log says connect=0.120, two round
# trips of 60 ms before every request (TCP and TLS, because the edge keeps no
# connection), and then the request itself: 3. Server-Timing says the three
# reads took about 12 ms (3 x 4) and the work 5.
on office curl -s -o /dev/null -D - https://www.shop.test/product/7
on office curl -s -o /dev/null -D - https://www.shop.test/product/8
on edge tail -n 2 /var/log/nginx/access.log
# The sheet: 30 x 1 + 60 x 3 + 4 x 3 + 5 = 227, within the target of 250.
# "cat > FILE <<'END' ... END" writes the lines between into FILE (in the
# lab you would type the numbers in with nano ~/budget.txt).
cat > ~/budget.txt <<'END'
target 250
hop office-edge rtt 30 trips 1
hop edge-api rtt 60 trips 3
hop api-store rtt 4 trips 3
work api 5
total 227
verdict keeps
END
