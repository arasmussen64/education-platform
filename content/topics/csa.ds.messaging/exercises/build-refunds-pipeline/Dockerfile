FROM lab-base-ds
# The shop's refunds (csa.ds.messaging's scenery, in the base): a till, NATS
# on mq with nothing set up, two workers (shop-worker@ref1 and ref2) and the
# bank's stand-in (shop-bank@bank). The broker's streams and consumer and the
# workers' settings file are the learner's; the programs, the units and the
# network are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY worker.conf /etc/shop/worker.conf
RUN netlab enable \
 && systemctl enable shop-bank@bank shop-worker@ref1 shop-worker@ref2 \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-worker /usr/local/bin/shop-bank /usr/local/bin/ledger \
      /etc/systemd/system/shop-worker@.service /etc/systemd/system/nats@.service /etc/systemd/system/shop-bank@.service
