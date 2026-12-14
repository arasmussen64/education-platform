FROM lab-base-ds
# The pair (csa.ds.availability's scenery, in the base), with five faults
# seeded: shop-app@app2 not enabled (so not running after a boot); app2's
# server line without "check"; health checks every 10 s, out after 3; and
# a budget that writes the pair as "parallel" and leaves out the parcel
# store. The design sheet is the learner's to read, not to change.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chmod=644 design.md /home/learner/design.md
COPY --chown=learner:learner --chmod=644 budget.av /home/learner/budget.av
RUN netlab enable \
 && systemctl enable shop-app@app1 \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-app /usr/local/bin/avprobe /usr/local/bin/av-check /home/learner/design.md
