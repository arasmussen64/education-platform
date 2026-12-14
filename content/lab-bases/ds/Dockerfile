# The distributed-systems labs' shared base (Module 5 of the Cloud Solutions
# Architect track): the network base, with the servers whose behaviour the
# module shows failing on them. Every Module 5 lab that runs software starts
# "FROM lab-base-ds"; tools/labcheck.py builds lab-base-net first, then this.
# The module's paper labs use lab-base-paper instead. README.md, beside this
# file, is what an author reads before writing a lab.

# A stage of its own, thrown away afterwards, so the compiler never reaches
# the image: two small libraries a machine with a clock of its own preloads
# (c/faketime-noshm.c and c/daemon-timestamps.c say why).
FROM ubuntu:24.04 AS shims
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
 && apt-get install -y --no-install-recommends gcc libc6-dev \
 && rm -rf /var/lib/apt/lists/*
COPY c/ /src/
RUN gcc -O2 -Wall -Werror -fPIC -shared -o /src/faketime-noshm.so /src/faketime-noshm.c \
 && gcc -O2 -Wall -Werror -fPIC -shared -o /src/daemon-timestamps.so /src/daemon-timestamps.c

FROM lab-base-net
ENV DEBIAN_FRONTEND=noninteractive

# Layer 1: Ubuntu 24.04's archive only. Databases (PostgreSQL 16 with
# pglogical, PgBouncer, psycopg2 for the scenery), a key-value store
# (Valkey, under eatmydata), consensus (etcd), messaging (NATS), application
# servers (Gunicorn with gevent, python3-redis), load (hey, httperf), and
# clocks (chrony, only ever with -x; libfaketime). Every package's own
# service is switched off; plain-units (layer 3) replaces them. The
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
      chrony faketime \
 && rm -rf /var/lib/apt/lists/* \
 && systemctl disable postgresql pgbouncer valkey-server etcd nats-server chrony \
 && mkdir -p /usr/local/share/dslab \
 && mv /var/lib/postgresql /usr/local/share/dslab/pg-template \
 && install -d -o postgres -g postgres -m 755 /var/lib/postgresql \
 && rm -rf /var/lib/etcd/* /var/lib/valkey/* \
 && install -d -m 755 /var/lib/nats /etc/etcd /etc/nats /etc/flagd /etc/clock \
 && touch /etc/faketimerc \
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
# the per-machine units, the clock parts, the first-boot copy, the check
# helpers (dslib.sh) and ds-pg, which a lab's Dockerfile seeds databases
# with. Scenery shared by several labs (the shop API and the rest, README.md
# "Scenery") is added here by its owner topic's first writer, each program
# in scenery/<owner>/.
COPY --from=shims /src/faketime-noshm.so /src/daemon-timestamps.so /usr/local/lib/netlab/
COPY services.d/ /usr/local/lib/netlab/services.d/
COPY units/ /etc/systemd/system/
COPY lib/ /usr/local/lib/dslab/
COPY bin/ /usr/local/bin/
RUN chmod 644 /usr/local/lib/netlab/services.d/* /etc/systemd/system/*@.service /etc/systemd/system/machine-clocks.service /etc/systemd/system/ds-firstboot.service \
      /usr/local/lib/netlab/faketime-noshm.so /usr/local/lib/netlab/daemon-timestamps.so /usr/local/lib/dslab/dslib.sh \
 && chmod 755 /usr/local/lib/dslab/firstboot /usr/local/lib/dslab/pg-seed /usr/local/lib/dslab/machine-clock /usr/local/lib/dslab/plain-units \
      /usr/local/lib/dslab/chronyd-machine /usr/local/lib/dslab/clock-follow \
      /usr/local/bin/ds-pg \
 && mv /usr/local/lib/dslab/chronyd-machine /usr/local/lib/dslab/clock-follow /usr/local/lib/netlab/ \
 && /usr/local/lib/dslab/plain-units \
 && printf 'ETCDCTL_API=3\n' >> /etc/environment \
 && systemctl enable machine-clocks.service ds-firstboot.service
ENV ETCDCTL_API=3
CMD ["/sbin/init"]
