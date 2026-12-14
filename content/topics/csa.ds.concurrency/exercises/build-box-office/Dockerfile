# The theatre's box office (csa.ds.concurrency's build): the ticket API on
# front with a pooler it doesn't use yet, the refunds desk, and the seat
# database at PostgreSQL's default limit. The shop's API, loadtest,
# sheet-check and the checks' helpers are the base's scenery.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY seed.sql /tmp/seed.sql
RUN printf 'URL=http://10.0.9.10:8000/order-db\n' > /etc/shop/loadtest.conf \
 && netlab enable \
 && printf 'host tickets all 10.0.1.0/24 trust\n' >> /etc/netns/seats/postgresql/16/main/pg_hba.conf \
 && ds-pg sql seats < /tmp/seed.sql && rm /tmp/seed.sql \
 && chown -R postgres:postgres /etc/netns/front/pgbouncer /etc/netns/seats/postgresql \
 && systemctl enable shop-api@front shop-api@refunds \
 && install -o learner -g learner -m 644 /dev/null /home/learner/refunds.est \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /usr/local/bin/loadtest /etc/shop/loadtest.conf /etc/netns/refunds/shop/api.conf
