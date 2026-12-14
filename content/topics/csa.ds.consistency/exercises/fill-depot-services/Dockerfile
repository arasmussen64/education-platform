# The depot's service file (csa.ds.consistency's fill-in): the worked
# example's pair, with sales already waiting for Sydney, and the depot's
# service file with four gaps. The first two lines are the same in all of
# this topic's two-city labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/consistency/
RUN bash /usr/local/share/consistency/install shop
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY settings.sql /tmp/settings.sql
RUN netlab enable \
 && /usr/local/lib/dslab/pair-build local /tmp/settings.sql \
 && rm /tmp/settings.sql \
 && netlab seal /etc/netlab/topology $(/usr/local/lib/dslab/pair-build --scenery)
