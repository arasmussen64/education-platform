# Measure the shop (csa.ds.latency's worked example): an edge near the
# customers, one API server across an ocean with the product page beside
# it, and three stores at three distances. The first two lines are the same
# in all of this topic's network labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/latency/
RUN bash /usr/local/share/latency/install
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY budget.truth /usr/local/lib/dslab/budget.truth
RUN chmod 600 /usr/local/lib/dslab/budget.truth \
 && install -d -o learner -g learner /home/learner/example \
 && netlab enable \
 && systemctl enable shop-seed.service product-api@api1 shop-page@api1 \
 && netlab seal /etc/netlab/topology /usr/local/bin/product-api /usr/local/bin/shop-page /usr/local/lib/dslab/shop-seed \
      /usr/local/lib/dslab/budget.truth /etc/netns/api1/shop/api.conf \
      /etc/netns/cache/valkey/valkey.conf /etc/netns/replica/valkey/valkey.conf /etc/netns/primary/valkey/valkey.conf
