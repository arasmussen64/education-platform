FROM lab-base-ds
# The pair (csa.ds.availability's scenery, in the base): the office, the
# balancer lb with its own configuration, and app1 and app2 running
# shop-app. The design sheet is the learner's to read, not to change; the
# budget is theirs to write.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chmod=644 design.md /home/learner/design.md
RUN netlab enable \
 && systemctl enable shop-app@app1 shop-app@app2 \
 && install -o learner -g learner -m 644 /dev/null /home/learner/budget.av \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-app /usr/local/bin/avprobe /usr/local/bin/av-check /home/learner/design.md
