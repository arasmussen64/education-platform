# The shop's nightly job against its API (csa.ds.concurrency's fill-in). The
# shop's API and nightly-invoices are the base's scenery; the sheet is the
# learner's.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chown=learner:learner --chmod=644 speedup.est /home/learner/speedup.est
RUN netlab enable \
 && systemctl enable shop-api@api \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /usr/local/bin/nightly-invoices /usr/local/bin/sheet-check /etc/netns/api/shop/api.conf
