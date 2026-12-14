# The shop's basket store (csa.ds.partitioning): four Valkey nodes in
# cluster mode and the basket service on app. The first three lines are the
# same in the topic's three basket-store labs, so Docker builds them once;
# the story (example) is what the seed lays down at first boot.
FROM lab-base-ds
COPY scenery/ /usr/local/share/partitioning/
RUN bash /usr/local/share/partitioning/install
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN echo example > /usr/local/lib/dslab/baskets.story \
 && /usr/local/lib/dslab/baskets-check dump > /srv/old-store/baskets.tsv \
 && netlab enable \
 && systemctl enable shop-seed.service shop-baskets@app \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-baskets /usr/local/lib/shop/basketlib.py /usr/local/lib/dslab/baskets-check \
      /etc/netns/kv1/valkey/valkey.conf /etc/netns/kv2/valkey/valkey.conf /etc/netns/kv3/valkey/valkey.conf /etc/netns/kv4/valkey/valkey.conf /srv/old-store/baskets.tsv
