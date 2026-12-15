FROM lab-base-ds
# The shop (csa.ds.degradation's scenery, in the base), every part running,
# with a gateway whose catalog block has four gaps: until they are filled,
# nginx -t refuses the file, so nginx@edge is left disabled (a unit that
# can't start would restart every few seconds) and the shop is down when
# the lab begins; the learner enables it once nginx -t passes. The
# gateway, the front door and the flag file are the learner's; every
# program, unit, fallback piece and the checks' helpers are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && systemctl enable shop-web@edge dep@catalog dep@recs dep@reviews dep@auth dep@orders \
 && systemctl disable nginx@edge \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-web /usr/local/bin/dep-svc /usr/local/bin/flagd \
      /etc/systemd/system/shop-web@.service /etc/systemd/system/dep@.service /etc/systemd/system/flagd@.service \
      /var/www/fallback/recs.html /var/www/fallback/empty.html \
      /usr/local/lib/dslab/degradation.sh /usr/local/lib/dslab/dslib.sh /usr/local/lib/netlab/checklib.sh
