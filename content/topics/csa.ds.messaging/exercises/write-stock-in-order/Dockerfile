FROM lab-base-ds
# The warehouse's stock updates (csa.ds.messaging's scenery, in the base):
# NATS on mq, three stock workers (shop-worker@st1 to st3), each with its own
# settings file, and the stock service (shop-stock@stock). The broker's file,
# its streams and consumers and the workers' files are the learner's; the
# programs, the units, the story and the network are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chmod=755 story.sh /usr/local/lib/lab/story.sh
COPY --chmod=755 stock-burst /usr/local/bin/stock-burst
COPY --chmod=644 lab-story.service /etc/systemd/system/
RUN netlab enable \
 && systemctl enable shop-stock@stock shop-worker@st1 shop-worker@st2 shop-worker@st3 lab-story.service \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-worker /usr/local/bin/shop-stock /usr/local/bin/stock-burst \
      /usr/local/lib/lab/story.sh /etc/systemd/system/shop-worker@.service /etc/systemd/system/nats@.service \
      /etc/systemd/system/shop-stock@.service /etc/systemd/system/lab-story.service
