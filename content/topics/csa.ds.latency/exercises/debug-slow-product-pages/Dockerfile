# The shop's slow product pages (csa.ds.latency's debug): an edge near the
# customers, three API servers across an ocean, and three stores at three
# distances. The first two lines are the same in all of this topic's
# network labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/latency/
RUN bash /usr/local/share/latency/install
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && systemctl enable shop-seed.service product-api@api1 product-api@api2 product-api@api3 \
 && netlab seal /etc/netlab/topology /usr/local/bin/product-api /usr/local/lib/dslab/shop-seed \
      /etc/netns/cache/valkey/valkey.conf /etc/netns/replica/valkey/valkey.conf /etc/netns/primary/valkey/valkey.conf
