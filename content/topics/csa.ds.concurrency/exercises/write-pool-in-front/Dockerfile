# The shop's API straight at its database, and a pooler beside it that
# nothing uses yet (csa.ds.concurrency's write lab). The shop's API,
# loadtest, db-watch and the checks' helpers are the base's scenery.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY seed.sql /tmp/seed.sql
RUN printf 'URL=http://10.0.9.10:8000/order-db\n' > /etc/shop/loadtest.conf \
 && netlab enable \
 && printf 'host shop all 10.0.1.0/24 trust\n' >> /etc/netns/db/postgresql/16/main/pg_hba.conf \
 && ds-pg sql db < /tmp/seed.sql && rm /tmp/seed.sql \
 && chown -R postgres:postgres /etc/netns/api/pgbouncer \
 && systemctl enable shop-api@api \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /usr/local/bin/loadtest /etc/shop/loadtest.conf
