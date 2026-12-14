# "It worked in the office": the warehouse's nightly sync across a
# provider's slow link, on the Module 5 base (content/lab-bases/ds). The
# stock service moved from api to api2 last Tuesday; api keeps its
# programs, stopped, so a check can move the service back.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY scenery/stock-svc scenery/shop-sync /usr/local/bin/
COPY scenery/stock-svc@.service /etc/systemd/system/
COPY findings.txt /home/learner/findings.txt
RUN chmod 755 /usr/local/bin/stock-svc /usr/local/bin/shop-sync \
 && chmod 644 /etc/systemd/system/stock-svc@.service \
 && mkdir -p /etc/shop /etc/ssl/lab \
 && openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=stock.shop.test" \
      -addext "subjectAltName=DNS:stock.shop.test" -keyout /etc/ssl/lab/stock.key -out /etc/ssl/lab/stock.crt 2> /dev/null \
 && cat /etc/ssl/lab/stock.crt >> /etc/ssl/certs/ca-certificates.crt \
 && netlab enable \
 && systemctl enable stock-svc@api2 \
 && systemctl disable nginx@api \
 && chown learner:learner /home/learner/findings.txt \
 && netlab seal /etc/netlab/topology /usr/local/bin/stock-svc /usr/local/bin/shop-sync /etc/systemd/system/stock-svc@.service \
      /etc/netns/wh/shop/token /etc/netns/api/shop/svc-token /etc/netns/api2/shop/svc-token /etc/netns/dns/bind/db.shop.test \
      /etc/netns/api2/nginx/sites-enabled/default /etc/netns/api/nginx/sites-enabled/default
