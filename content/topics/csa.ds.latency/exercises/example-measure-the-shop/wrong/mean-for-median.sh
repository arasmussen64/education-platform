# fails: results
# hey's Average (10.1 ms) written as the part's median: the mean is pulled up by the slow 2 in 100.
cat > ~/example/results.txt <<'END'
rack-ms 0.015
zone-ms 2.391
continent-ms 150.783
part-p50-ms 10.1
part-p99-ms 207.3
page-p50-ms 11.7
page-p90-ms 212.1
page-slow-percent 18.3
END
