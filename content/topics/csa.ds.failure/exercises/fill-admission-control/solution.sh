# The stock service has 4 workers, shared by 2 API machines: at most 2
# lookups at a time from each. The limit has to hold across each machine's
# two nginx worker processes, so the upstream lives in shared memory (a
# zone; 64k is plenty for one server). "on M sed -i 's/OLD/NEW/' FILE"
# changes a line of machine M's file in place; in the lab you would use
# nano ("on api1 nano /etc/nginx/nginx.conf").
for m in api1 api2; do
  on $m sed -i 's/zone stock ___;/zone stock 64k;/; s/___=___;/max_conns=2;/' /etc/nginx/nginx.conf
  sudo systemctl enable --now nginx@$m
done
