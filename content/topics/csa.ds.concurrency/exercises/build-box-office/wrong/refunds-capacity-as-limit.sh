# fails: refunds-sheet
# The refunds limit written as the flat-out capacity, where the queue never stops growing.
s=$(on office hey -n 200 -c 1 http://10.0.9.30:8000/order | awk '/Average:/ {printf "%.1f", $2 * 1000}')
awk -v s="$s" 'BEGIN {
  printf "measured service %s ms/request one at a time with hey, 200 refunds\n", s
  printf "calc capacity %.1f requests/s = 1000 / service\n", 1000 / s
  print  "answer capacity capacity"
  print  "answer limit capacity"
}' > ~/refunds.est
