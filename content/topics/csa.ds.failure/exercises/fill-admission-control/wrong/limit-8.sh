# fails: stock-not-queued
# Eight lookups at a time from each API machine: sixteen offered to eight
# workers, so eight wait at the stock service's door.
for m in api1 api2; do
  on $m sed -i 's/zone stock ___;/zone stock 64k;/; s/___=___;/max_conns=8;/' /etc/nginx/nginx.conf
  sudo systemctl enable --now nginx@$m
done
