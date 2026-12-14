FROM lab-base-ds
# The shop's emails (csa.ds.messaging's scenery, in the base): NATS on mq with
# nothing set up, two email workers (shop-worker@mail1 and mail2), and the
# learner's set-up script with four gaps. The script is the learner's; the
# programs, the units and the network are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY worker.conf /etc/shop/worker.conf
COPY --chown=learner:learner --chmod=755 emails.sh /home/learner/mq/emails.sh
RUN chown learner:learner /home/learner/mq && chmod 755 /home/learner/mq \
 && netlab enable \
 && systemctl enable shop-worker@mail1 shop-worker@mail2 \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-worker /etc/systemd/system/shop-worker@.service \
      /etc/systemd/system/nats@.service
