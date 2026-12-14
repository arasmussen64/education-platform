# fails: sheet-right
# The port that is refused at once, where nothing listens, not the one that is dropped on the way.
cat > ~/sheet.txt <<'END'
round_trip_ms 32.0
slow_calls_of_100 11
export_mbit 2.83
path_mtu 1380
closed_port 9000
cleartext yes
END
