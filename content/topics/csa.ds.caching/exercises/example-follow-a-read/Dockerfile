FROM lab-base-ds
# The shop (csa.ds.caching's scenery, in the base): customers in the office,
# the edge (nginx), the catalog API on api, Valkey on cache, PostgreSQL on db.
# The edge's site file, the catalog's settings and Valkey's file are the
# learner's; the programs, the database and the network are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && printf 'host shop catalog 10.0.5.0/24 trust\n' >> /etc/netns/db/postgresql/16/main/pg_hba.conf \
 && ds-pg sql db < /usr/local/share/shop/catalog.sql \
 && systemctl enable catalog@api \
 && netlab seal /etc/netlab/topology /usr/local/bin/catalog /usr/local/bin/app-load /usr/local/bin/shop-admin \
      /usr/local/bin/db-watch /usr/local/share/shop/browse.uris /etc/systemd/system/catalog@.service \
      /etc/netns/db/postgresql/16/main/conf.d/lab.conf /etc/netns/db/postgresql/16/main/pg_hba.conf
