# fails: stock-not-queued
# Four lookups at a time from each API machine: eight offered to four
# workers, so four wait at the stock service's door.
for m in api1 api2; do
  on $m sed -i 's/zone stock ___;/zone stock 64k;/; s/___=___;/max_conns=4;/' /etc/nginx/nginx.conf
  sudo systemctl enable --now nginx@$m
done
