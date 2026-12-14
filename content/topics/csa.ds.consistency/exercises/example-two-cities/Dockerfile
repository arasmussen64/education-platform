# The shop's two cities (csa.ds.consistency's worked example): its database
# in Lisbon, a copy in Sydney that follows it 150 ms away, an office beside
# each. The first two lines are the same in all of this topic's two-city
# labs, so Docker builds them once; the story ("shop") is the third.
FROM lab-base-ds
COPY scenery/ /usr/local/share/consistency/
RUN bash /usr/local/share/consistency/install shop
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && /usr/local/lib/dslab/pair-build local \
 && install -d -o learner -g learner -m 755 /home/learner/example \
 && netlab seal /etc/netlab/topology $(/usr/local/lib/dslab/pair-build --scenery)
