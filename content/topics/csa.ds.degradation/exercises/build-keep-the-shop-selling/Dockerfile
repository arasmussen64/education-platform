FROM lab-base-ds
# The shop (csa.ds.degradation's scenery, in the base): the parts on svc,
# shop-web behind nginx on edge, flagd on flags. The gateway, the front door
# and the flag file are the learner's; every program, unit, fallback piece
# and the checks' helpers are sealed. This afternoon the orders service is
# away (the payment partner's planned work): dep@orders is not enabled.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && systemctl enable shop-web@edge dep@catalog dep@recs dep@reviews dep@auth \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-web /usr/local/bin/dep-svc /usr/local/bin/flagd \
      /etc/systemd/system/shop-web@.service /etc/systemd/system/dep@.service /etc/systemd/system/flagd@.service \
      /var/www/fallback/recs.html /var/www/fallback/empty.html \
      /usr/local/lib/dslab/degradation.sh /usr/local/lib/dslab/dslib.sh /usr/local/lib/netlab/checklib.sh
