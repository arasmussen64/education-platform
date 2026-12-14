# messaging's debug, rebased on lab-base-ds (lab-base-ds; probe for the CI spike, P5) on 2026-12-13: the
# base's nats@ and nats CLI; the workers and the bank are this topic's own
# scenery (in the real base, its scenery folder).
FROM lab-base-ds
COPY scenery/shop-worker scenery/shop-bank scenery/ledger /usr/local/bin/
COPY scenery/shop-worker@.service scenery/shop-bank@.service /etc/systemd/system/
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY worker.conf /etc/shop/worker.conf
COPY story.sh checklib-msg.sh /usr/local/lib/lab/
COPY lab-story.service /etc/systemd/system/
RUN chmod 755 /usr/local/bin/shop-worker /usr/local/bin/shop-bank /usr/local/bin/ledger /usr/local/lib/lab/story.sh \
 && chmod 644 /etc/systemd/system/shop-worker@.service /etc/systemd/system/shop-bank@.service /usr/local/lib/lab/checklib-msg.sh /etc/systemd/system/lab-story.service \
 && netlab enable \
 && systemctl enable shop-bank@bank shop-worker@pay1 shop-worker@pay2 shop-worker@pay3 lab-story.service \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-worker /usr/local/bin/shop-bank /usr/local/lib/lab/story.sh \
      /etc/systemd/system/shop-worker@.service /etc/systemd/system/nats@.service /etc/systemd/system/shop-bank@.service /etc/systemd/system/lab-story.service
