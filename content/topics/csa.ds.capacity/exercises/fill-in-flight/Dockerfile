# Little's law at the shop's balancer (csa.ds.capacity's fill-in): the
# balancer lb and three API machines, one in each zone. The shop's API,
# loadtest, inflight, sheet-check and the checks' helpers are the base's
# scenery, sealed.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chown=learner:learner inflight.est /home/learner/inflight.est
RUN printf 'URL=http://10.0.9.10/order\n' > /etc/shop/loadtest.conf \
 && netlab enable \
 && systemctl enable shop-api@a1 shop-api@b1 shop-api@c1 \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /etc/systemd/system/shop-api@.service /usr/local/bin/loadtest /etc/shop/loadtest.conf \
      /usr/local/bin/inflight /etc/netns/*/shop/api.conf
