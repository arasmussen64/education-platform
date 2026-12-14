# Three faults, three fixes. The edge retries only a connection that never
# reached an API machine (so never an order that may have been placed, and
# never a slow answer); nginx passes each request on once, and never an
# order a second time; and /ready answers from nginx itself, so a slow stock
# service can't take both API machines out at once.
# "on M sed -i 's/OLD/NEW/' FILE" changes a line of machine M's file in
# place, and "on M sed -i '/WORDS/,/}/c\TEXT' FILE" replaces the lines from
# one with WORDS to the next "}". In the lab you would make the same changes
# in nano ("on edge nano /etc/haproxy/haproxy.cfg").
on edge sed -i 's/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream error timeout non_idempotent;/proxy_next_upstream error timeout;/; s/proxy_next_upstream_tries 2;/proxy_next_upstream_tries 1;/' /etc/nginx/nginx.conf
  on $m sed -i '/location = \/ready {/,/}/c\        location = /ready { return 200 "ready\\n"; }' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
