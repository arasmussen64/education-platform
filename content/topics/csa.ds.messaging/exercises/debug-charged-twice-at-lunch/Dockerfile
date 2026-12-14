FROM lab-base-ds
# The shop's payments (csa.ds.messaging's scenery, in the base): checkout on
# shop, NATS on mq, three workers (shop-worker@pay1 to pay3) and the bank's
# stand-in (shop-bank@bank). The broker's stream and consumer and the
# workers' settings files are the learner's; the programs, the units, the
# story and the network are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY worker.conf /etc/shop/worker.conf
COPY --chmod=755 story.sh /usr/local/lib/lab/story.sh
COPY --chmod=644 lab-story.service /etc/systemd/system/
RUN netlab enable \
 && systemctl enable shop-bank@bank shop-worker@pay1 shop-worker@pay2 shop-worker@pay3 lab-story.service \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-worker /usr/local/bin/shop-bank /usr/local/bin/ledger \
      /usr/local/lib/lab/story.sh /etc/systemd/system/shop-worker@.service /etc/systemd/system/nats@.service \
      /etc/systemd/system/shop-bank@.service /etc/systemd/system/lab-story.service
