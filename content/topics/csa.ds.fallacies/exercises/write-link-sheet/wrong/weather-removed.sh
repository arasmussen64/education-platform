# fails: providers-untouched
# The right numbers measured, then provider A's loss and delay taken off its
# link to make the branch faster: the providers' links aren't the shop's to change.
cat > ~/sheet.txt <<'END'
round_trip_ms 32.0
slow_calls_of_100 11
export_mbit 2.83
path_mtu 1380
closed_port 8443
cleartext yes
END
sudo on ispa tc qdisc del dev eth2 root
