# Module 5's lab bases: `lab-base-ds`, `lab-base-paper`, and what the network base gains

Written 2026-12-13 by the base designer of the Module 5 plan, from the fifteen topic briefs in `docs/plans/cloud-module-5/` (sections 10 and 12 of each, and the parts named below), their prototypes in `m5-plan-scratch/<topic>/prototypes/`, the network and identity bases, ADR-0014 and ADR-0018 with their amendments, and Module 4's brief (3.3, 4) and `BUILD-NOTES.md`. Everything here was built and run in Docker on the owner's PC unless a line says otherwise; section 9 has the runs and section 13 what was not verified. The files are in `base/files/`:

| Folder | What it is | Becomes |
| --- | --- | --- |
| `files/ds/` | the software base: `Dockerfile`, `services.d/ds.sh`, `units/`, `lib/` (`dslib.sh`, `pg-seed`, `firstboot`, the clock parts, `plain-units`), `bin/` (`ds-pg`, `shop-api`, `loadtest`, `db-watch`, `inflight`), `share/shop_api.py`, `c/` (two small C preloads) | `content/lab-bases/ds/` |
| `files/paper/` | the paper base: `Dockerfile` and the four checkers (`sheet-check`, `design-check`, `av-check`, `clock-check`) | `content/lab-bases/paper/` |
| `files/net-changes/` | the network base's `netlab`, `lab-enter`, `not-here` and `Dockerfile` as changed, each with a `.diff` against today's | edits to `content/lab-bases/net/` |
| `files/contract.py` | the contract runner used for every trial here (the estimation designer's, made a systemd lab runner that also times each check) | stays in scratch |

## 1. The decisions in one screen

1. **Two bases, not one and not five.** `lab-base-ds` (`FROM lab-base-net`) for every Module 5 lab that runs software, holding everything every brief asked for, both pins included; `lab-base-paper` (a plain base like `tm`) for every lab whose proof is a file the learner writes. A lab never needs both. Splitting the software base further (a database base, a messaging base) saves a learner nothing: the module uses all of it, and one layer is one `apt` transaction to build and cache (section 2).
2. **The plumbing goes into the network base, as the identity base's did.** A service registry (`services.d/`), so a base on the network base adds its services without editing `netlab`; a topology word for names; `netlab link ... down` that keeps a machine's routes as an unplugged cable does; `netlab link ... cut` (silent both ways); `netlab power M off|on`. Each is a few lines, was tried here, and is wanted by more than one brief (section 3).
3. **One unit per service, at the real paths.** `postgres@`, `valkey@`, `etcd@`, `nats@`, `pgbouncer@`, `flagd@`, `shop-api@`, `chrony@` (with `clock-follow@`). Each machine's settings are its own `/etc/<program>/`, its data its own `/var/lib/<program>/`, its log the journal under `NAME@MACHINE`. Two `valkey@` designs and two access-log formats are settled (section 4).
4. **The four fixes the briefs found are in the base:** routes back after `link ... up` (and `restore`, and `power on`); `postgres@` as `Type=notify`; the first-boot copy of seeded state, for every machine and every service, not only PostgreSQL; and `cut` for a partition, with `down` now safe too (section 5).
5. **One clock kit, one `chrony@`.** The time brief's unit is a superset of the identity base's: on a machine with no clock of its own it runs the identical command. Both bases use it; the identity base's federation example kept its contract on it (section 4.8).
6. **One check library, `dslib.sh`,** for what two or more topics use (waiting, the journal, services, PostgreSQL, Valkey, etcd, NATS, percentiles, clocks); a topic's own helpers stay in a file of its own beside it (section 6).
7. **Paper: one sheet checker, one review checker, and two that are not sheets.** `sheet-check` (the estimation brief's, as the capacity brief extended it) for every sum, `concurrency`'s curve sheet included; `design-check` (the fallacies brief's, with its words from the lab's file) for every review, Checkpoint 5's part 3 included; `av-check` and `clock-check` stay, because a tree of series and parallel parts and a diagram of events are shapes a list of sums can't hold. `budget-check` is not paper: it measures the live lab, so it is latency's, beside `dslib.sh` (section 7).
8. **A learner can't replace a paper checker from inside the lab:** the paper base takes the learner's `sudo` away in its second layer (the shared first layer stays byte-identical). On the software base, where the learner needs `sudo`, checks read what the learner can't forge cheaply, and a lab's own checker tool is root's and sealed (section 7.3).
9. **CI: Module 5 as designed is about 7 hours of contracts measured on the owner's PC, about 9 hours in CI, on top of today's 11.8, and its longest lab alone would set a shard's wall time.** The budget proposed: 5 minutes a lab (measured alone), 8 for the four labs with a real cluster cut apart, 1 for a paper lab, 3 hours for the module. It is met mostly by one change to `labcheck`, measured here on four contracts to halve them: **a known-wrong fix names the check it must fail, and only that check runs**; then six known-wrong fixes a proof, a checker's grammar cases moved into `tools/tests/`, and shorter waits (section 10).

## 2. What is in the images

### 2.1 `lab-base-ds`: Ubuntu 24.04's archive, read in the built image on 2026-12-13

Versions and installed sizes are `dpkg-query`'s in `m5base-ds`; licences are each package's `/usr/share/doc/<package>/copyright` as read there.

| Package | Version | Licence | Installed | Who asked |
| --- | --- | --- | --- | --- |
| `postgresql-16` (with `postgresql-client-16`: `psql`, `pgbench`, `pg_basebackup`) | 16.16-0ubuntu0.24.04.1 | PostgreSQL | 44.5 MB + 4.3 MB, and **`libllvm17t64` 1:17.0.6-9ubuntu1, 120.8 MB**, a hard dependency no lab uses | 52, 55, 56, 58, 59, 60, 62 |
| `postgresql-16-pglogical` | 2.4.4-1ubuntu0.1 | PostgreSQL | 1.1 MB | 58 |
| `pgbouncer` | 1.22.0-1build4 | ISC (the permission notice in the file; it has no `License:` line) | 0.5 MB | 52 |
| `python3-psycopg2` | 2.9.9-1build1 | LGPL-3+ with the OpenSSL exception | 0.5 MB | 52, 56, 60 (scenery) |
| `valkey-server`, `valkey-tools` | 7.2.14+dfsg1-0ubuntu0.1 | BSD-3-clause | 0.2 MB + 6.8 MB | 51, 57, 59, 60 |
| `eatmydata` (with `libeatmydata1`) | 131-1ubuntu1 | GPL-3+ | 0.06 MB | 59, 60 |
| `etcd-server`, `etcd-client` | 3.4.30-1ubuntu0.24.04.3 | Apache-2.0 | 24.7 MB + 17.3 MB | 57 |
| `nats-server` | 2.10.7-1ubuntu0.3 | Apache-2.0 | 12.9 MB | 61 |
| `gunicorn`, `python3-gunicorn` | 20.1.0-6ubuntu0.1 | MIT | 0.3 MB | 52, 62, 64 |
| `python3-gevent` (with `python3-greenlet` 3.0.3) | 24.2.1-0.1ubuntu2 | MIT | 4.0 MB | 52 |
| `python3-redis` | 4.3.4-3 | Expat (MIT) | 1.1 MB | 60 |
| `hey` | 0.1.4-2ubuntu0.24.04.3 | Apache-2.0 | 6.9 MB | 51, 52, 60, 64 |
| `httperf` | 0.9.0-9build3 | GPL-2+ with an OpenSSL exception | 0.1 MB | 52, 60, 64 |
| `chrony` | 4.5-1ubuntu4.2 | GPL-2 | 0.6 MB | 58 (and the identity base) |
| `faketime`, `libfaketime` | 0.9.10-2.1 | GPL-2 | 0.2 MB | 58 (and the identity base) |

Left out, with the reason: `apache2-utils` (`ab`; concurrency called it optional and nobody else asked), `wrk` (concurrency tried it: no gain over `hey`), `strace` (time's prototype only), `jq` (checks read JSON with `python3`, as on the network base), RabbitMQ (messaging chose NATS and gave its reasons; 105 MB and 7 s to start), ZooKeeper, Patroni, keepalived, Cassandra, Garage and Envoy (each brief that weighed one said no). `vegeta`, `oha`, `k6` and `fortio` are not in the archive (concurrency, 2026-12-12).

### 2.2 The two pins

Module 4's rule (ADR-0018's fourth amendment, 3): the newest release at least two weeks old on the day the base is built, fetched over HTTPS by exact version and checked against a SHA-256 written in the `Dockerfile`. Read from GitHub's release API on 2026-12-13 (the API gives each asset's `digest`; the flagd archive was also downloaded and hashed here, and matched):

| Program | Version (released) | Newer, too young? | Licence | Asset and SHA-256 | Size |
| --- | --- | --- | --- | --- | --- |
| the `nats` command-line tool | **v0.5.2** (2026-11-18, 25 days) | none newer | Apache-2.0 (the repository's `LICENSE`, by the API) | `nats-0.5.2-linux-amd64.zip`, `9dddf92072bba154c11a08165718fb6ee42af1f25ce4f1bb284d2fc141abcff2` (arm64: `7ecb342d66e67eb236d634cd8e9741ab69c53063dc0020e7e4cde05669533404`) | 10.3 MB download, 27.8 MB binary |
| flagd | **flagd/v0.19.0** (2026-11-17, 26 days) | none newer (`flagd/v0.15.8` the same day is an older line) | Apache-2.0 (the repository's `LICENSE`, by the API; the archive carries `LICENSE`) | `flagd_0.19.0_Linux_x86_64.tar.gz`, `63a8a6c7adcb026b76e11f76fdd5c2b9bae74a4df30cbee81c82dac02061df8c` (arm64: `cdb0afdcd3f8fe0dc37861bc6a14509933af7c33ab859c26ee670c7fd76e7e88`) | 49.0 MB download, 120.8 MB binary |

Both match what the messaging and degradation designers pinned. The archive holds `./flagd_linux_x86_64`, not `flagd` (the first build here failed on that), and its files belong to uid 1001, which is `learner` in the image, so the `Dockerfile` gives the binary to root.

`ca-certificates` and `unzip` are installed for the downloads and purged in the same `RUN`, so the lab machine's trust store stays what the network base's README describes (no public roots; a lab's own root appended to `/etc/ssl/certs/ca-certificates.crt`). Checked in the image: the file is absent, as on the network base.

**Why flagd is in the base and not degradation's own layer:** one more `RUN` per topic means one more `apt-get update` and download per topic on a learner's machine and in every shard that holds the topic; in the base it is downloaded once. It costs every Module 5 learner 121 MB of disk. If the critic weighs disk above that, flagd is the one thing to move to a topic layer (section 12, question 2).

### 2.3 Size

| Image | As Docker reports it | Over its parent | Layers |
| --- | --- | --- | --- |
| `lab-base-net` (today, and `m5base-net` with the changes of section 3) | 659 MB | | unchanged in size: the changes are kilobytes |
| `lab-base-ds` | **1.34 GB** | 681 MB | packages 353 MB, the two pins 152 MB (flagd 121, nats 28), the base's own files 0.4 MB |
| `lab-base-paper` | **268 MB** | 50 kB over the plain layer every plain lab shares | |

For comparison: the identity base is 1.35 GB; the briefs' prototype bases ran from 677 MB (Valkey only) to 1.31 GB (PostgreSQL and the load tools). A lab on `lab-base-ds` adds kilobytes, or a seeded database (about 40 MB a machine, section 4.2).

## 3. The network base's changes (`files/net-changes/`)

The identity base put its three needs into the network base because they are shared plumbing (its README, last section); these are the same kind. Every one is in `netlab` or `lab-enter`, changes nothing for a lab that doesn't use it, and was tried in this base's smoke lab (section 9.2) and by the four rebased contracts. The identity base built on the changed network base in 94 s and its federation example kept its contract there, and a Module 3 lab whose check pulls a cable with `down` (`csa.net.routing/fill-floating-statics`) kept its contract on it (section 9.4). The other nine Module 3 labs that use `down`, and the rest of Modules 3 and 4, were not run (section 13).

| Change | What | Why, and who asked |
| --- | --- | --- |
| **The service registry** | `netlab` and `lab-enter` read `/usr/local/lib/netlab/services.d/*.sh`, where a base sets `ETC_OF[name]`, `STATE_OF[name]` and, if it needs to, a `seed_NAME MACHINE` function that `netlab enable` runs. The network base's `Dockerfile` makes the empty folder. | Without it every new service means an edit to `netlab`'s arrays and `lab-enter`'s folder list, which rebuilds Modules 3 and 4 each time (the consensus, latency, replication and partitioning prototypes each patched `lab-enter` for one folder). With it, `run db1 postgres` gives `db1` its own `/etc/postgresql` and its own cluster, and nothing in the network base changes when Module 13 adds a service. |
| **`name ADDRESS NAME...`** | A topology word: `name 10.0.9.1 www.shop.test`. `netlab enable` writes every such line into each machine's own `hosts`, except a `hosts` the lab gives a machine. | Latency's B2, consistency's C6 and caching: the prototypes wrote five to seven `hosts` files by hand, because a machine reads its own `hosts`, which holds only itself. |
| **`link M IF down` keeps the routes** | Setting an interface down makes the kernel drop every route through it; an unplugged cable doesn't. So `down` saves M's own routes through IF (protocol `boot`: the topology's `route` lines and its network file's; FRR puts its own back) in `/run/netlab/links/`, and `up` or `restore` puts them back (`ip route replace ... proto boot`). `netlab verify` still says `verified` after a down and up. | Consensus's T19 (its checks re-added each default route by hand), the README rule "use `silent`, never `down`" that every third-wave designer was given. |
| **`link M IF cut`** | `silent` in both directions at once (the far end drops M's packets, M drops the far end's), undone by `restore`. | Consistency's C5 and replication: a partition is both ways; one-way `silent` lets the far side's packets through, and two commands must be undone by two. |
| **`netlab power M off|on`** | `off`: every cable of M down at once (routes kept as above), then every `*@M` unit killed with SIGKILL and stopped, as a power cut. `on`: cables up, routes back, every enabled `*@M` unit started. | Replication's B3 (`lab-power`, whose `on` was untried and ran `netlab restart`, rebooting every machine) and consensus. Tried: `postgres@db2` off and on, and the standby streaming again within a second. |
| **`lab-enter`** | Binds every `STATE_OF` folder from `services.d` as well as its own list; looks for `faketime-noshm.so` in `/usr/local/lib/netlab/` before the identity base's path. | The registry; the clock kit's one home (4.8). |
| **`not-here`** | The plain units' advice names `postgres@`, `valkey@`, `nats@` for the packages' own unit names, and `chrony@` as both a time server and a machine's time sync. | The plain units below. |

Two README lines go with them: `down` is now safe, and `silent` is still the cut nothing notices at once; `cut` is the partition word.

**A finding about the restart trial, not a change.** `docker restart` sends SIGTERM to the container's PID 1, which systemd ignores, so the restart trial is a 10-second wait and then a SIGKILL: a power cut, on every base. Measured on the smoke lab: 10.5 s to stop. With the stop signal set to `SIGRTMIN+3` (systemd's own), the restart took 8.0 s: too little saving to be worth changing what the trial means. The base's units are written for a hard kill (PostgreSQL recovers; Valkey's and etcd's files are written before they answer).

## 4. The services

### 4.1 The units

Every unit runs its program inside its machine through `lab-enter`, after `netlab.service` and `PartOf` it, `SyslogIdentifier=%p@%i`, `Restart=on-failure`, as the network base's README asks.

| Unit | Runs, inside the machine | Its files (the machine's own) | Start counts as done when | Notes |
| --- | --- | --- | --- | --- |
| `postgres@M` | `postgres -D /var/lib/postgresql/16/main -c config_file=/etc/postgresql/16/main/postgresql.conf`, as `postgres` (`setpriv`) | `/etc/postgresql/16/main/` (with `conf.d/`), `/var/lib/postgresql/` | PostgreSQL says it accepts connections (`Type=notify`, `NotifyAccess=all`) | `KillMode=mixed`, `KillSignal=SIGINT` (a fast shutdown), `TimeoutStartSec=90`; after `machine-clocks.service`, so a machine with its own clock runs its database on it (time's L7) |
| `pgbouncer@M` | `pgbouncer /etc/pgbouncer/pgbouncer.ini` as `postgres` | `/etc/pgbouncer/` | at once | `reload` is a HUP (concurrency tried: it re-reads a pool size). A lab's ini sets `unix_socket_dir =` empty and no `logfile` or `pidfile`, so it logs to the journal |
| `valkey@M` | `eatmydata valkey-server /etc/valkey/valkey.conf --daemonize no --supervised systemd --logfile "" --dir /var/lib/valkey`, as `valkey` | `/etc/valkey/valkey.conf`, `/var/lib/valkey/` | Valkey says it is ready (`Type=notify`) | Section 4.3 |
| `etcd@M` | `etcd --config-file /etc/etcd/etcd.conf.yml`, as `etcd` (`runuser`) | `/etc/etcd/etcd.conf.yml`, `/var/lib/etcd/` | at once (`Type=simple`: a member that can't find a quorum never says ready, and a boot must not wait for one) | Section 4.4 |
| `nats@M` | `nats-server -c /etc/nats/nats.conf` | `/etc/nats/nats.conf`, `/var/lib/nats/` (the lab's `store_dir`) | it listens, on whatever port its file gives (`ExecStartPost` waits up to 10 s for a listening socket of its main process) | the prototype waited for port 4222 only |
| `flagd@M` | `flagd start --uri file:/etc/flagd/flags.json`, with `HOME=/root` | `/etc/flagd/` | at once | flagd exits at once without `HOME` (degradation's L6) |
| `shop-api@M` | `shop-api`: Gunicorn with the machine's `/etc/shop/api.conf` | `/etc/shop/` | at once | Section 4.6; `LogRateLimitIntervalSec=0`, `LimitNOFILE=65536` |
| `chrony@M` | `chronyd-machine`: `chronyd -x -d -f /etc/chrony/chrony.conf`, with `daemon-timestamps.so` on a machine with its own clock | `/etc/chrony/`, `/var/lib/chrony/` | at once | `Wants=clock-follow@%i`; section 4.8 |
| `clock-follow@M` | applies the correction `chronyd -x` works out to the machine's clock offset | | | `BindsTo=chrony@%i`, `ConditionPathExists=/etc/netns/%i/faketimerc` |
| `machine-clocks.service` | each machine with a clock of its own starts at its hardware clock | `/etc/clock/hwclock` (sealed scenery) | | the identity base's, byte for byte but for the path |
| `ds-firstboot.service` | at the container's first boot, before `netlab.service`: copies every machine's state tree once | | | Section 5 |

The topology words that go with them (`services.d/ds.sh`): `run M postgres`, `pgbouncer`, `valkey`, `etcd`, `nats`, `flagd`, `shop-api`, and the network base's own `chrony`. `netlab enable` then copies the package's files into each machine's `/etc` around the lab's own (the lab's win) and enables `NAME@M`. A lab that wants a learner to start a service themselves (consensus's build) leaves the `run` line out and gives the machine its file; `lab-enter` still gives every machine its own state folders.

**The plain units** (`lib/plain-units`): `postgresql`, the package's template `postgresql@` (which would start the lab machine's own cluster as `postgresql@16-main`), `valkey-server`, `etcd`, `nats-server`, `pgbouncer`, `chrony` and `chronyd` never start their daemon on the lab machine and say what to type, as the network base's do. For chrony it is more than a courtesy: its own unit would set the real clock.

### 4.2 PostgreSQL: one template, a cluster per machine, and `ds-pg`

At image build the package's own cluster (`/var/lib/postgresql/16/main`, made by `postgresql-common` at install) becomes `/usr/local/share/dslab/pg-template`, and the lab machine's `/var/lib/postgresql` is left empty. A machine whose topology runs `postgres` gets a copy of the template from `seed_postgres` (`lib/pg-seed`) at `netlab enable`, and a `conf.d/01-name.conf` with `cluster_name = 'M'` (replication's B1: it shows in `ps` and in a standby's `pg_stat_wal_receiver`). Any other machine gets an empty `/var/lib/postgresql` from `lab-enter`, not a 39 MB copy (without the move, every machine of every lab would have copied the cluster at its first `on`).

The template's configuration, for every database machine: `conf.d/00-lab.conf` holds `listen_addresses = '*'`, `recovery_init_sync_method = syncfs` (the vault base's and replication's finding) and `ssl = off` (consistency's C4: TLS across a 300 ms line cost about six round trips and a 2 s fallback was sometimes beaten; Module 5 teaches no database TLS), and `pg_hba.conf` trusts `postgres` on the machine's own socket, so `on db1 psql -U postgres` works as the consistency, replication and time prototypes all assumed (whoever is `on` a machine is its administrator already). Everything else is the lab's: its `conf.d/` files and its `pg_hba.conf` lines.

**`ds-pg`, for a lab's `Dockerfile`, after `netlab enable`** (consistency's C3, replication's `lab-pg-machine`):

```bash
ds-pg sql db1 < /tmp/seed.sql        # SQL in db1's cluster at build: roles, a database, rows
ds-pg standby db2 db1                # db2's data becomes a copy of db1's, with standby.signal
ds-pg blank db3                      # an empty data folder: a standby to build from nothing
```

`ds-pg sql` starts PostgreSQL by itself on the machine's own data and configuration, on a socket only it uses, with `external_pid_file`, `listen_addresses` and the socket folder overridden (an image build has no network to put it on), and stops it again. Tried in the smoke lab and the consistency build: the standby streamed at the first boot (`db2|streaming|async`).

### 4.3 Valkey: the two designs reconciled

| | partitioning's | caching's | **the base's** |
| --- | --- | --- | --- |
| Settings | `/etc/valkey-lab/valkey.conf`, one file shared by every node | the machine's `/etc/valkey/valkey.conf` | **the machine's `/etc/valkey/valkey.conf`**: the real path, the one a learner looks for (caching's K2) |
| Data | `--dir /var/lib/valkey-lab/%i` on the lab machine | the file's `dir` | **the machine's `/var/lib/valkey`, given on the command line**, whatever the file says |
| User | root | `valkey` | **`valkey`** |
| `eatmydata` | yes | yes | **yes, in the unit**: a rebalance took 9 minutes without it and 7 s with it (partitioning's fact 30), and no Module 5 lab teaches Valkey's own durability |
| Start | `simple` | `simple` | **`notify`** (`--supervised systemd`): a check run at once after boot finds it answering |
| Log | its file | its file | **the journal** (`--logfile ""`) |

The `--dir` on the command line was found by the partitioning contract on this base: its lab file has no `dir` line, Valkey then works in `/`, and every node failed with `Can't open nodes.conf in order to acquire a lock: Permission denied`; the boot took 87 s to give up and ended `degraded`. With `--dir` it boots in 2 s. A lab that rebases a file written for the package's defaults (`bind 127.0.0.1 -::1`, `protected-mode yes`) must set `bind` and `protected-mode` itself; the smoke lab does.

### 4.4 etcd

From the consensus prototype, as `runuser -u etcd -- etcd ...`. Found by running the consensus build on this base twice: written like the other units (`setpriv`, which `exec`s), the reference solution failed `timings-fit`. etcd 3.4 picks its log format by its parent process: started with systemd as its parent it writes to the journal itself, as plain `etcd` and without its package names (`heartbeat = 100ms`), and the check reads `embed: heartbeat = 100ms`. Taking `JOURNAL_STREAM` away was tried and changed nothing. Under `runuser`, which stays as its parent, it writes text on standard output, so its lines carry `etcd@e1[pid]` like every other unit's and read as etcd's own words; the unit's comment says so. `ETCDCTL_API=3` is set for the image and in `/etc/environment`. etcd 3.4.30 from the archive, as the consensus brief recommended (a pinned 3.5 would change pre-vote and the log format the labs read).

### 4.5 NATS

`nats@M` as the messaging prototype, with the store in the machine's own `/var/lib/nats` (the lab's `store_dir`) instead of `/var/lib/nats-lab/M` on the lab machine, and the start wait on the main process's listening socket rather than port 4222. The `nats` CLI is in `/usr/local/bin`; `nats_on M ...` in `dslib.sh` runs it on a machine.

### 4.6 The shop API and the access-log format

`shop-api` (concurrency's launcher, as capacity extended it) starts Gunicorn from the machine's `/etc/shop/api.conf`, a shell-style file (`WORKERS=4`; concurrency's reason: Gunicorn's own settings file is Python, which this learner doesn't read), with `APP` and `APP_DIR` so a lab can bring its own WSGI file; the base's default program is capacity's `shop_api.py`.

**The two formats:** concurrency's checks read `%(t)s %(m)s %(U)s %(s)s %(M)s` (a time first); capacity's need the caller first, to tell a test sent straight to a server from traffic through the balancer. **The base logs `%(h)s %(m)s %(U)s %(s)s %(M)s`** (caller, method, path, status, milliseconds) and leaves the time to the journal, which stamps every line anyway; `requests_by_second UNIT CURSOR` in `dslib.sh` counts by the journal's own timestamps (`-o short-unix`). Concurrency's `requests_in_journal` becomes a call to it; capacity's checks are unchanged. Tried: a request from `office` logged `10.0.9.2 GET / 404 0`.

### 4.7 Scenery: what lives in the base

The rule: **the base carries a scenery program when two or more topics use it, or when one topic's several labs would otherwise each copy it** (the network base's `cors-verdict` precedent: there is no other way for two labs to share a file). Each such program sits in `content/lab-bases/ds/scenery/<owner>/` with its unit, sealed by the labs that use it, and its owner is the topic named. They are not in `files/ds/` yet: each is written into the base by its topic's first writer, from the prototype named, and none of them is the learner's to read.

| Program | Owner (prototype) | Also used by |
| --- | --- | --- |
| `shop-api` launcher, `loadtest`, `inflight`, `db-watch` | concurrency, capacity, caching (**in `files/ds/` now**) | failure (one program for both: failure's 12.6) |
| `orders` and `orders@` (the order desk: counted writes) | replication (`prototypes/base/orders`) | offered to consensus and messaging |
| `catalog`, `app-load`, `shop-admin` | caching (`prototypes/shop/`) | failure's miss path, degradation's stale-on-error |
| `shoppers`, `stock` and their units, `stock-stutter` | failure (`prototypes/storm/bin/`) | latency's `shop-page` for hedging (latency's 12.1) |
| `dep-svc`, `shop-web` and units | degradation (`prototypes/shop/`) | |
| `shop-worker`, `shop-bank`, `ledger` and units | messaging (`prototypes/base/`) | |
| `shop-page`, `budget-check`, `latcheck`'s `measure` | latency (`prototypes/chain/`) | concurrency, caching, failure and capacity for "how fast is it now, honestly" |
| `avprobe`, `shop-app` | availability (`prototypes/pair/`) | |
| `stock-svc` | fallacies (named so to avoid the identity base's `stock-api`) | |
| `shop-baskets` | partitioning (stays in its labs: it is sealed per lab and its seed removes itself) | |

Two rules from the briefs go in the README with the scenery: set `TCP_NODELAY` and write each answer in one piece (latency's fact 27, fallacies' 12.8: a two-piece answer cost a third crossing), and a check counts at scenery the learner doesn't configure, never at a log the learner's configuration controls (caching's K7).

### 4.8 Clocks: one kit, one `chrony@`

The identity base's `chrony@` runs `chronyd -x -d -f /etc/chrony/chrony.conf` as a time server. The time brief's runs `chronyd-machine`, which execs exactly that, and on a machine with a clock of its own (`lab-enter` has preloaded libfaketime because the machine has an `/etc/faketimerc`) first adds `daemon-timestamps.so` (chronyd then stamps packets with the machine's clock rather than the kernel's) and `FAKETIME_NO_CACHE=1`; and it `Wants=clock-follow@%i`, whose condition (`/etc/netns/%i/faketimerc`) skips it on any other machine without a failure. So on a time server the two units start the same command line, and a skipped `clock-follow@` leaves `systemctl is-system-running` at `running` (seen in the smoke lab: `time1` served, `ams` synchronised to it).

**Decision: the time brief's unit is the one `chrony@`, in both bases, under its own name.** Renaming either would put two words for one program in front of a learner who meets both modules. Tried: the identity base, built on the changed network base with this `chrony@`, `clock-follow@`, `chronyd-machine` and `daemon-timestamps.so` laid over its own, kept the contract of `csa.sec.federation/example-trace-a-sign-in` (its `ntp` machine runs `chrony`; section 9.4). The second identity lab with `run ... chrony`, Checkpoint 4's `debug-the-staff-sign-in`, was not run.

**Where the kit lives.** Today the identity base holds libfaketime, `faketime-noshm`, `machine-clock` and `machine-clocks.service`, and the network base's `lab-enter` uses them when they are there. `lab-base-ds` needs all of them too. **Recommendation: move the kit into the network base as a last layer** (`chrony` and `faketime` from the archive, 0.8 MB installed; the two preloads compiled in a throwaway stage; the units and helpers), and have both bases drop their copies. It is plumbing by the identity base's own test (its README: "shared plumbing"), it makes "a machine with a clock of its own" a network-base feature rather than something a lab must pick a base for, and it ends the two copies. Until the owner accepts a change to the network base that size, `files/ds/` carries byte-identical copies of the identity base's `faketime-noshm.c`, `machine-clock` and `machine-clocks.service` (the path in the unit apart), and a test in `tools/tests/` keeps them identical, as `ca-whatif`'s two copies are kept. The trial here used the copies.

Kept from the time brief: chrony only ever with `-x`, written in `chronyd-machine`, never in a lab's file; honest time servers never on libfaketime (time's L8: one boot in six left a clock 8 ms off when a server was skewed; the debug keeps its servers on the real clock and passed). Time's `timesync` stand-in is not on this base: a machine here gets real chrony as its time sync.

## 5. The four fixes the briefs found

| Found by | The fault | The base |
| --- | --- | --- |
| consensus T19 | `netlab link M IF up` didn't put back M's default route | `down` keeps the routes, `up`, `restore` and `power on` put them back (section 3). Tried: the consensus build's checks cut two machines' cables with `down` and restore them with `up`, with the prototype's hand-made re-adding of default routes **deleted from its `lib.sh`**, and its contract held (section 9.3) |
| consistency C1 | `postgres@` as `Type=simple` let the boot finish before PostgreSQL answered, and a solution applied at once failed | `Type=notify`, `NotifyAccess=all` (works through `ip netns exec` and `lab-enter`: every hop `exec`s, and `lab-enter` binds `/run/systemd` into the machine, so the notify socket is there). Valkey got the same |
| replication B1 | a data folder seeded in the image can't be renamed inside (overlayfs: `Invalid cross-device link`), and dropping a replication slot renames one | `ds-firstboot.service`, before `netlab.service`, copies **every** machine's state tree once at the container's first boot, for every service (etcd and Valkey also rename folders), and marks it done in `/var/lib/netlab/firstboot-done`, so the restart trial skips it (seen: `inactive (dead)` after `docker restart`, data intact) |
| consistency C5, replication | `down` removed routes that `restore` didn't bring back, so the briefs were told "`silent` on both ends, never `down`" | `down` is now safe, and `cut` is one command for both directions |

## 6. One check library: `dslib.sh`

`/usr/local/lib/dslab/dslib.sh` sources the network base's `checklib.sh`, so a check needs one line. What is in it is what two or more briefs' helpers did. `pg`, `vk`, `etcd_state`, `etcd_leaders`, `etcd_healthy`, `nats_on`, `clock_offset`, `chrony_synced` and `wait_until` ran in the smoke lab, and the consensus build sourced the file; the others are written from the prototypes' helpers and were not run here (section 13).

| Helper | Does | From |
| --- | --- | --- |
| `wait_until TRIES CMD...` | tries every half second | messaging's `checklib-msg.sh` (checklib's `wait_for` waits a second) |
| `newid [PREFIX]` | a value no run has used, in hex (never starts with `-`: Module 4's finding) | messaging, degradation's `fresh_n` |
| `cursor`, `journal_since CURSOR UNIT...` | journal lines after a mark (`--since` counts the same second twice) | messaging, the network base's README |
| `requests_by_second UNIT CURSOR` | the shop API's requests a second, by the journal's timestamps | concurrency, capacity (4.6) |
| `running UNIT` | active now **and** enabled | capacity's `running` |
| `with_scenery_stopped UNIT -- CMD` | stops a scenery service, runs CMD, starts it again in an `EXIT` trap and waits until it is active | messaging's `backlog-bounded-not-lost`, degradation's `away`/`back`, latency's `frankfurt-takes-over` |
| `tool_intact PATH SHA256` | a file is the one the lab shipped (Python's `hashlib`, not the `sha256sum` a learner could replace) | estimation, time (section 7.3) |
| `pg M [-d DB] SQL`, `pg_ready M` | one bare answer as `postgres` on the machine's own socket (it answers when every application connection is in use, whatever the access file says) | replication's B6, caching's fact 25 |
| `mended PRIMARY STANDBY...` | after a cut is restored, waits until every standby has flushed the primary's position (TCP can wait seconds before sending again over a mended path) | replication 7.9 |
| `vk M ARGS...` | `valkey-cli` on M, 3 s at most | partitioning's `kv`, caching |
| `etcd_state`, `etcd_leaders`, `etcd_healthy` | a member about itself; who leads; all healthy | consensus's `dslib.sh` and `lib.sh` |
| `nats_on M ARGS...` | the `nats` CLI on M | messaging's `js` |
| `pct P FILE`, `netem_as_built` | nearest-rank percentile; every delay and loss as the topology built it | latency's `latcheck.sh` |
| `clock_offset M`, `chrony_synced M` | a machine's clock offset; chronyd synchronised | time's D5 |

**What stays a topic's own,** in `/usr/local/lib/dslab/<topic>.sh` beside it (part of the topic's scenery folder, 4.7): anything that knows a lab's machines or story (consensus's `view` and `members`, caching's `asked` and `dbq`, partitioning's `slots_of`, availability's `served_by`, degradation's `page`, latency's `measure`, failure's `chk-measure`). A helper moves into `dslib.sh` when a second topic needs it.

**Rules for the README** that the briefs found and that belong with the library: a check that stops scenery, like one that cuts a link, comes last, restores in an `EXIT` trap and has its own `timeout:` (the messaging brief's question 2 asks the critic to accept this; it is the third amendment's exception with a service in place of a cable, and degradation and latency use it too); a check that cuts twice waits for `mended` between the cuts; a cache's copies survive a restart (`/var/lib/nginx`), so a check never reuses a key (caching's K8).

## 7. The paper base and the checkers

### 7.1 Which checkers

The briefs built seven. Read against each other:

| Checker | Shape of the artefact | Decision |
| --- | --- | --- |
| `sheet-check` (estimation, 739 lines) | named lines of sums with units | **the module's one sheet checker**, as the capacity brief extended it (850 lines: `ceil`, `max`, `min` in a sum, a `measured` line kind, `ms`, an `agree` part). The capacity designer ran the estimation build's 42 case sheets under both and got identical verdicts (`capacity/prototypes/estimation-cases/`, `diff` empty); not run again here |
| `conc-check` (concurrency, 147 lines) | fixed lines: `t1`, `t4`, `parallel`, `at RATE U PRED MEAS` | **folded into `sheet-check`.** Amdahl's speedup and the queueing time are sums (`calc wait 75 ms = service * 100 / (100 - busy)`, a plain 100 beside a share being allowed), the measurements are `measured` lines, and the truth is the lab's reference. Concurrency's two sheets are rewritten in the sheet's format by its writer; not tried here |
| `budget-check` (latency, 157 lines) | a latency budget **proved against the live lab** (it pings the hops at check time) | **not paper.** It is latency's, on `lab-base-ds`, root's and mode 700, beside `dslib.sh` |
| `av-check` (availability, 292 lines) | a tree: `part`, `series`, `parallel`, `failover`, and `first` (which part to replace first), with a money limit | **kept.** A list of sums can hold the arithmetic but not the tree, and `first` (the part whose perfection gains most, computed on the tree) is the skill. In the paper base |
| `clock-check` (time, 271 lines) | an event diagram stamped with Lamport and vector clocks | **kept,** in the paper base: nothing else checks a diagram |
| `fal-check` (fallacies), `design-check` (partitioning, failure), the consistency and degradation variants | a review: one verdict an element, words from a list | **one program, `design-check`,** from the consistency and degradation version, with its words always from the lab's file (`/etc/design-check/words`, or `DESIGN_CHECK_WORDS`), never built in; with no words file it stops with status 2 and says the lab is at fault. Its sentences say "what is wrong", not "fallacy", so no noun is needed (degradation's P1 asked for a configurable noun; neutral sentences are simpler). The fallacies labs ship the eight words. Tried: the fallacies brief's 16 case reviews through all six parts gave identical verdicts under `fal-check` with its built-in words and `design-check` with a words file (96 of 96) |

So the module has **one sheet checker and one review checker**, as the critic asked, and two checkers for two other shapes. Checkpoint 5 uses `sheet-check` (part 1, with `ceil`, as capacity's 12.1 asks; the extension must land before the checkpoint is written), `av-check` (part 2) and `design-check` with one words file holding failure's, partitioning's and availability's words (part 3).

### 7.2 `lab-base-paper`

```dockerfile
FROM ubuntu:24.04
# Layer 1: Module 3's plain labs' first RUN, byte for byte (shared, cached).
RUN apt-get update && apt-get install -y --no-install-recommends sudo nano less python3 ipcalc sipcalc openssl curl ...
# Layer 2: the four checkers, root's and 755; the learner's sudo rule removed.
COPY --chmod=755 sheet-check design-check av-check clock-check /usr/local/bin/
RUN rm -f /etc/sudoers.d/learner && mkdir -p /etc/design-check
USER learner
```

268 MB as Docker reports it, all but 50 kB the layer every plain lab shares; a container holds about 1 MiB (estimation measured 712 KiB for one checker). It replaces the four plain bases the briefs proposed (`sheet`, `av`, `paper`, and `tm` reused). Each checker is formatted for Python 3.12 and gets its test in `tools/tests/` from its prototype's cases, as the `tm` base's has (estimation's E2, availability's P2, fallacies' P2, time's D6).

### 7.3 Stopping a learner with `sudo` from replacing a checker

Three layers, cheapest first:

1. **A paper lab has no `sudo`.** The learner edits a file in their home and runs a checker; nothing needs root. Layer 1 must stay byte-identical with every plain lab's (it creates the `sudo` rule), so layer 2 removes `/etc/sudoers.d/learner`. Tried: `sudo -n true` says a password is required, and `cp /bin/true /usr/local/bin/sheet-check` is refused. A wrong fix like estimation's `checker-replaced.sh` then fails to replace anything, and its sheet fails as it should.
2. **Every paper lab's first check is `tool_intact`** on its checker and its words file, with the SHA-256 in `checks.yaml` (estimation's `checker-untouched`, time's `tool-intact`), using Python's `hashlib` rather than `sha256sum`. With no `sudo` it can only fail if the learner reaches in from the host. It costs a line, and catches the day a paper lab needs `sudo` for something.
3. **What no lab can stop:** the learner owns Docker and can `docker exec -u root`. ADR-0018 says results are unsigned; the checks guard against the cheap shortcut, not the determined one.

On `lab-base-ds` the learner needs `sudo` (`systemctl`, `netlab`). There the rule is the briefs' own: a check reads what the system did (a database's own statistics, a broker's own counts, the journal of a unit the learner doesn't configure), never a file the learner writes; a lab's own measuring tool is root's, mode 700 and sealed (`budget-check`, `shop-baskets verify`); and a seed script removes itself after first boot (partitioning's 12.5). Forging the journal or the broker's counters costs more than doing the lab.

## 8. Rules for writing a lab on `lab-base-ds` (the README's core)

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

- A machine's settings are at the program's real path inside it (`on db1 nano /etc/postgresql/16/main/conf.d/role.conf`, `on cache nano /etc/valkey/valkey.conf`); its data in its own `/var/lib/<program>`; its log in `journalctl -u NAME@M`.
- A lab's own file for a program replaces the package's whole file, so it says everything it relies on (`bind 0.0.0.0` and `protected-mode no` for a Valkey others reach; the unit gives `--dir` and the log, nothing else).
- Seed databases with `ds-pg` after `netlab enable`; never start a daemon in the `Dockerfile` some other way.
- A machine with a clock of its own: `machines/M/faketimerc` and `machines/M/clock/hwclock` (sealed), and `run M chrony` with a `chrony.conf` naming its servers. Python that sleeps must not run on such a machine (the identity base's finding).
- `netlab link M IF down|up` for a cable pulled and put back, `silent` for a dead path nothing notices, `cut` for a partition, `power M off|on` for a machine that dies; a check that uses one comes last, restores in an `EXIT` trap, and has its own `timeout:`.
- Each machine with a database adds about 40 MB to the lab's image (its cluster); the restart trial is a hard kill, which every unit here survives.

## 9. What was tried

All on 2026-12-13, Docker Desktop 29.10.1 (engine and client), kernel 6.18.33.2-microsoft-standard-WSL2, 8 CPUs and 15.5 GiB given to Docker, on the owner's PC. Images and containers were named `m5base-...`; at most three containers ran at once, and contracts ran two or three at a time, so the times below are under some contention (the briefs' were too, under other designers' load). Every image and container made was removed at the end; `lab-base-net` and `lab-base-id` kept their IDs (`f7c7b8fa17ea`, `a3033bbeb0ad`). Each contract ran with `files/contract.py`, which does what `labcheck test` does (fresh privileged container with `/sbin/init`, wait for `running` or `degraded`, checks as root each under `timeout -k 5`, the solution as the learner, `docker restart` and every check again, each `wrong/*.sh` in a fresh container) and also times each check. Output is in `base/captured/`.

### 9.1 Building

| Image | Built from | Time |
| --- | --- | --- |
| `m5base-net` (the network base with section 3's changes) | today's `content/lab-bases/net` copied, with `files/net-changes/` | a few seconds (layers 1 and 2 cached; layer 3 is kilobytes) |
| `m5base-ds` | `files/ds/`, `FROM m5base-net` | layer 1 (the archive) about 55 s cold; layer 2 (the two downloads) 16 s; layer 3 about 1 s; the throwaway C stage was cached |
| `m5base-paper` | `files/paper/` | a second (layer 1 cached from the plain labs) |
| `m5base-id` | today's `content/lab-bases/id`, `FROM m5base-net` | 94 s (Keycloak's download and build) |

The first two builds of `m5base-ds` failed and are fixed in the files: the flagd archive holds `./flagd_linux_x86_64`, and `/etc/etcd` must exist on the lab machine for a machine's own folder to be laid over it.

### 9.2 Every kind of machine, booted (`work/smoke`, 14 machines)

One lab with a router, an office, a PostgreSQL primary and a standby seeded with `ds-pg`, PgBouncer, Valkey, three etcd members (one behind a 40 ms link), NATS with JetStream, the shop API, flagd, a chrony time server and a machine with a clock of its own (hardware clock +3 s). Booted to `running` in 3.0 s (`systemd-analyze`: 2.3 s in userspace), and every unit `active`. What answered: `pg db1` (`shop|db1`, the cluster named after its machine); the standby in recovery and `db2|streaming|async` on the primary; PgBouncer passing `select 42` from another machine; Valkey `PONG` from another machine and `valkey_version:7.2.14`; etcd one leader (`e1`), all healthy, a key written on one member read on the far one; `nats server check connection` OK and JetStream on; the shop API logging `10.0.9.2 GET / 404 0`; flagd resolving a flag (`{"value":true,"reason":"STATIC"...}`); `ams` synchronised to `time1` and its clock moved from +3 s to within 0.1 ms of the real time by `clock-follow@`; `name` lines in every machine's `hosts`.

The network base's changes on the same lab: `link e3 eth0 down` then `up`, and `down` then `restore`, each brought back `e3`'s default route and traffic; `cut` blocked both directions and etcd's cut-off member reported `noleader` while the others kept a leader; `restore` mended both; `power db2 off` took its cable down, killed `postgres@db2` and kept its route aside, `power db2 on` brought both back and the standby was streaming again at once; `netlab verify` then said `verified`. After `docker restart`, `ds-firstboot` was skipped (`inactive (dead)`) and the etcd key, the database and the standby were as before.

Memory: the 14-machine lab held 181 MiB just after its checks ran and 149 MiB after a restart (`docker stats`).

### 9.3 Five Module 5 contracts on the base

One lab for each of PostgreSQL, Valkey, etcd and NATS, as asked, and the time debug for the clock kit and PostgreSQL under a machine's own clock. Each was rebased by changing only what the base now does (section 8): the topology's `run` lines in place of `systemctl enable` and hand copies; each machine's own `/etc/valkey`, `/var/lib/nats`, `/etc/postgresql`; `ds-pg` in place of a hand-made seed; and, in consensus's `lib.sh`, **the hand-made re-adding of default routes deleted**, so that its check that pulls two machines' cables and plugs them back relies on the base's fix. Checks, solutions and wrong fixes are the prototypes' own, unchanged.

| Lab | Machines | Prototype's contract | **On `lab-base-ds`** | Wrong fixes | Each failed for | Boot (median) | Memory after the solution |
| --- | --- | --- | --- | --- | --- | --- | --- |
| consistency `build` (PostgreSQL primary and far standby) | 6 | 356 s | **371 s, holds** | 9 | the reason its prototype run gave, each | 2.1 s | 77 MiB |
| partitioning `build` (four-node Valkey Cluster) | 5 | 358 s | **293 s, holds** (after the `--dir` fix of 4.3) | 12 | the prototype's reasons | 1.3 s | 40 MiB |
| consensus `build` (etcd across three sites) | 9 | 673 s | **582 s, holds** (after the logging fix of 4.4) | 9 | the prototype's reasons; `survives-two-machines` passes with no route re-added by hand | 1.6 s | 135 to 151 MiB |
| messaging `debug` (NATS JetStream, three workers, a bank) | 6 | 495 s | **368 s, holds** | 8 | the prototype's reasons | 1.3 s | 65 MiB |
| time `debug` (four time servers, two PostgreSQL with pglogical on their own clocks) | **7** | 584 s | **577 s, holds** | 12 | the prototype's reasons | 2.5 s | **115 MiB** |

**Seven machines:** the time debug, seven machines running six `chrony@`, two `postgres@` with pglogical, one `clock-follow@` and a firewall, held **115 MiB** after its solution's checks (`docker stats`). **Boot:** 1.3 to 3.5 s from `docker run` to `running` for every Module 5 lab here; `docker restart` and the boot after it 4.6 to 5.6 s.

### 9.4 The other bases on the changed network base

| Lab | Base | Contract | Its CI time today (`tools/lab-seconds.json`) |
| --- | --- | --- | --- |
| `csa.sec.federation/example-trace-a-sign-in` (its `ntp` runs `chrony`) | the identity base on `m5base-net`, with section 4.8's `chrony@`, `clock-follow@` and helpers laid over its own | **118 s, holds**: 2 wrong fixes each fail for their reason; `clock-right` passes after the restart | 183 s |
| `csa.net.routing/fill-floating-statics` (a check pulls a cable with `down` and puts it back) | `m5base-net` | **219 s, holds**: 7 wrong fixes | 220 s |

These two also calibrate the CI figures in section 10: the same lab took 1.0 to 1.55 times as long in CI (four at once on a runner) as here (two or three at once on the owner's PC).

## 10. CI time

### 10.1 Today

`tools/lab-seconds.json` (CI run 45248096174, four labs at once on each machine): **296 labs, 42,466 s of contracts, 11.8 hours**; median 70 s, longest 1,277 s (`csa.net.http-semantics/build-shop-edge`). `.github/workflows/labs.yml` runs `labcheck test --all --jobs 4` on 8 shards, so 32 contracts at a time: about 22 minutes a shard plus each shard's base builds, for every pull request that touches a lab, a base or `tools/`, and weekly from nothing. No job sets `timeout-minutes`, so GitHub's 6 hours is the limit.

### 10.2 What Module 5 adds, as the briefs designed it

From each brief's section 11 (measured where the brief says so, estimated by the designer otherwise), whole topics, minutes of contract measured on the owner's PC:

| Topic | Designed | The brief's own trims | **Budget** |
| --- | --- | --- | --- |
| 50 estimation (paper) | 3.5 | 3.5 | 3 |
| 51 latency | 19 | 19 | 12 |
| 52 concurrency | 51 | 40 | 16 |
| 53 availability | 25 | 25 | 12 |
| 54 fallacies | 20 | 20 | 10 |
| 55 consistency | 18 | 18 | 11 |
| 56 replication | 41 | 31 | 14 |
| 57 consensus (build 11, debug 35, four more about 12) | 58 | about 45 | 16 |
| 58 time | 17 | 17 | 10 |
| 59 partitioning | 16 | 12 | 9 |
| 60 caching | 27 | about 16 | 12 |
| 61 messaging | 24 | 13 | 9 |
| 62 failure | 22 | 17 | 12 |
| 63 degradation | 18 | 16 | 10 |
| 64 capacity | 25 | 17 | 11 |
| Checkpoint 5 (Module 4's was 30) | about 30 | | 13 |
| **Module 5** | **about 415 (6.9 h)** | **about 340 (5.7 h)** | **180 (3 h)** |

In CI that is 1.0 to 1.6 times as long (9.4): **about 9 hours as designed**, three quarters of today's whole run again, so a shard's wall time goes from about 22 to about 39 minutes; and one lab, consensus's debug at 35 minutes alone, would take 35 to 55 minutes on one job, longer than any shard's whole share today. With the budget, Module 5 adds about 4 hours in CI and a shard takes about 29 minutes.

### 10.3 The budget

- **A lab's contract, measured alone on the owner's PC:** a build or a debug at most **5 minutes**; the four with a real cluster cut apart (consensus's and replication's builds and debugs) at most **8**; a worked example, fill-in or write lab at most **3**; a paper lab at most **1**. **No lab over 10 minutes**, ever: one lab is one job, and its length is the floor of its shard's wall time.
- **The module: 180 minutes**, per the table's last column, Checkpoint 5 included.
- The writer measures the whole contract (with `labcheck test`) before marking a lab `ready`, as `time:content` is measured for Python exercises, and `tools/lab-seconds.json` is refreshed once the module's first wave is merged, so sharding balances on real numbers.

### 10.4 How to meet it, in order of what it saves

1. **A known-wrong fix names the check it must fail, and only that check runs** (a `labcheck` change, so an amendment to ADR-0018 and an owner's decision). The first comment line of `wrong/x.sh` says `# fails: CHECK-ID`; `labcheck test` applies the fix, runs that one check, and the contract holds only if it fails. The validator refuses a wrong fix without the line or naming a check that doesn't exist. This is also a stronger contract than today's: CI then proves what every Module 5 designer checked by hand and the 2026-12-07 audit asked for, that each wrong fix fails **for its own reason**; today a wrong fix that slips past its own check passes CI if any other check happens to fail. Measured here, with each wrong fix's first failing check standing in for the named one:

   | Contract | Wrong fixes as run | Only the named check | Whole contract, as run | With the change |
   | --- | --- | --- | --- | --- |
   | partitioning build | 216 s | 156 s | 293 s | about 233 s |
   | consensus build | 454 s | 110 s | 582 s | about 238 s |
   | messaging debug | 261 s | 54 s | 368 s | about 161 s |
   | time debug | 442 s | 136 s | 577 s | about 271 s |
   | federation example (Module 4) | 39 s | 34 s | 118 s | about 113 s |
   | floating statics (Module 3) | 161 s | 81 s | 219 s | about 139 s |

   **About half of a Module 5 contract** (1,820 s to 903 s over the four), and a third of a Module 3 one, because Module 5's checks wait for elections, redeliveries, clock sync and load runs, and every wrong fix pays every wait today. On all 296 existing labs it would also save time, unmeasured. The cost: one line in each existing `wrong/*.sh` (about 1,500 files; a script can write most from today's CI output, which names the failing checks), and a check that fails for a reason it was not aimed at is no longer noticed unless it is the named one.
2. **Six known-wrong fixes a build or debug**, each refusing a different shortcut, as the designers' brief's third wave asked; every brief names its drops (replication 13 to 7, availability's debug 14 to 6, the capacity and caching lists). With (1) a wrong fix costs a boot (1 to 3 s) and one check, so this matters less than it did, and the writer keeps a seventh or eighth where it refuses something new.
3. **A checker's grammar cases are unit tests, not wrong fixes.** Estimation's build had 40 wrong sheets, most of them attacks on `sheet-check`'s grammar (`cheat-*`): those run in a second in `tools/tests/test_sheet_check.py`, once, instead of a container each in every lab. A paper lab keeps the wrong fixes that test its own reference. The same for `design-check`, `av-check` and `clock-check`.
4. **Shorter waits:** load runs of 5 s (concurrency, capacity, caching), a measurement that stops once it has its answer (latency's early stop), one wait per check run, fast timers seeded (etcd's `heartbeat-interval`, NATS's `ack_wait`, chrony's `minpoll 0`), and no check that waits out a failure: consensus's debug has two wrong fixes that wait four minutes for a leader that never comes, and its check should give up after 20 s and say so.
5. **Ten shards instead of eight,** if the run is still long after the above: one number in `labs.yml` and the matrix (free on a public repository; a pull request that touches `.github/workflows/` merges only once its branch holds main's copy of the file, because the merge token lacks the workflow scope).

Not proposed: dropping the restart trial for examples (it costs one pass, a few seconds to a minute, and is part of the contract), or running Module 5 only when Module 5 changes (the weekly run would still pay it, and a base change must rerun every lab on it).

## 11. What each topic's writer changes from its prototype

| Topic | On `lab-base-ds` |
| --- | --- |
| all | `run M NAME` lines; `name` lines in place of hand-written `hosts`; `.test` names (the network base's rule) unless the module rules otherwise; `dslib.sh` for helpers; no hand re-adding of routes after `netlab link`; `cut` for a partition |
| 51 latency | `valkey@` reads the machine's `/etc/valkey/valkey.conf` (the prototype read `/usr/local/share/shop/valkey-M.conf`); `budget-check` and `measure` in its scenery folder |
| 52 concurrency, 64 capacity | the base's `shop-api` and its log format (4.6); `loadtest` from `LOADTEST_FROM`; the curve and Amdahl sheets in `sheet-check`'s format |
| 55, 56 consistency, replication | `ds-pg sql`, `ds-pg standby`, `ds-pg blank`; `netlab power` for `lab-power`; `mended` from `dslib.sh`; no `lab-pg-firstboot` (the base's first boot covers it) |
| 57 consensus | `etcd@` as is; `lib.sh` keeps its story helpers, loses `restore`'s route lines (tried) |
| 58 time | `postgres@` in place of `pg@` (its settings in `conf.d/`, access lines at the top of `pg_hba.conf`; tried); the clock kit from the base; `clock-check` in the paper base |
| 59 partitioning | each node's own `/etc/valkey/valkey.conf` in place of the shared `/etc/valkey-lab/` (tried) |
| 60 caching | `db-watch` from the base (`DB_WATCH` names the machine, database and role); the catalog in its scenery folder |
| 61 messaging | `store_dir: /var/lib/nats` (tried); the workers and bank in its scenery folder |
| 63 degradation | flagd and `flagd@` from the base |
| 50, 53, 54, and the paper labs of 55, 58, 59, 62 | `lab-base-paper`; `design-check` with a words file; `tool_intact` as the first check |

## 12. Open questions for the critic, each with a recommendation

1. **The `labcheck` change (10.4, 1).** It is the biggest saving and a change to every lab's contract. **Recommendation:** amend ADR-0018 (the owner's decision, so the queue), build it before Module 5's first lab, and write the `# fails:` lines into existing labs from a CI run's output in one pull request.
2. **flagd (121 MB) in the base or in degradation's own layer.** **Recommendation:** in the base (2.2); move it if disk on a learner's machine is ranked above one shared download.
3. **The clock kit into the network base (4.8).** **Recommendation:** yes, in the same pull request as section 3's changes, with the identity base dropping its copies; that pull request reruns Modules 3 and 4 in the Labs job, which is the proof the federation trial here only samples.
4. **`down` now keeps routes.** Ten Module 3 labs pull a cable with `down`; one was rerun here and held. Any lab whose story wanted routes gone after `up` would change. **Recommendation:** accept; the old behaviour was not how a cable behaves, and the full Labs run on the pull request is the proof.
5. **Scenery in the base (4.7).** It puts a topic's programs where other topics see them. **Recommendation:** accept, by the rule given (two users, or one topic's several labs), each program in a folder named for its owner, sealed by its labs.
6. **A check that stops scenery** (messaging's question 2; degradation; latency). **Recommendation:** accept as the third amendment's exception with a service for a cable, through `with_scenery_stopped`, last in `checks.yaml`, restored in an `EXIT` trap.
7. **`ssl = off` and `local all postgres trust` in every database machine's template.** **Recommendation:** keep; Module 5 teaches no database TLS or authentication, and both were what three prototypes did by hand. A lab that wants either sets it in its own files.
8. **LLVM (121 MB, a hard dependency of `postgresql-16` that nothing uses).** Removing it means an unsupported package state. **Recommendation:** keep it.

## 13. Not verified

- **Nothing ran on a GitHub runner.** The CI figures in section 10 are the briefs' measurements on the owner's PC and the five contracts here, scaled by two Module 3 and 4 labs' ratio to their CI times (1.0 to 1.55). The module's CI spike should run consensus's build, messaging's debug and time's debug four at once on a runner.
- **The `labcheck` change was not built.** Its saving is estimated from each wrong fix's *first* failing check's measured time in these runs; a named check could be a slower one.
- **Modules 3 and 4 on the changed network base:** one Module 3 lab and one identity lab only. The nine other Module 3 labs that use `netlab link ... down`, and Checkpoint 4's `debug-the-staff-sign-in` (the other identity lab with `run ... chrony`), were not run.
- **Not tried on this base:** `ds-pg blank`; a standby built from blank with `pg_basebackup`; `pgbouncer@` under load and its `reload` (seen running and answering only); `with_scenery_stopped`, `requests_by_second`, `mended`, `tool_intact` inside a check (written from the prototypes' helpers, not run); `db-watch`, `inflight` and `loadtest` on this base; `netlab power` on a machine with an etcd member; `name` on a machine whose lab gives its own `hosts` (it is left alone by design); the arm64 pins (checksums recorded, never downloaded).
- **The other ten topics' labs** (latency, concurrency, availability, fallacies, replication, caching, failure, degradation, capacity, estimation) were not rebased; their units and helpers here come from their prototypes but their contracts were not rerun on this base.
- **`conc-check` folded into `sheet-check`:** argued from the grammar, not written or run.
- **`sheet-check` as extended** was not run again here; the capacity designer's comparison over the estimation build's 42 sheets is the evidence.
- **Why etcd's log format follows its parent process** is my reading of what was seen (`setpriv`, which `exec`s, gave journal-native lines; `runuser`, which stays as the parent, gave text); the etcd 3.4 source was not read.
- **Licences** are the packages' `copyright` files' `License:` lines as read in the image; PgBouncer's (ISC-style text, no `License:` line) and psycopg2's (LGPL-3+ heading) were read by eye, and the two pins' from the repositories' licence files through GitHub's API, not from the archives' own `LICENSE` files.
- **Learner minutes** were not measured: no lab was done from its prompt.
- **Image size on a runner** (14 GB of disk) with `lab-base-ds`, `lab-base-id` and the other bases in one shard was not checked; a shard with both large bases holds about 2.7 GB of them.
