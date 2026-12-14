# fails: holds-in-a-stutter
# Admission control at the API machines, and nothing else: the apps, the
# edge and nginx still retry everything that is refused.
for m in api1 api2; do
  on $m perl -0pi -e 's/    upstream search \{\n.*?\n    \}/    upstream search {\n        zone search 64k;\n        server search.shop.test:8000 max_conns=4;\n    }/s' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
