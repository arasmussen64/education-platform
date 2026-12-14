# fails: sheet-right
# Provider A's cap read off its router: the export comes back by provider B, whose cap is smaller.
cat > ~/sheet.txt <<'END'
round_trip_ms 32.0
slow_calls_of_100 11
export_mbit 8
path_mtu 1380
closed_port 8443
cleartext yes
END
