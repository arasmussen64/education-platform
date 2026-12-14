# fails: config-loads
# The limit filled in, the zone's size left as a gap: nginx refuses the
# file, and the old one keeps running.
for m in api1 api2; do
  on $m sed -i 's/___=___;/max_conns=4;/' /etc/nginx/nginx.conf
  sudo systemctl enable --now nginx@$m || true
done
