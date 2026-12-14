# fails: results
# The share of slow pages as n x p (10 x 2%): the shortcut overstates it.
cat > ~/example/results.txt <<'END'
rack-ms 0.015
zone-ms 2.391
continent-ms 150.783
part-p50-ms 5.8
part-p99-ms 207.3
page-p50-ms 11.7
page-p90-ms 212.1
page-slow-percent 20
END
