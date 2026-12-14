# fails: back-at-once
# One lookup at a time from each API machine: two of the four workers sit
# idle, and with the stutter over the shop still refuses half its lookups.
for m in api1 api2; do
  on $m sed -i 's/zone stock ___;/zone stock 64k;/; s/___=___;/max_conns=1;/' /etc/nginx/nginx.conf
  sudo systemctl enable --now nginx@$m
done
