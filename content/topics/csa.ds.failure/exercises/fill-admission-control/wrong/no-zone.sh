# fails: stock-not-queued
# The limit without a zone: each of a machine's two nginx worker processes
# keeps its own count, so a machine can pass on twice the limit.
for m in api1 api2; do
  on $m sed -i '/zone stock ___;/d; s/___=___;/max_conns=2;/' /etc/nginx/nginx.conf
  sudo systemctl enable --now nginx@$m
done
