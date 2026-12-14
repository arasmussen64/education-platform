# fails: sheet-reads
# Both measurements filled in from a run, and the last line's sum left as a
# gap.
until on office curl -s -o /dev/null http://10.0.9.10/livez; do sleep 1; done
inflight 4 > ~/seen.txt & loadtest 120 5 > ~/run.txt; wait
latency=$(awk '{print $8}' ~/run.txt)
seen=$(awk '/^average/ {print $2}' ~/seen.txt)
awk -v l="$latency" -v s="$seen" 'BEGIN {
  print  "given    rate       120 requests/s   the rate sent: loadtest 120 5"
  printf "measured latency    %s ms           loadtest mean_ms, from that run\n", l
  printf "measured seen       %s requests     inflight average, sampled during that same run\n", s
  print  "calc     in_flight  ___ requests     = ___"
}' > ~/inflight.est
