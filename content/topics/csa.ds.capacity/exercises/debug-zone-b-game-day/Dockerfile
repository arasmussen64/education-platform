# The shop's fleet after the game day (csa.ds.capacity's debug): the
# balancer lb and nine API machines in three zones, a1, b1 and c1 running
# and in the balancer, the six others installed and switched off, and the
# colleague's plan. The shop's API, loadtest, inflight, sheet-check and the
# checks' helpers are the base's scenery. a1's settings are the model every
# server follows, so they and the program are sealed; the other servers'
# files are the learner's to put right.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chown=learner:learner brief.md plan.est /home/learner/
RUN printf 'URL=http://10.0.9.10/order\n' > /etc/shop/loadtest.conf \
 && netlab enable \
 && systemctl enable shop-api@a1 shop-api@b1 shop-api@c1 \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /etc/systemd/system/shop-api@.service /usr/local/bin/loadtest /etc/shop/loadtest.conf \
      /usr/local/bin/inflight /etc/netns/a1/shop/api.conf
