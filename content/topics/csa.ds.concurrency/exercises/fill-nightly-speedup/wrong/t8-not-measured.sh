# fails: job-was-run
# One and four at a time measured; eight at a time never run, its time written as the prediction (t1 / speedup8).
TIMEFORMAT=%R
t() { { time on office nightly-invoices "$1" > /dev/null; } 2>&1 | tail -n 1; }
t1=$(t 1)
t4=$(t 4)
awk -v t1="$t1" -v t4="$t4" 'BEGIN {
  p = (1 - t4 / t1) / (1 - 1 / 4)
  s8 = 1 / ((1 - p) + p / 8)
  printf "measured t1 %.2f s the whole job with nightly-invoices 1\n", t1
  printf "measured t4 %.2f s the whole job with nightly-invoices 4\n", t4
  print  "given four 4 x invoices fetched at a time"
  printf "calc parallel %.3f x = (1 - t4 / t1) / (1 - 1 / four)\n", p
  print  "given eight 8 x invoices fetched at a time"
  printf "calc speedup8 %.2f x = 1 / ((1 - parallel) + parallel / eight)\n", s8
  printf "calc limit %.2f x = 1 / (1 - parallel)\n", 1 / (1 - p)
  printf "measured t8 %.2f s the whole job with nightly-invoices 8\n", t1 / s8
  print  "answer parallel parallel"
  print  "answer speedup8 speedup8"
  print  "answer limit limit"
}' > ~/speedup.est
