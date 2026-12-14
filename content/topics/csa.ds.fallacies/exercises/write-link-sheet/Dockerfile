# The branch's link to a supplier's price service across two providers, on
# the Module 5 base (content/lab-bases/ds): six machines. The providers'
# delays, loss, rates, packet size and firewall are in the topology and
# ispa's nftables.conf, sealed: the learner measures them and changes none.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY scenery/stock-svc scenery/price-fetch /usr/local/bin/
COPY scenery/price-svc@.service /etc/systemd/system/
RUN chmod 755 /usr/local/bin/stock-svc /usr/local/bin/price-fetch \
 && chmod 644 /etc/systemd/system/price-svc@.service \
 && mkdir -p /etc/prices \
 && netlab enable \
 && systemctl enable price-svc@prices \
 && install -o learner -g learner -m 644 /dev/null /home/learner/sheet.txt \
 && netlab seal /etc/netlab/topology /etc/netns/ispa/nftables.conf /usr/local/bin/stock-svc /usr/local/bin/price-fetch \
      /etc/systemd/system/price-svc@.service /etc/netns/branch/prices/client.conf /etc/netns/branch/prices/key
