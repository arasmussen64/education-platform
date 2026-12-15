# One run, measured two ways at once: inflight samples the balancer for 4
# seconds while loadtest sends 120 orders a second for 5. A learner reads
# mean_ms and the average off the screen and types them into the sheet;
# this script reads them with awk and fills the sheet with them.
until on office curl -s -o /dev/null http://10.0.9.10/livez; do sleep 1; done
inflight 4 > ~/seen.txt & loadtest 120 5 > ~/run.txt; wait
cat ~/run.txt ~/seen.txt
latency=$(awk '{print $8}' ~/run.txt)
seen=$(awk '/^average/ {print $2}' ~/seen.txt)
# In flight = arrivals a second x seconds each takes: 120 x latency / 1000
# (the 1000 turns milliseconds into seconds). About 7.
awk -v l="$latency" -v s="$seen" 'BEGIN {
  print  "# Little'"'"'s law at the balancer: one run of 120 orders a second, measured two"
  print  "# ways."
  print  "given    rate       120 requests/s   the rate sent: loadtest 120 5"
  printf "measured latency    %s ms           loadtest'"'"'s mean_ms, from that run\n", l
  printf "measured seen       %s requests     inflight'"'"'s average, sampled during that same run\n", s
  printf "calc     in_flight  %.2f requests     = rate * latency / 1000\n", 120 * l / 1000
}' > ~/inflight.est
sheet-check sums ~/inflight.est
sheet-check agree ~/inflight.est in_flight seen 30
