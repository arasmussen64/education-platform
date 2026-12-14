# The shop slow at lunch (csa.ds.concurrency's debug): the shop's API, its
# pooler and its database, with three faults seeded (the API holds 4 orders
# at once, it connects straight to the database, and the pool is 2). The
# shop's API, loadtest and the checks' helpers are the base's scenery.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY seed.sql /tmp/seed.sql
RUN printf 'URL=http://10.0.9.10:8000/order-db\n' > /etc/shop/loadtest.conf \
 && netlab enable \
 && printf 'host shop all 10.0.1.0/24 trust\n' >> /etc/netns/db/postgresql/16/main/pg_hba.conf \
 && ds-pg sql db < /tmp/seed.sql && rm /tmp/seed.sql \
 && chown -R postgres:postgres /etc/netns/app/pgbouncer \
 && systemctl enable shop-api@app \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /usr/local/bin/loadtest /etc/shop/loadtest.conf
