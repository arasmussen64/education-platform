# The shop goes east (csa.ds.latency's build): a new edge in Singapore for
# the learner to set up, the API in Tokyo (two servers) and in Frankfurt
# (one), a replica in Tokyo and the primary store in Frankfurt. The first
# two lines are the same in all of this topic's network labs, so Docker
# builds them once. The edge's nginx is installed (its files copied by
# "run edge nginx") but not started at boot: that is the learner's.
FROM lab-base-ds
COPY scenery/ /usr/local/share/latency/
RUN bash /usr/local/share/latency/install
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY budget.truth /usr/local/lib/dslab/budget.truth
RUN chmod 600 /usr/local/lib/dslab/budget.truth \
 && install -o learner -g learner -m 644 /dev/null /home/learner/budget.txt \
 && netlab enable \
 && systemctl disable nginx@edge \
 && systemctl enable shop-seed.service product-api@api1 product-api@api2 product-api@apieu \
 && netlab seal /etc/netlab/topology /usr/local/bin/product-api /usr/local/lib/dslab/shop-seed \
      /usr/local/lib/dslab/budget.truth \
      /etc/netns/replica/valkey/valkey.conf /etc/netns/primary/valkey/valkey.conf
