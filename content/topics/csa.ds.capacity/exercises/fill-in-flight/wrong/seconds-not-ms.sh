# fails: sums-follow
# The time left in milliseconds: rate x latency with no / 1000, so the sum
# says requests while it gives a thousand times too many.
until on office curl -s -o /dev/null http://10.0.9.10/livez; do sleep 1; done
inflight 4 > ~/seen.txt & loadtest 120 5 > ~/run.txt; wait
latency=$(awk '{print $8}' ~/run.txt)
seen=$(awk '/^average/ {print $2}' ~/seen.txt)
awk -v l="$latency" -v s="$seen" 'BEGIN {
  print  "given    rate       120 requests/s   the rate sent: loadtest 120 5"
  printf "measured latency    %s ms           loadtest mean_ms, from that run\n", l
  printf "measured seen       %s requests     inflight average, sampled during that same run\n", s
  printf "calc     in_flight  %.2f requests     = rate * latency\n", 120 * l / 1000
}' > ~/inflight.est
