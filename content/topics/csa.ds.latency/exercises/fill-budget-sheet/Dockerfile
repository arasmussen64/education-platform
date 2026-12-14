# Fill in a budget sheet (csa.ds.latency's fill-in): another shop, measured
# and left as it is. The first two lines are the same in all of this
# topic's network labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/latency/
RUN bash /usr/local/share/latency/install
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY budget.truth /usr/local/lib/dslab/budget.truth
COPY --chown=learner:learner home/budget.txt /home/learner/budget.txt
RUN chmod 600 /usr/local/lib/dslab/budget.truth \
 && netlab enable \
 && systemctl enable shop-seed.service product-api@api1 \
 && netlab seal /etc/netlab/topology /usr/local/bin/product-api /usr/local/lib/dslab/shop-seed \
      /usr/local/lib/dslab/budget.truth /etc/netns/api1/shop/api.conf \
      /etc/netns/edge/nginx/nginx.conf /etc/netns/edge/nginx/sites-enabled/default \
      /etc/netns/replica/valkey/valkey.conf /etc/netns/primary/valkey/valkey.conf
