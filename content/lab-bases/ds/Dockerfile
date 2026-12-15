# The distributed-systems labs' shared base (Module 5 of the Cloud Solutions
# Architect track): the network base, with the servers whose behaviour the
# module shows failing on them. Every Module 5 lab that runs software starts
# "FROM lab-base-ds"; tools/labcheck.py builds lab-base-net first, then this.
# The module's paper labs use lab-base-paper instead. README.md, beside this
# file, is what an author reads before writing a lab. A machine with a clock
# of its own (chrony, libfaketime, chrony@ and clock-follow@) is the network
# base's clock kit.
FROM lab-base-net
ENV DEBIAN_FRONTEND=noninteractive

# Layer 1: Ubuntu 24.04's archive only. Databases (PostgreSQL 16 with
# pglogical, PgBouncer, psycopg2 for the scenery), a key-value store
# (Valkey, under eatmydata), consensus (etcd), messaging (NATS), application
# servers (Gunicorn with gevent, python3-redis), and load (hey, httperf).
# Every package's own service is switched off; plain-units (layer 3)
# replaces them. The
# package's own PostgreSQL cluster becomes the template each database
# machine copies, and the lab machine's own state folders are emptied, so
# a machine that doesn't run a service gets an empty folder, not a copy.
# On a machine's own socket, postgres needs no password ("on db1 psql -U
# postgres"): whoever is on a machine is its administrator already.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      postgresql-16 postgresql-16-pglogical pgbouncer python3-psycopg2 \
      valkey-server valkey-tools eatmydata \
      etcd-server etcd-client \
      nats-server \
      gunicorn python3-gevent python3-redis hey httperf \
 && rm -rf /var/lib/apt/lists/* \
 && systemctl disable postgresql pgbouncer valkey-server etcd nats-server \
 && mkdir -p /usr/local/share/dslab \
 && mv /var/lib/postgresql /usr/local/share/dslab/pg-template \
 && install -d -o postgres -g postgres -m 755 /var/lib/postgresql \
 && rm -rf /var/lib/etcd/* /var/lib/valkey/* \
 && install -d -m 755 /var/lib/nats /etc/etcd /etc/nats /etc/flagd \
 && printf "listen_addresses = '*'\nrecovery_init_sync_method = syncfs\nssl = off\n" > /etc/postgresql/16/main/conf.d/00-lab.conf \
 && chown postgres:postgres /etc/postgresql/16/main/conf.d/00-lab.conf \
 && sed -i 's/^local *all *postgres *peer$/local all postgres trust/' /etc/postgresql/16/main/pg_hba.conf

# Layer 2: the two programs from outside the archive, each pinned by version
# and SHA-256, the newest release at least two weeks old on 2026-12-13
# (README.md, "Pins"): the nats command-line tool and flagd. ca-certificates
# and unzip are needed only here and go again, so the lab machine's trust
# store is the network base's (a lab's own root, appended).
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates unzip \
 && curl -fsSLo /tmp/nats.zip https://github.com/nats-io/natscli/releases/download/v0.5.2/nats-0.5.2-linux-amd64.zip \
 && echo '9dddf92072bba154c11a08165718fb6ee42af1f25ce4f1bb284d2fc141abcff2  /tmp/nats.zip' | sha256sum -c - \
 && unzip -j /tmp/nats.zip '*/nats' -d /usr/local/bin \
 && curl -fsSLo /tmp/flagd.tar.gz https://github.com/open-feature/flagd/releases/download/flagd/v0.19.0/flagd_0.19.0_Linux_x86_64.tar.gz \
 && echo '63a8a6c7adcb026b76e11f76fdd5c2b9bae74a4df30cbee81c82dac02061df8c  /tmp/flagd.tar.gz' | sha256sum -c - \
 && tar -xzf /tmp/flagd.tar.gz -C /tmp ./flagd_linux_x86_64 && mv /tmp/flagd_linux_x86_64 /usr/local/bin/flagd \
 && chown root:root /usr/local/bin/nats /usr/local/bin/flagd && chmod 755 /usr/local/bin/nats /usr/local/bin/flagd \
 && rm /tmp/nats.zip /tmp/flagd.tar.gz \
 && apt-get purge -y --auto-remove ca-certificates unzip \
 && rm -rf /var/lib/apt/lists/*

# Layer 3: the base's own files. The services netlab learns (services.d),
# the per-machine units, the first-boot copy, the check helpers (dslib.sh)
# and ds-pg, which a lab's Dockerfile seeds databases with. Scenery shared
# by several labs (the shop API and the rest, README.md "Scenery") is added
# here by its owner topic's first writer, each program in scenery/<owner>/.
COPY services.d/ /usr/local/lib/netlab/services.d/
COPY units/ /etc/systemd/system/
COPY lib/ /usr/local/lib/dslab/
COPY bin/ /usr/local/bin/
RUN chmod 644 /usr/local/lib/netlab/services.d/* /etc/systemd/system/*@.service /etc/systemd/system/ds-firstboot.service \
      /usr/local/lib/dslab/dslib.sh \
 && chmod 755 /usr/local/lib/dslab/firstboot /usr/local/lib/dslab/pg-seed /usr/local/lib/dslab/plain-units \
      /usr/local/bin/ds-pg \
 && /usr/local/lib/dslab/plain-units \
 && printf 'ETCDCTL_API=3\n' >> /etc/environment \
 && systemctl enable ds-firstboot.service

# Layer 4: scenery, one folder for each owner topic (README.md, "Scenery").
# csa.ds.availability: the pair's app server and its unit, the probe, a
# copy of the paper base's av-check (tools/tests/test_module5_bases.py
# holds the two equal) and its checks' helpers.
COPY --chmod=755 scenery/availability/shop-app scenery/availability/avprobe scenery/availability/av-check /usr/local/bin/
COPY --chmod=644 scenery/availability/shop-app@.service /etc/systemd/system/
COPY --chmod=644 scenery/availability/availability.sh /usr/local/lib/dslab/
# csa.ds.concurrency: the shop's API (Gunicorn with the settings in a
# machine's /etc/shop/api.conf, which the lab machine needs a folder for),
# its unit, loadtest, db-watch, the nightly job, a copy of the paper base's
# sheet-check (tools/tests/test_module5_bases.py holds the two equal) and
# the labs' check helpers. Failure, capacity and caching reuse them.
COPY --chmod=755 scenery/concurrency/shop-api scenery/concurrency/loadtest scenery/concurrency/db-watch \
     scenery/concurrency/nightly-invoices scenery/concurrency/sheet-check /usr/local/bin/
COPY --chmod=644 scenery/concurrency/shop-api@.service /etc/systemd/system/
COPY --chmod=644 scenery/concurrency/shop_api.py /usr/local/share/dslab/
COPY --chmod=644 scenery/concurrency/concurrency.sh /usr/local/lib/dslab/
RUN install -d -m 755 /etc/shop
# csa.ds.failure, on the same program: the customers' apps (shoppers and
# its unit), the faults a dependency suffers (shop-fault, named by the
# machine it hits: stock-stutter, search-blip), shop-watch, shop-orders
# (orders placed more than once), and the chain
# labs' check helpers. shop_api.py's lookups (/stock/, /search/, /order/,
# /health) are the dependency.
COPY --chmod=755 scenery/concurrency/shoppers scenery/concurrency/shop-fault scenery/concurrency/shop-watch \
     scenery/concurrency/shop-orders /usr/local/bin/
COPY --chmod=644 scenery/concurrency/shoppers@.service /etc/systemd/system/
COPY --chmod=644 scenery/concurrency/failure.sh /usr/local/lib/dslab/
RUN for m in stock search; do for k in stutter blip; do ln -s shop-fault "/usr/local/bin/$m-$k"; done; done
# csa.ds.caching: the shop's catalog API (cache-aside on Valkey) and its unit,
# the app's traffic (app-load), shop-admin, the catalog's database and its
# checks' helpers (db-watch is concurrency's, above). The app's list of paths is made here with
# arithmetic: 8 requests in 10 go to 200 popular products, the rest spread
# over all 10,000. A lab seeds its db with "ds-pg sql db < .../catalog.sql".
COPY --chmod=755 scenery/caching/catalog scenery/caching/app-load scenery/caching/shop-admin /usr/local/bin/
COPY --chmod=644 scenery/caching/catalog@.service /etc/systemd/system/
COPY --chmod=644 scenery/caching/caching.sh /usr/local/lib/dslab/
RUN install -d -m 755 /usr/local/share/shop
COPY --chmod=644 scenery/caching/catalog.sql /usr/local/share/shop/
RUN awk 'BEGIN { for (i = 0; i < 10000; i++) printf "/product/%d%c", (i % 10 < 8) ? (i * 7) % 200 + 1 : (i * 7919) % 10000 + 1, 0 }' > /usr/local/share/shop/browse.uris \
 && chmod 644 /usr/local/share/shop/browse.uris
# csa.ds.capacity: inflight (how many requests the balancer holds, sampled
# from HAProxy's own count) and the fleet labs' check helpers. The fleet's
# servers are concurrency's shop API, unchanged.
COPY --chmod=755 scenery/capacity/inflight /usr/local/bin/
COPY --chmod=644 scenery/capacity/capacity.sh /usr/local/lib/dslab/
# csa.ds.messaging: the shop's worker (a NATS pull consumer: charges,
# refunds, emails or stock updates, by its /etc/shop/worker.conf), the card
# network's stand-in (shop-bank, with its ledger), the warehouse's stock
# service (shop-stock), their units and the labs' check helpers. Each lab
# runs "run mq nats" and enables the units it needs.
COPY --chmod=755 scenery/messaging/shop-worker scenery/messaging/shop-bank scenery/messaging/shop-stock \
     scenery/messaging/ledger /usr/local/bin/
COPY --chmod=644 scenery/messaging/shop-worker@.service scenery/messaging/shop-bank@.service \
     scenery/messaging/shop-stock@.service /etc/systemd/system/
COPY --chmod=644 scenery/messaging/messaging.sh /usr/local/lib/dslab/
# csa.ds.degradation: the parts a product page is built from (dep-svc, one
# program in five roles on svc: catalog, recs, reviews, auth, orders), the
# page builder behind nginx (shop-web), their units, the two fallback pieces
# the gateway may serve (/var/www is every machine's) and the labs' check
# helpers. flagd is the base's own (layer 2).
COPY --chmod=755 scenery/degradation/dep-svc scenery/degradation/shop-web /usr/local/bin/
COPY --chmod=644 scenery/degradation/dep@.service scenery/degradation/shop-web@.service /etc/systemd/system/
COPY --chmod=644 scenery/degradation/degradation.sh /usr/local/lib/dslab/
RUN install -d -m 755 /var/www/fallback
COPY --chmod=644 scenery/degradation/recs.html scenery/degradation/empty.html /var/www/fallback/
ENV ETCDCTL_API=3
CMD ["/sbin/init"]
