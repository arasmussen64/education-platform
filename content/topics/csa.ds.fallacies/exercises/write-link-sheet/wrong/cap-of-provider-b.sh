# fails: sheet-right
# Provider B's cap read off its router, the right router for the way back,
# but a setting all the same: the export really gets less than the cap.
cat > ~/sheet.txt <<'END'
round_trip_ms 32.0
slow_calls_of_100 11
export_mbit 3
path_mtu 1380
closed_port 8443
cleartext yes
END
