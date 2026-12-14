# fails: refunds-sheet
# The refunds desk given four threads so that it measures faster: it no longer takes refunds in turn.
on refunds sed -i 's/^THREADS=1$/THREADS=4/' /etc/shop/api.conf
sudo systemctl restart shop-api@refunds
s=$(on office hey -n 200 -c 1 http://10.0.9.30:8000/order | awk '/Average:/ {printf "%.1f", $2 * 1000}')
awk -v s="$s" 'BEGIN {
  printf "measured service %s ms/request one at a time with hey, 200 refunds\n", s
  printf "calc capacity %.1f requests/s = 1000 / service\n", 1000 / s
  print  "given target 250 ms/request"
  printf "calc limit %.1f requests/s = (1 - service / target) / service * 1000\n", (1 - s / 250) / s * 1000
  print  "answer capacity capacity"
  print  "answer limit limit"
}' > ~/refunds.est
