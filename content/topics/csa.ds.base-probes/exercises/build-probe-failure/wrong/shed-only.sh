# fails: apps-retry-share
#!/bin/bash
set -e
for m in api1 api2; do
  sudo perl -0pi -e 's/    upstream stock \{\n.*?\n    \}/    upstream stock {\n        zone stock 64k;\n        server 10.0.3.30:8000 max_conns=4;\n    }/s' /etc/netns/$m/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
