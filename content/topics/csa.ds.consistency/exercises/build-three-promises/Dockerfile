# The ticket seller's two cities (csa.ds.consistency's build): its database
# in Madrid, a copy in Singapore that follows it 85 ms away, an office
# beside each. The first two lines are the same in all of this topic's
# two-city labs, so Docker builds them once; the story ("tickets") is the
# third. No role has a setting of its own, so every commit waits as
# PostgreSQL's default does (until Singapore has stored it), and the
# booth's service file names no service.
FROM lab-base-ds
COPY scenery/ /usr/local/share/consistency/
RUN bash /usr/local/share/consistency/install tickets
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && /usr/local/lib/dslab/pair-build default \
 && netlab seal /etc/netlab/topology $(/usr/local/lib/dslab/pair-build --scenery)
