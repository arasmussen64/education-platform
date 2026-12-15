# The distributed-systems lab base

Every Module 5 lab of the Cloud Solutions Architect track that runs software (latency, concurrency, consistency, replication, consensus, time, partitioning, caching, messaging, failure, degradation, capacity, and the software half of availability and fallacies) starts `FROM lab-base-ds`. This folder is that image. It starts `FROM lab-base-net` itself, so a Module 5 lab's machines are the network base's machines, and everything in [the network base's README](../net/README.md) holds here: read that first. `tools/labcheck.py` builds `lab-base-net`, then `lab-base-ds`, then the lab ([ADR-0018](../../../docs/decisions/0018-lab-checker-local-mode.md), fourth amendment). The module's paper labs, whose proof is a file the learner writes, use [`lab-base-paper`](../paper/README.md) instead; a lab never needs both.

The plan behind it is [docs/plans/cloud-module-5/MODULE-5-BRIEF.md](../../../docs/plans/cloud-module-5/MODULE-5-BRIEF.md), section 4.2, which amends the base design beside it, [`lab-base-ds.md`](../../../docs/plans/cloud-module-5/lab-base-ds.md) (where they differ, the plan wins). Where a line below says "tried", it ran in Docker on the owner's PC on 2026-12-13 (Docker Desktop 29.10.1, 8 CPUs, 15.5 GiB); the last sections say what was tried and what was not.

## What's in the image

| Layer | What | Notes |
| --- | --- | --- |
| 0 | `FROM lab-base-net` | The network base, unchanged; it brings the clock kit (chrony, libfaketime, both preloads, `chrony@`, `clock-follow@`, `machine-clocks.service`: "Clocks", below). |
| 1 | Ubuntu 24.04's packages (below); every package's own service switched off; the package's PostgreSQL cluster moved aside as the template each database machine copies | One `apt` transaction. |
| 2 | The two programs from outside the archive, each pinned by version and SHA-256 (below) | `ca-certificates` and `unzip` come and go in the same `RUN`, so the lab machine's trust store stays the network base's (no public roots; a lab appends its own root to `/etc/ssl/certs/ca-certificates.crt`). |
| 3 | The base's own files: `services.d/ds.sh`, the units, `ds-firstboot`, `dslib.sh`, `ds-pg`, `plain-units` | Kilobytes. |

**The packages,** as `dpkg-query` reads them in the built image; each licence is the package's own `/usr/share/doc/PACKAGE/copyright` (read in the base designer's image on 2026-12-13; PgBouncer's and psycopg2's read by eye):

| Package | Version | Licence | Installed | For |
| --- | --- | --- | --- | --- |
| `postgresql-16`, `postgresql-client-16` (`psql`, `pgbench`, `pg_basebackup`) | 16.16-0ubuntu0.24.04.1 | PostgreSQL | 44.5 MB + 4.3 MB | consistency, replication, time, partitioning, caching, failure, concurrency |
| `libllvm17t64` | 1:17.0.6-9ubuntu1 | Apache-2.0 with LLVM exceptions, parts MIT (read in this image) | 120.8 MB | nothing: a hard dependency of `postgresql-16`, kept (removing it leaves an unsupported package state) |
| `postgresql-16-pglogical` | 2.4.4-1ubuntu0.1 | PostgreSQL | 1.1 MB | time (two clocks, two writers) |
| `pgbouncer` | 1.22.0-1build4 | ISC (its permission notice; the file has no `License:` line) | 0.5 MB | concurrency |
| `python3-psycopg2` | 2.9.9-1build1 | LGPL-3+ with the OpenSSL exception | 0.5 MB | scenery that talks to PostgreSQL |
| `valkey-server`, `valkey-tools` | 7.2.14+dfsg1-0ubuntu0.1 | BSD-3-clause | 0.2 MB + 6.8 MB | latency, consensus, partitioning, caching |
| `eatmydata` | 131-1ubuntu1 | GPL-3+ | 0.02 MB | Valkey's unit (below) |
| `etcd-server`, `etcd-client` | 3.4.30-1ubuntu0.24.04.3 | Apache-2.0 | 24.7 MB + 17.3 MB | consensus |
| `nats-server` | 2.10.7-1ubuntu0.3 | Apache-2.0 | 12.9 MB | messaging |
| `gunicorn`, `python3-gunicorn` | 20.1.0-6ubuntu0.1 | MIT | 0.3 MB | the shop API (concurrency, failure, capacity) |
| `python3-gevent` | 24.2.1-0.1ubuntu2 | MIT | 3.4 MB | concurrency |
| `python3-redis` | 4.3.4-3 | Expat (MIT) | 1.1 MB | caching's scenery |
| `hey` | 0.1.4-2ubuntu0.24.04.3 | Apache-2.0 | 6.9 MB | latency, concurrency, caching, capacity |
| `httperf` | 0.9.0-9build3 | GPL-2+ with an OpenSSL exception | 0.1 MB | concurrency, caching, capacity |

Left out, each with its reason in the base design (section 2.1): `apache2-utils`, `wrk`, `strace`, `jq`, RabbitMQ, ZooKeeper, Patroni, keepalived, Cassandra, Garage, Envoy. `vegeta`, `oha`, `k6` and `fortio` are not in the archive.

## Pins

Module 4's rule (ADR-0018's fourth amendment): the newest release at least two weeks old on the day the base is built, fetched over HTTPS by exact version and checked against a SHA-256 written in the `Dockerfile`, which stops the build if it differs. Read from GitHub's release API on 2026-12-13, where each asset carries its `digest`; the flagd archive was also downloaded and hashed by the base designer, and matched.

| Program | Version (released) | Licence | URL | SHA-256 | Size |
| --- | --- | --- | --- | --- | --- |
| the `nats` command-line tool | v0.5.2 (2026-11-18; none newer) | Apache-2.0 | `https://github.com/nats-io/natscli/releases/download/v0.5.2/nats-0.5.2-linux-amd64.zip` | `9dddf92072bba154c11a08165718fb6ee42af1f25ce4f1bb284d2fc141abcff2` | 10.3 MB download, 27.8 MB in `/usr/local/bin/nats` |
| flagd | flagd/v0.19.0 (2026-11-17; `flagd/v0.15.8` the same day is an older line) | Apache-2.0 | `https://github.com/open-feature/flagd/releases/download/flagd/v0.19.0/flagd_0.19.0_Linux_x86_64.tar.gz` | `63a8a6c7adcb026b76e11f76fdd5c2b9bae74a4df30cbee81c82dac02061df8c` | 49.0 MB download, 120.8 MB in `/usr/local/bin/flagd` |

The base is built for amd64, as every other base is. The arm64 assets' digests, recorded for the day a base is built on arm64 and never downloaded: `nats-0.5.2-linux-arm64.zip` `7ecb342d66e67eb236d634cd8e9741ab69c53063dc0020e7e4cde05669533404`, `flagd_0.19.0_Linux_arm64.tar.gz` `cdb0afdcd3f8fe0dc37861bc6a14509933af7c33ab859c26ee670c7fd76e7e88`. The flagd archive holds `./flagd_linux_x86_64`, not `flagd`, and its files belong to uid 1001, which is `learner` in the image, so the `Dockerfile` gives both binaries to root.

**flagd is in the base, not degradation's own layer** (the plan, 4.2, question 2): one download per learner and shard, and disk is not the scarce thing. Move the pins only on purpose: change the version and the checksum in the `Dockerfile` and here (`tools/tests/test_module5_bases.py` holds the two together), and read one full Labs run.

## The services, and how a lab uses each

A lab's topology says which machine runs what, one `run` line each; `netlab enable` (in the lab's `Dockerfile`) copies the package's files into that machine's own `/etc` around the lab's own (the lab's win) and enables `NAME@MACHINE`. The words are this base's `services.d/ds.sh`, read by the network base's `netlab` and `lab-enter` (its service registry): a machine's settings are at the program's **real path** inside it, its data its own `/var/lib/<program>`, its log `journalctl -u NAME@M`.

| Topology line | Unit | Its files, inside the machine | Counts as started when | Notes |
| --- | --- | --- | --- | --- |
| `run db1 postgres` | `postgres@db1` | `/etc/postgresql/16/main/` (with `conf.d/`), `/var/lib/postgresql/16/main` | PostgreSQL says it accepts connections (`Type=notify`) | A cluster of its own, copied from the template at `netlab enable`, named after the machine (`cluster_name`, shown in `ps` and a standby's `pg_stat_wal_receiver`). A fast shutdown on stop (`SIGINT`). |
| `run pool pgbouncer` | `pgbouncer@pool` | `/etc/pgbouncer/pgbouncer.ini` | at once | `systemctl reload` is a HUP: it reads the file again (a pool size, say). A lab's ini sets `unix_socket_dir =` empty and no `logfile` or `pidfile`, so it logs to the journal. |
| `run kv valkey` | `valkey@kv` | `/etc/valkey/valkey.conf`, `/var/lib/valkey` | Valkey says it is ready (`Type=notify`) | The data folder is given on the command line whatever the file says, and the log goes to the journal. Under `eatmydata`: a cluster rebalance took 9 minutes without it and 7 s with it, and no Module 5 lab teaches Valkey's own durability. |
| `run e1 etcd` | `etcd@e1` | `/etc/etcd/etcd.conf.yml`, `/var/lib/etcd` | at once | A member that can't find a quorum never says ready, and a boot must not wait for one. Run under `runuser`, so its lines carry `etcd@e1[pid]` and read as etcd 3.4's own text (`embed: heartbeat = 100ms`), which checks read. `ETCDCTL_API=3` everywhere. |
| `run mq nats` | `nats@mq` | `/etc/nats/nats.conf`, `/var/lib/nats` (the file's `store_dir`) | it listens, on whatever port its file gives (up to 10 s) | `nats_on M ...` in `dslib.sh` runs the `nats` tool on a machine. |
| `run flags flagd` | `flagd@flags` | `/etc/flagd/flags.json` | at once | flagd notices when the file changes. `HOME=/root` is set: without it flagd stops at once. |
| `run ams chrony` | `chrony@ams` (and `clock-follow@ams`) | `/etc/chrony/chrony.conf`, `/var/lib/chrony` | at once | The network base's word. A time server and a machine's time sync are one program; what differs is the file. Always `chronyd -x`, written in `chronyd-machine`, never in a lab's file. See "Clocks". |

**Rules for a lab's files:** a lab's own file for a program replaces the package's whole file, so it says everything it relies on (`bind 0.0.0.0` and `protected-mode no` for a Valkey that other machines reach; the unit gives only `--dir` and the log). A lab that wants the learner to start a service themselves leaves the `run` line out and gives the machine its file; `lab-enter` still gives every machine its own state folders. The packages' own units (`postgresql`, `postgresql@`, `valkey-server`, `etcd`, `nats-server`, `pgbouncer`) never start their daemon on the lab machine and say what to type instead (`plain-units`, as on the network base, whose own `plain-units` does `chrony` and `chronyd`: for chrony it is more than a courtesy, since its own unit would set the real clock).

### PostgreSQL: the template and `ds-pg`

At image build the package's own cluster becomes `/usr/local/share/dslab/pg-template`, and the lab machine's `/var/lib/postgresql` is left empty, so a machine that doesn't run PostgreSQL gets an empty folder, not a 39 MB copy. Every database machine's template holds `conf.d/00-lab.conf` (`listen_addresses = '*'`, `recovery_init_sync_method = syncfs`, `ssl = off`) and `pg_hba.conf` trusting `postgres` on the machine's own socket, so `on db1 psql -U postgres` works: whoever is on a machine is its administrator already (the plan, 4.2, question 7: kept; Module 5 teaches no database TLS or authentication, and a lab that wants either sets it). Everything else is the lab's: its `conf.d/` files and its `pg_hba.conf` lines.

`ds-pg`, for a lab's `Dockerfile`, after `netlab enable`:

```bash
ds-pg sql db1 [DATABASE] < /tmp/seed.sql   # SQL in db1's cluster at build: roles, a database, rows
ds-pg standby db2 db1                      # db2's data becomes a copy of db1's, with standby.signal
ds-pg blank db3                            # an empty data folder: a standby to build from nothing
```

`ds-pg sql` starts PostgreSQL by itself on the machine's own data and configuration, on a socket only it uses (an image build has no network), and stops it again. A standby's own `primary_conninfo` is the lab's (a `conf.d/` file). A machine made blank has no cluster to start: leave its `run` line out until the learner has built it (`pg_basebackup`, then `systemctl enable --now postgres@db3`), or its unit restarts every 2 s and shows `activating` (tried; the boot still ended `running`).

### The first boot

Docker's overlay filesystem can't rename a folder that is in the image (`Invalid cross-device link`), and PostgreSQL renames one to drop a replication slot, etcd and Valkey to swap a snapshot. So `ds-firstboot.service`, before `netlab.service`, copies every machine's state tree once at the container's first boot, and marks it done in `/var/lib/netlab/firstboot-done`; the restart trial skips it (tried: `inactive` after `docker restart`, the database, the etcd key and Valkey as before).

### Clocks

The clock kit is the network base's (its README, ["A machine with a clock of its own"](../net/README.md#a-machine-with-a-clock-of-its-own)): chrony 4.5 and libfaketime 0.9.10 from Ubuntu's archive (both GPL-2), `faketime-noshm.so` and `daemon-timestamps.so`, `machine-clock`, `machine-clocks.service`, and one `chrony@` with `chronyd-machine` and `clock-follow@`, the same for this base and the identity base. A machine with a clock of its own has `machines/M/faketimerc` and `machines/M/clock/hwclock` (sealed scenery), and `run M chrony` with a `chrony.conf` naming its servers. `machine-clocks.service` sets each such clock from its hardware clock at every boot; `chronyd-machine` adds `daemon-timestamps.so` there (chronyd then stamps packets with the machine's clock, not the kernel's); `clock-follow@M` applies the correction `chronyd -x` works out. On any other machine `clock-follow@` is skipped by its condition and `chrony@` runs `chronyd -x -d -f /etc/chrony/chrony.conf` and nothing else, the identity labs' time server. Honest time servers never run on libfaketime (the time brief's L8). Python that sleeps must not run on a machine with its own clock (the identity base's finding).

**One kit, in the network base** since the plan's PR N2 (4.1): before it, this base and the identity base each carried a copy. `tools/tests/test_module5_bases.py` checks that neither keeps one, and that `chrony@` on a time server runs the identity base's old command.

## Check helpers: `dslib.sh`

A check starts with `. /usr/local/lib/dslab/dslib.sh`, which loads the network base's `checklib.sh` first (`on`, `wait_for`, `json`, `intact` and the rest). Each helper asks the real system; none changes what the learner made. What is here is what two or more topics need; a topic's own helpers go in `/usr/local/lib/dslab/<topic>.sh` beside it, and move here when a second topic needs them.

| Helper | Does | Tried |
| --- | --- | --- |
| `wait_until TRIES CMD...` | tries every half second, TRIES times | yes |
| `newid [PREFIX]` | a value no run has used, in hex (never starts with `-`) | yes |
| `cursor`, `journal_since CURSOR UNIT...` | journal lines after a mark (`--since` counts the same second twice) | yes |
| `requests_by_second UNIT CURSOR` | requests a second from an access log (`caller method path status ms`), by the journal's own timestamps | yes, on 25 lines from a stand-in unit (the shop API is not in the base yet) |
| `running UNIT` | active now **and** enabled | yes |
| `with_scenery_stopped UNIT [UNIT...] -- CMD` | stops scenery services, runs CMD, starts them again in an `EXIT` trap and waits until each is active (several units in one call: a second call in the same shell would replace the first one's trap) | yes: the service is back once the check's shell exits (not before: the trap is the shell's); three workers at once in messaging's labs, 2026-12-14 |
| `tool_intact PATH SHA256` | a file is the one the lab shipped, by Python's `hashlib` (not a `sha256sum` a learner could replace) | yes |
| `pg M [-d DB] SQL`, `pg_ready M` | one bare answer as `postgres` on the machine's own socket | yes |
| `mended PRIMARY STANDBY...` | after a cut is restored, waits up to 20 s until every standby has flushed the primary's position | yes: after cuts of 2, 5 and 10 s it returned in 1.3, 1.9 and 3.6 s; after a cut of about 20 s it took 20.4 s, at its limit (TCP backs off while the path is dead), so a check keeps its cuts to seconds |
| `vk M ARGS...` | `valkey-cli` on M, 3 s at most | yes |
| `etcd_state M`, `etcd_leaders M...`, `etcd_healthy M...` | a member about itself; who leads; all healthy | yes (one member) |
| `nats_on M ARGS...` | the `nats` tool on M | yes |
| `pct P FILE`, `netem_as_built` | nearest-rank percentile; every delay and loss as the topology built it | not run here |
| `clock_offset M`, `chrony_synced M` | a machine's clock offset; chronyd synchronised | by the base designer, in the smoke lab |

## Rules for checks and labs on the base

The plan's section 3.3 holds; these are the parts that touch the base.

- **Every check stands alone.** It may be the first command after boot, so it waits for what it needs itself (`wait_until`), and gives up after at most 20 s, saying what it saw. No check waits out a failure.
- **A partition is `netlab link M IF cut`** (both ways, undone by `restore`); a pulled cable `down`/`up` (now safe: the machine's routes come back); a machine that dies `netlab power M off|on`. A check that uses one comes last, restores in an `EXIT` trap and has its own `timeout:`. A check that cuts twice waits for `mended` between the cuts.
- **A check may stop a scenery service** through `with_scenery_stopped`: last among the checks that need it, restored in an `EXIT` trap, with its own `timeout:`. It never touches what the learner made.
- **Count at scenery the learner doesn't configure** (a broker's own counters, a database's statistics, a journal of a unit the learner doesn't set up), never at a log the learner's configuration can switch off. A cache's copies survive a restart, so a check never reuses a key.
- **An edge's copies survive a restart:** nginx keeps its cache in the machine's `/var/lib/nginx`, which the restart trial keeps, as Valkey keeps nothing when its file says `save ""`. A check that needs a page the edge has never had picks a key no earlier check used (`pick` in `caching.sh` keeps the list in `/var/lib/lab-checks/`).
- **Scenery answers in one piece and sets `TCP_NODELAY`:** a two-piece answer cost a third crossing (latency's fact 27).
- **Seed databases with `ds-pg`** after `netlab enable`; never start a daemon in a `Dockerfile` some other way.
- **A lab's own measuring tool is root's, mode 700 and sealed**; a seed script removes itself after first boot. The learner has `sudo` here, so checks read what the system did, never a file the learner writes.
- **The restart trial is a hard kill** on every base (`docker restart` sends SIGTERM, which systemd ignores, then SIGKILL); every unit here survives it.
- **Each database machine adds about 40 MB** to a lab's image (its cluster).

The decisions the plan took on the base design's questions (section 4.2): flagd in the base; scenery in the base by the rule below; checks that stop scenery accepted (ADR-0018's fifth amendment, item 5); `ssl = off` and `local all postgres trust` kept; LLVM kept; etcd 3.4.30 from the archive, not a pinned 3.5 (each lesson says which behaviours are 3.4's: no pre-vote by default, its log format); the access log `%(h)s %(m)s %(U)s %(s)s %(M)s` (caller first), counted with `requests_by_second`; NATS, not RabbitMQ.

A lab's folder and `Dockerfile`:

```dockerfile
FROM lab-base-ds
COPY topology /etc/netlab/topology          # with "run db1 postgres" and "name 10.0.1.11 db1.shop.test"
COPY machines/ /etc/netns/                  # each machine's own /etc files: machines/db1/postgresql/16/main/conf.d/role.conf
COPY seed.sql /tmp/seed.sql
RUN netlab enable \
 && printf 'host shop shop 10.0.0.0/8 trust\n' >> /etc/netns/db1/postgresql/16/main/pg_hba.conf \
 && ds-pg sql db1 < /tmp/seed.sql \
 && ds-pg standby db2 db1 \
 && netlab seal /etc/netlab/topology /etc/netns/db1/postgresql/16/main/conf.d/role.conf
```

Host names end in `.test` (`shop.test`, `db1.shop.test`); a `name ADDRESS NAME...` line puts a name in every machine's own `hosts`.

## Scenery

A scenery program, one the learner runs against but never writes, lives in the base when two or more topics use it, or when one topic's several labs would otherwise each copy it. Each goes in `scenery/<owner>/` with its unit, sealed by the labs that use it, and none of them is the learner's to read. Each is written into the base by its owner topic's first writer, from the prototype named (the plan, 4.2, question 5), with its test or a line here, and installed by the `Dockerfile`'s last layer. **In the base so far:** availability's, in `scenery/availability/`: `shop-app` and `shop-app@.service` (one of a pair of app servers on port 8080: `/` and `/livez`, an `X-Served-By` header, its own counts of health checks and of users' requests in the machine's `/run/shop/`, and a `hiccup` switch that fails one check in four), `avprobe` (the probe), a copy of the paper base's `av-check` (`tools/tests/test_module5_bases.py` holds the two equal) and the pair labs' check helpers, `/usr/local/lib/dslab/availability.sh`. And concurrency's, in `scenery/concurrency/` (tried in its five labs, 2026-12-14):

Caching's, in `scenery/caching/`: the shop's **catalog** and `catalog@.service` (a product API on port 8000 that does cache-aside on Valkey, with its TTL, jitter and invalidation as four settings in the machine's `/etc/shop/catalog.conf`; it counts what it was asked and what the database answered, per product, at `/admin/stats`, writes a journal line for every query and cache error with no rate limit, and is `Type=notify`, so a restart returns once it listens), `app-load` (the mobile app's traffic, `httperf` over 10,000 paths the `Dockerfile` makes with arithmetic: 8 requests in 10 to 200 popular products), `shop-admin` (a price change, the nightly warm-up), the database's seed (`/usr/local/share/shop/catalog.sql`, loaded with `ds-pg sql db`) and the labs' check helpers, `/usr/local/lib/dslab/caching.sh`. The catalog signs in as the role `shop`, so concurrency's `db-watch` watches it with no setting; each catalog query opens its own connection and shows there as about two commits (10 queries, 20 to 22). The catalog's unit expects its machines to be called `api`, `cache` (Valkey) and `db` (PostgreSQL) at 10.0.5.20, .30 and .40; a lab that uses other names or addresses sets `CACHE_HOST` and `DB_HOST` in the catalog's file.

- **`shop-api` and `shop-api@.service`:** the shop's API, Gunicorn 20.1.0 running `/usr/local/share/dslab/shop_api.py` on port 8000 of the machine, with the settings in that machine's `/etc/shop/api.conf`, a shell-style file (`WORKERS`, `THREADS`, `WORKER_CLASS`, `BACKLOG`, and the program's `SHOP_*`). Its paths: `/order` (an exponential wait, mean `SHOP_MEAN_MS`), `/wait/MS`, `/order-db` (a connection to `SHOP_DSN` opened at the start and held while it waits `SHOP_WORK_MS`, then one `pg_sleep` query of `SHOP_DB_MS`; a refused connection is a 503 with the database's or pooler's own words), `/report` (computes) and `/livez`. One access-log line a request in the journal, `caller method path status ms`, with no rate limit. The lab machine has an empty `/etc/shop` for the machines' own folders to lie over. A lab enables `shop-api@M` in its `Dockerfile`; there is no `run` word for it. A threaded worker (`gthread`, or `THREADS` above 1) takes a connection only when a thread is free (Gunicorn's `worker_connections` set to `THREADS`), so a request waiting for a thread waits in the listen queue, where `ss -ltn` shows it; with Gunicorn's own default of 1000 it would be taken in and queue inside the process with `Recv-Q` at 0 (found by concurrency's review, 2026-12-14). An event loop (`gevent`) keeps 2000. A lab's settings file holds `SHOP_WORK_MS` and `SHOP_DB_MS`, which the learner can edit: a check that relies on them reads the running API's `/proc/PID/environ`.
- **`loadtest RATE SECONDS [URL]`:** Poisson arrivals from the office through `httperf --hog`, each giving up after 5 s; prints `sent N ok N failed N mean_ms X (refused N, gave up N)`. The URL is the lab's `/etc/shop/loadtest.conf` (`URL=...`) unless given.
- **`db-watch [SECONDS]`:** a database's commits and the application's connections, once a second (`DB_WATCH="MACHINE DATABASE ROLE"`). PostgreSQL 16 counts a connection's commits when the connection ends or now and then while it stays open, so through a pooler, whose connections stay open, the commits column lags (seen at 2 a second while 100 orders a second were written, 2026-12-14); its connections column is always current.
- **`nightly-invoices JOBS`:** one 3 s request, then 24 of 0.25 s, JOBS at a time (`xargs -P`).
- **`sheet-check`:** a copy of the paper base's, so a lab can check a sheet beside a running service (`tools/tests/test_module5_bases.py` holds the two equal, so every `tool_intact` hash is the paper base's).
- **`/usr/local/lib/dslab/concurrency.sh`:** the checks' helpers: `api_ready`, `load`, `below`, `listen_queue`, `wait_drained`, `at_once` (N requests of a second sent together, how many answered within 1.6 s), `pooler` (PgBouncer's console as `POOLER_USER`), `pool_in_effect`, `mode_in_effect`, `ini_says` (what a machine's `pgbouncer.ini` gives a database when read again), `db_conns`, `fresh_conns`, `limit_in_effect` (`max_connections` and whether a new value waits for a restart).
- **Failure's additions to the same program** (csa.ds.failure, 2026-12-14; every one off unless a lab asks for it, so the concurrency labs run as before): `shop_api.py` answers lookups of a dependency at the end of a chain, `/stock/N` and `/search/N` (`GET`), `POST /order/N` (writes N to the machine's `/run/shop/orders`) and `/health` (the same lookup), each `SHOP_LOOKUP_MS` long (20 by default), slowed by a **stutter** and failed at once by a **blip** read from the machine's `/run/shop/stutter` and `/run/shop/blip`, and counted (`/run/shop/started`, `/run/shop/done`, one byte a lookup). The launcher's `ACCESS_LOG=off` drops the access log, for a dependency that thousands of retries reach a second.
- **`shoppers` and `shoppers@.service`:** the customers and their apps (standard-library asyncio): an open load of `RATE` requests a second (the lab's sealed `/etc/shop/traffic.conf`, with `SHOP`, `PATH` and `POSTS`, the share that place orders) and the apps' retry settings (the machine's `/etc/shop/shoppers.conf`: `TIMEOUT_MS`, `MAX_ATTEMPTS`, `BACKOFF_MS`, `BACKOFF_CAP_MS`, `JITTER`, `RETRY_BUDGET`, a token bucket). It never retries a `4xx` or an order. It writes what it runs with to `/run/shop/config`, one line a second to `/run/shop/stats` (`EPOCH started retries ok failed`) and one line a request to `/run/shop/outcomes` (`START SECONDS OK`, rolled at 4 MB).
- **`shop-fault`**, linked as `stock-stutter`, `stock-blip`, `search-stutter` and `search-blip` (the name says the machine): writes the stutter or blip file, with defaults from the lab's `/etc/shop/faults.conf` (`STUTTER_MS`, `BLIP_PCT`); root only. **`shop-watch [SECONDS]`**: each layer a line a second (the apps' counts, `-` while the apps are stopped; requests reaching the API machines and the dependency by the lab's nftables counters; lookups done). **`shop-orders [--twice]`**: orders placed more than once. The machines are `faults.conf`'s `OFFICE`, `APIS`, `DEP`, `SHOP`.
- **`/usr/local/lib/dslab/failure.sh`:** the chain labs' check helpers (it loads `concurrency.sh`): `counter`, `at_apis`, `dep_done`, `running_conf`, `window`, `worked_by`, `calm`, and two measurements, `blips SECONDS PCT` and `stutter SECONDS MS [BACK|-]` (requests and retries a request, front-page probes and how many reached an API machine, orders placed twice, and how many requests started BACK seconds after the stutter worked within 2 s). Counting rules are the lab's: its API machines' and dependency's `nftables.conf` count requests (`@ih,0,32` for `GET ` and `POST`, `@ih,0,48` for `GET / `), sealed.

Three things the labs found. **A load test measures the API's CPU too:** at 120 orders a second of 50 ms, four labs at once on the owner's PC gave the same solution's mean anywhere from 85 to 850 ms, so the labs run at 50 to 100 a second with longer waits, where the passing means held within 210 to 240 ms. **Connections a request holds for its whole life:** `/order-db` keeps its connection open while it waits, so straight at the database the connections in use are the requests in progress, while through PgBouncer in transaction mode only the query holds a real one; a check tells the two apart by the database's distinct connection ids over 3 seconds (a pool shows the same few). **A 400-thread API and PgBouncer's default of 100 clients:** a burst of 120 at once put only about 95 clients on the pooler at the same moment, and was refused or not by chance; a burst of 200 is refused every time.

Capacity's, in `scenery/capacity/` (tried in its four fleet labs, 2026-12-14): **`inflight [SECONDS]`**, which asks the balancer `lb` (HAProxy's `CurrConns` in `show info`, over its stats socket) how many requests it holds, four times a second, prints each second's samples and their average, and logs the average to the journal (`journalctl -t inflight`), so a check can see it ran; and **`/usr/local/lib/dslab/capacity.sh`**, the fleet labs' check helpers: `up_servers`, `in_balancer`, `running_servers`, `saved_servers` (the balancer's file), `per_zone`, `wait_all_up`, `servers_as_set_up` (each running API's command line and environment), `zone_cut` and `zone_mend` (`netlab link lb ethN cut`, then wait until HAProxy has the zone's servers `DOWN`, or back `UP`), `carried RATE SECONDS` and `office_best_rate`. The fleet is nine `shop-api@` machines in three zones behind `lb`, each zone a network of its own on `lb`'s `eth1` to `eth3`; the API is concurrency's, unchanged. **How busy a server was, counted so a busy runner can't move it:** `carried` judges a load test by each server's utilization, the concurrency topic's: the requests its own log shows it took a second × its program's mean time (`SHOP_MEAN_MS` in its environment) ÷ its threads, which is Little's law on its threads. It is a count, not a timing, so it holds while the mean time swings with the machine's CPU. A first version added up the milliseconds each request's log line gives instead; with four other labs' contracts on the owner's PC that read 48 to 60% for the right fleet with a zone lost, against 91 to 100% for one server a zone, and crept up with the CPU, so it was dropped. Counted, six runs each with other labs' contracts running (2026-12-14): the right fleet's busiest server 29% with every zone up and 44% with a zone lost, one server a zone 88% with a zone lost, a one-thread server among four-thread ones 116%, every time, while the same runs' mean times went from 50 to 495 ms. Round robin spreads a run's requests evenly, so the counts barely move.

Messaging's, in `scenery/messaging/` (tried in its five labs, 2026-12-14): **`shop-worker`** and `shop-worker@.service`, a NATS JetStream pull consumer in standard-library Python (Ubuntu's archive has no NATS client for Python) that takes one message at a time and acknowledges it only after its work, with its settings in the machine's `/etc/shop/worker.conf` (`STREAM`, `CONSUMER`, `ACTION` of `charge`, `refund`, `email` or `stock`, `IDEMPOTENCY_KEY` of `none`, `delivery`, `message` or a field's name, `RECEIPT_SECONDS`, and `BROKER`, `BANK`, `STOCK`, which default to `mq.shop.test:4222`, `http://bank.shop.test:8080` and `http://stock.shop.test:8080`, so a lab names its machines with `name` lines). It refuses (`-NAK`) a message it can't read after a second, and acknowledges a message whose `drill` is true at once, doing nothing; every line reaches the journal, unrated, and `Restart=always` brings a killed worker back a second later. A worker reads its file in the first moments after its unit starts, so a wrong fix that edits the file must wait for the worker's `taking` line, or the worker may read the edit. **`shop-bank`** and `shop-bank@.service`, the card network's stand-in on port 8080: `/charge` and `/refund`, a line in `/var/lib/bank/ledger` for each it carries out (`ledger [ID]` prints it), and a repeated idempotency key answered `replayed`; each request takes 0.1 to 0.8 s by a hash of the order's id, so orders taken together finish out of order. **`shop-stock`** and `shop-stock@.service`, the warehouse's stock service on port 8080: `POST /stock` sets a product's absolute count, an update with an odd `seq` takes 0.8 s and an even one 0.2 s, and each update applied is a journal line `applied PRODUCT count=N seq=S by=WORKER at-once=K`. **`messaging.sh`**, the checks' helpers (`js`, `pub`, `seq_of`, `paid`, `worked`, `count_in`, `stream_json`, `consumer_json`, `broker_up`). Two things the labs found: the `nats` tool takes about half a second a run inside a machine with other labs running, so a check that fills a stream publishes with one `nats pub --count N` (which stops at the first refusal, exit status 1) and drills carry no message id; and a check that must know a worker took a message reads the journal in a function (`taken() { ...; }`), since `wait_until 20 test "$(...)"` works the `$(...)` out once.

Degradation's, in `scenery/degradation/` (tried in its four shop labs, 2026-12-14): **`dep-svc`** and `dep@.service`, one program in five roles on the machine `svc` (`dep@catalog` on 8081, each product's name and price with `Cache-Control: max-age=3` and a `data-made` stamp, the second the answer was made; `dep@recs` on 8082; `dep@reviews` on 8083; `dep@auth` on 8084, `GET /check`, 200 for the cookie `session=alice-7f3a9c` and 401 for anything else; `dep@orders` on 8085, `POST /orders`), each counting the requests it answers in svc's `/run/dep/ROLE.count` and answering in one piece with `TCP_NODELAY`. A lab's topology names svc and its parts: `name 10.0.5.3 svc.shop.test`. **`shop-web`** and `shop-web@.service`, the page builder on a machine's `127.0.0.1:8000` behind nginx: it asks a gateway on the machine's `127.0.0.1:8080` for `/catalog/N`, `/recs/N` (while the flag `recs-block` is true) and `/reviews/N`, 5 s at most each, fails the page with a 502 if any part doesn't answer 200, and reads `recs-block` and `ordering` from flagd's OFREP API at `flags.shop.test:8016` (1 s at most), with code defaults `recs-block` true and `ordering` open; every decision off the plain path is a journal line (`flag ordering: no value (DISABLED), using the default`, `checkout: asked orders, which answered 201`). Two fallback pieces in `/var/www/fallback/` (every machine's `/var/www`): `recs.html` ("Popular this week") and `empty.html` (a comment). **`degradation.sh`**, the checks' helpers: `page N` (from the office; `CODE`, `SECS`, `BODY`), `made`, `under`, `up`, `hang` and `back` (a part hung with SIGSTOP and put back, in an `EXIT` trap), `fresh_n` (a product number from the clock, since the edge's copies survive a restart), `settle` (waits until the flag file has been still for 2 s, as flagd reads a change within about half a second and the contract checks the moment a fix has written it), `flag NAME` and `asked ROLE`. A check takes a stopped part away through `with_scenery_stopped`. Two things the labs found: nginx's `nginx@` unit restarts a file that can't load every few seconds, so a lab that starts with a gateway nginx refuses leaves `nginx@edge` disabled and the learner enables it (a `restart` raced the scheduled one and failed); and a part started and hung at once may not be listening yet, so a hung part's check waits with `up` first.

| Program | Owner (prototype) | Also used by |
| --- | --- | --- |
| the `shop-api` launcher and unit, `loadtest`, `db-watch`, the nightly job, `concurrency.sh`: **in the base** | concurrency, from the base designer's `files/ds/` | failure, capacity, caching |
| `inflight` (HAProxy's requests held, sampled) and `capacity.sh`: **in the base** | capacity, from its brief's `prototypes/lab/base/` (it reads a balancer, which no concurrency lab has) | |
| `orders` and `orders@` (the order desk: counted writes) | replication (`prototypes/base/orders`) | consensus, messaging |
| `catalog`, `app-load`, `shop-admin`, `caching.sh`: **in the base** | caching (`prototypes/shop/`) | failure, degradation |
| `shoppers` and its unit, the dependency's lookups in `shop_api.py`, `shop-fault`, `shop-watch`, `shop-orders`, `failure.sh`: **in the base** (in `scenery/concurrency/`) | failure (`prototypes/storm/bin/`) | latency, capacity |
| `dep-svc`, `shop-web`, their units, the fallback pieces and `degradation.sh`: **in the base** | degradation (`prototypes/shop/`) | |
| `shop-worker`, `shop-bank`, `shop-stock`, `ledger`, their units and `messaging.sh`: **in the base** | messaging (`prototypes/base/`) | |
| `shop-page`, `budget-check`, `latcheck`'s `measure` | latency (`prototypes/chain/`) | concurrency, caching, failure, capacity |
| `avprobe`, `shop-app`, a copy of `av-check`: **in the base** | availability (`prototypes/pair/`) | |
| `stock-svc` | fallacies (the identity base's `stock-api` is taken) | |

Partitioning's `shop-baskets` stays in its labs (sealed per lab; its seed removes itself).

## Kernel and runner needs

All seen on Docker Desktop on the owner's PC; **nothing on this base has run on a GitHub runner.** The plan's CI spike (P5) settles each: load tests four at once on four CPUs (`httperf --hog` spins a core), `sch_netem`, libfaketime with `daemon-timestamps.so` and `clock-follow` under chronyd, `eatmydata` under `lab-enter`, `@ih` matching in nftables, elections timed against a round trip, and disk (this base beside the identity base is about 2.7 GB of a runner's 14).

**CI builds it for the labs that name it** (availability's pair labs were the first). `labcheck` builds a base only when it builds a lab whose `Dockerfile` names it (`build_image`, then `build_base` up the chain), and the Labs job runs `labcheck test --all`, which builds each lab's own chain. A change under `content/lab-bases/` starts the Labs job (its `paths:`), so a pull request that changes this folder reruns every lab, those on this base among them.

## What was tried, and what was not

| What | Tried | Result |
| --- | --- | --- |
| Building the image | yes, 2026-12-13, on the network base of #438 | 1.34 GB; the packages' layer about a minute cold, the pins about 15 s, the base's files about a second |
| A lab with one machine each of PostgreSQL, Valkey, etcd, NATS (JetStream) and flagd, a router and an office | yes | booted to `running` in 3 s, every unit `active`; PostgreSQL answered the seeded rows on its socket and from the office by its `.test` name, `cluster_name` its machine's; Valkey `PONG` from the office, version 7.2.14, data in `/var/lib/valkey`; etcd one leader, healthy, a key written on the member read from the office; `nats server check connection` and `check jetstream` OK; flagd resolved a flag (`{"value":true,"reason":"STATIC",...}`) |
| `netlab power` on an etcd member | yes | off: unit stopped, member `down`, route kept aside; on: healthy, the key still there, route back, `netlab verify` said `verified` |
| The restart trial | yes | `docker restart` 3.7 s; booted `running`; `ds-firstboot` skipped; data intact |
| `ds-pg standby` and a streaming standby | yes | `db2|streaming` at the first boot |
| `ds-pg blank`, then `pg_basebackup` from the primary | yes | the blank machine's unit loops until built (above); after `pg_basebackup -R`, started and streaming |
| `dslib.sh` helpers | yes, those marked above | as the table says |
| The clock kit (`chrony@`, `clock-follow@`, `machine-clocks.service`, both preloads) | by the base designer, in the smoke lab and the time debug's contract; again from the network base (PR N2, 2026-12-13): the time debug booted twenty times with its solution | all twenty: `running` in 2.8 to 4.5 s, ams and nyc synchronised and within 0.19 ms of the true time when `clocks-right` read them (its limit 50 ms), the honest servers within 0.1 ms; L8 not seen |
| The five rebased Module 5 contracts (consistency, partitioning, consensus, messaging, time) | by the base designer (the base design, 9.3) | not run again here |
| PgBouncer's reload under load | no | seen running and answering only, by the base designer |
| `pct`, `netem_as_built` | no | written from latency's helpers |
| `loadtest`, `db-watch` on this base | yes, 2026-12-14, in concurrency's labs, and `db-watch` in caching's | as "Scenery" says; `db-watch` by hand on concurrency's write lab, and in caching's fill-in it answered every second while a herd of 80 clients held 55 to 57 of the 60 connections |
| `inflight` | yes, 2026-12-14, in capacity's fill-in and worked example | its 4-second average against `loadtest`'s rate × mean, three servers behind the balancer: 2.9 against 3.1 at 60 a second, 6.6 against 6.1 at 120, 9.3 against 9.7 at 160 |
| `name` on a machine whose lab gives its own `hosts` | no | left alone by design |
| The arm64 pins | no | digests recorded, never downloaded |
| Any GitHub runner | no | the plan's CI spike (P5) |

Before any topic depends on a helper in the "no" rows, that topic's first writer runs it in a probe lab and adds a test or a line here (the plan, 4.2).

## Files here

| File | What |
| --- | --- |
| `Dockerfile` | Three layers on the network base. |
| `services.d/ds.sh` | The service registry: each service's `/etc` folder, its state folders, and `seed_postgres`. |
| `units/` | One unit per service and `ds-firstboot.service` (the clock kit's units are the network base's). |
| `lib/dslib.sh` | The check helpers. |
| `lib/firstboot`, `lib/pg-seed`, `lib/plain-units` | The first-boot copy; a database machine's cluster at `netlab enable`; the packages' own units replaced at build. |
| `bin/ds-pg` | Databases prepared at image build. |
| `README.md` | This file. |

## Size and time

On the owner's PC, 2026-12-13: the image is 1.34 GB as Docker reports it, 681 MB over the network base (packages 353 MB, the two pins 152 MB, the base's own files under 1 MB). A probe lab with seven machines booted in 3 s; the base designer's 14-machine smoke lab held 181 MiB after its checks.
