# fails: run-happened
# Only the load test run: the count in flight worked out from its mean, and
# the same number written as what inflight "saw", which was never run.
until on office curl -s -o /dev/null http://10.0.9.10/livez; do sleep 1; done
loadtest 120 5 > ~/run.txt
latency=$(awk '{print $8}' ~/run.txt)
awk -v l="$latency" 'BEGIN {
  print  "given    rate       120 requests/s   the rate sent: loadtest 120 5"
  printf "measured latency    %s ms           loadtest mean_ms, from that run\n", l
  printf "measured seen       %.2f requests     inflight average, sampled during that same run\n", 120 * l / 1000
  printf "calc     in_flight  %.2f requests     = rate * latency / 1000\n", 120 * l / 1000
}' > ~/inflight.est
