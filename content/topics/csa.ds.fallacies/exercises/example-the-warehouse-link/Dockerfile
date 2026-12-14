# The warehouse's link to the shop's stock service, on the Module 5 base
# (content/lab-bases/ds): seven machines, the provider's router among them.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY scenery/stock-svc scenery/shop-sync scenery/provider-weather scenery/lab-move-api /usr/local/bin/
COPY scenery/stock-svc@.service /etc/systemd/system/
# The stock service's certificate, for stock.shop.test, made once at build
# and trusted by every machine (the lab machine's trust store is theirs).
RUN chmod 755 /usr/local/bin/stock-svc /usr/local/bin/shop-sync /usr/local/bin/provider-weather /usr/local/bin/lab-move-api \
 && chmod 644 /etc/systemd/system/stock-svc@.service \
 && mkdir -p /etc/shop /etc/ssl/lab \
 && openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=stock.shop.test" \
      -addext "subjectAltName=DNS:stock.shop.test" -keyout /etc/ssl/lab/stock.key -out /etc/ssl/lab/stock.crt 2> /dev/null \
 && cat /etc/ssl/lab/stock.crt >> /etc/ssl/certs/ca-certificates.crt \
 && netlab enable \
 && systemctl enable stock-svc@api \
 && systemctl disable nginx@api2 \
 && install -d -o learner -g learner /home/learner/example \
 && install -o learner -g learner -m 644 /dev/null /home/learner/example/sheet.txt \
 && netlab seal /etc/netlab/topology /usr/local/bin/stock-svc /usr/local/bin/shop-sync /etc/netns/wh/shop/token
