FROM lab-base-ds
# The pair (csa.ds.availability's scenery, in the base): the office, the
# balancer lb with its own configuration, and app1 and app2 running
# shop-app, app2 as a standby.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && systemctl enable shop-app@app1 shop-app@app2 \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-app /usr/local/bin/avprobe /usr/local/bin/av-check
