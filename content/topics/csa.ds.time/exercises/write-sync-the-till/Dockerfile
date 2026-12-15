# Sync the till (csa.ds.time's write lab, a review lab): a new server whose
# hardware clock is 90 s fast, with no time sync set up, and the shop's four
# time servers. till has a clock of its own (the network base's clock kit:
# machines/till/faketimerc and the sealed clock/hwclock); so has time3,
# which is 2 s fast. The honest time servers run on the real clock. till's
# chrony@ is not enabled: there is no "run till chrony" line, and the
# learner enables it.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && install -d -o learner -g learner -m 755 /home/learner/till \
 && netlab seal /etc/netlab/topology /etc/netns/time*/chrony/chrony.conf /etc/netns/*/clock/hwclock /etc/netns/*/hosts
