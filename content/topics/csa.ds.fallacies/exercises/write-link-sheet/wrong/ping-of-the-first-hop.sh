# fails: sheet-right
# The round trip to the branch's own router, the first hop, not to the price service.
cat > ~/sheet.txt <<'END'
round_trip_ms 0.09
slow_calls_of_100 11
export_mbit 2.83
path_mtu 1380
closed_port 8443
cleartext yes
END
