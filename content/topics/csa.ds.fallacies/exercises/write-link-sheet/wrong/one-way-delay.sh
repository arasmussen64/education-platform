# fails: sheet-right
# Provider A's delay read off its router: one way, on one link, of a path that comes back another way.
cat > ~/sheet.txt <<'END'
round_trip_ms 10
slow_calls_of_100 11
export_mbit 2.83
path_mtu 1380
closed_port 8443
cleartext yes
END
