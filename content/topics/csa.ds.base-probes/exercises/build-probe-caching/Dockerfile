# caching's build (the shop's edge, catalog API, cache and database),
# rebased on lab-base-ds for the CI spike (P5): PostgreSQL, Valkey, hey and
# httperf come from the base, with its postgres@ and valkey@ units in place
# of the prototype's own; the catalog and its tools are this topic's
# scenery, in its own folder (scenery/).
FROM lab-base-ds
COPY scenery/catalog@.service /etc/systemd/system/
COPY scenery/catalog scenery/db-watch scenery/shop-admin scenery/app-load /usr/local/bin/
COPY scenery/checklib-cach.sh /usr/local/lib/lab/checklib-cach.sh
COPY scenery/browse.uris /usr/local/share/shop/browse.uris
COPY seed.sql /tmp/seed.sql
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN chmod 755 /usr/local/bin/catalog /usr/local/bin/db-watch /usr/local/bin/shop-admin /usr/local/bin/app-load \
 && chmod 644 /etc/systemd/system/catalog@.service /usr/local/lib/lab/checklib-cach.sh \
 && mkdir -p /etc/shop \
 && netlab enable \
 && printf 'host all postgres 127.0.0.1/32 trust\nhost shop catalog 10.0.5.0/24 trust\n' >> /etc/netns/db/postgresql/16/main/pg_hba.conf \
 && ds-pg sql db < /tmp/seed.sql && rm /tmp/seed.sql \
 && systemctl enable catalog@api \
 && netlab seal /etc/netlab/topology /usr/local/bin/catalog /usr/local/bin/db-watch /usr/local/bin/shop-admin /usr/local/bin/app-load
