# Module 5 brief: Distributed systems for architects

The final plan for Module 5 of the Cloud Solutions Architect track, written by the critic on 2026-12-13 from the fifteen topic briefs of 2026-12-12 and 13 (`docs/plans/cloud-module-5/csa.ds.*.md`), the base design (`lab-base-ds.md`) and the checkpoint design (`csa.m5.checkpoint.md`) of 2026-12-13. Nothing here is in the repository yet.

**How to use it.** This file decides; the designers' briefs hold the detail. Where they disagree with it, this file wins, and each topic's section says where. Everything a topic's section doesn't mention stands as its designer wrote it. [CRITIQUE.md](CRITIQUE.md) lists every problem found, what was done, how much of each brief the critic read (not all of it: read section 0 there before relying on a brief's item lists) and what was re-checked.

The owner's rule decided every judgement call: the best learning experience, then memory retention, then free or inside the $150 Azure credit. Each call is in section 10. **Nothing in Module 5 costs money:** every lab, proof and review runs locally, and no lab touches a cloud account.

Topics are named by id. The spec's numbers (50 to 64) do not change.

## 1. The plan in one screen

- **Fifteen topics, as the spec lists them; no sixteenth.** The failure designer's proposed `csa.ds.transactions` is not added: "choose two-phase commit or a saga" stays in `csa.ds.failure` as one lesson section, four items, an explain line and one element of its design review (section 5). Module 14's `csa.int.workflows` already teaches sagas in depth.
- **One name for the scenery: `shop.test`.** The designers' brief said `.internal`; the network base's README, Modules 3 and 4 and half the briefs say `.test`. Every `.internal` in a prototype becomes `.test`.
- **Two bases and a network base that grows** (section 4). `lab-base-ds` (`FROM lab-base-net`; 1.34 GB) for every lab that runs software; `lab-base-paper` (268 MB, all but 50 kB shared with every plain lab; no `sudo`) for every lab whose proof is a file the learner writes. The network base gains a service registry, a `name` word, `link … down` that gives routes back, `link … cut`, `netlab power` and, in a second step, the machine-clock kit. Modules 3 and 4 are re-proven in CI before either step merges (section 4.1).
- **Paper proofs: four checkers, no more.** `sheet-check` (the estimation brief's, as the capacity brief extended it, plus one fix) for every sum, concurrency's curve sheet included; `design-check` (the fallacies brief's, words from a file, with `cure` lines and `--only`) for every design review and Checkpoint 5's part 2; `av-check` (with `--quiet`) for availability budgets; `clock-check` for event diagrams. Latency's `budget-check` measures a live lab, so it is that topic's scenery, not paper. `conc-check`, `fal-check` and every other variant go.
- **CI: 180 minutes for the module, measured alone on the owner's PC** (section 9), against about 415 as designed. Caps: 5 minutes for a build or debug, 8 for the four with a real cluster cut apart (consensus's and replication's build and debug), 3 for an example, fill-in or write, 1 for a paper lab, 10 for anything, ever. It is met by a `labcheck` change, **a known-wrong fix names the check it must fail, and only that check runs**, which needs a fifth amendment to ADR-0018 (Proposed; the critic re-ran it: the messaging debug's eight wrong fixes took 58 s against 265 s), and by six known-wrong fixes a proof, checker cases moved into `tools/tests/`, and shorter waits. If the owner declines the amendment, the budget is 240 minutes and each proof keeps four wrong fixes (section 9).
- **Every word has one owner** (section 3.4). Two glossaries of written topics change by a sentence: `fail open` (`csa.net.load-balancing`, widened) and `SLA` (`csa.sec.vulnerabilities`, its first sentence general). Module 4 is a sibling of Module 5 in the map (both follow Module 3), so no Module 5 lesson may assume a Module 4 word without saying it in a sentence.
- **Checkpoint 5 is three paper proofs** in one story (Pagewell, a library's e-book lending): the estimate sheet with servers per zone (Part 1, the build), a design review with four planted flaws and eight sound elements (Part 2, the debug), and an availability budget inside a money limit with a real failover's seconds (Part 3). The spec's items 2 and 3 swap so the spec reads as the page does. The checkpoint's gaps in the topics are closed: cure lines in failure's and partitioning's review labs, an estimate in consensus, a multiple in partitioning, one month convention (section 6).
- **Time:** about 4,250 minutes of topics and 180 of checkpoint, about 74 hours (section 2).

## 2. Topic order and real prerequisites

| # | Id | Title | `prerequisites:` | Skills | Minutes | Lab bases |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | `csa.ds.estimation` | Estimation | `csa.m3.checkpoint` | `powers-and-units`, `request-rate`, `storage-sizing`, `bandwidth`, `cost-from-prices`, `sanity-checks` | 240 | paper |
| 51 | `csa.ds.latency` | Latency | `csa.ds.estimation` | `orders-of-magnitude`, `round-trips`, `read-percentiles`, `fan-out-tail`, `latency-budget` | 285 | ds |
| 52 | `csa.ds.concurrency` | Concurrency and queues | `csa.ds.latency` | `amdahl`, `concurrent-or-parallel`, `workers-and-async`, `connection-pools`, `utilization-curve`, `find-the-queue` | 305 | ds |
| 53 | `csa.ds.availability` | Availability math | `csa.ds.estimation` | `downtime-from-nines`, `read-an-sla`, `series`, `redundancy`, `failover-cost`, `replace-first` | 295 | ds (the pair), paper (budgets) |
| 54 | `csa.ds.fallacies` | The fallacies of distributed computing | `csa.m3.checkpoint` | `name-the-eight`, `outage-to-fallacy`, `measure-the-network`, `napkin-the-cost`, `spot-in-a-design` | 255 | ds, paper |
| 55 | `csa.ds.consistency` | Consistency | `csa.ds.latency`, `csa.ds.availability` | `name-the-model`, `see-the-anomaly`, `cap-and-pacelc`, `choose-per-use-case`, `cloud-consistency-options` | 292 | ds, paper |
| 56 | `csa.ds.replication` | Replication | `csa.ds.consistency` | `sync-or-async`, `lag-and-loss`, `build-a-standby`, `quorums`, `conflicts` | 290 | ds |
| 57 | `csa.ds.consensus` | Consensus | `csa.ds.replication` | `quorum-sums`, `elections-and-terms`, `split-brain-and-fencing`, `raft-and-paxos`, `run-a-cluster`, `consensus-in-products` | 320 | ds |
| 58 | `csa.ds.time` | Time | `csa.ds.replication` | `clock-sync`, `wall-and-monotonic`, `latest-write`, `lamport-clocks`, `vector-clocks`, `truetime` | 300 | ds, paper |
| 59 | `csa.ds.partitioning` | Partitioning | `csa.ds.estimation`, `csa.ds.fallacies` | `choose-the-key`, `choose-the-strategy`, `rehash-arithmetic`, `spot-the-hot-partition`, `plan-resharding` | 280 | ds, paper |
| 60 | `csa.ds.caching` | Caching | `csa.ds.latency`, `csa.ds.concurrency` | `choose-a-pattern`, `hit-ratio-math`, `ttl-and-invalidation`, `stop-the-stampede`, `read-the-cache` | 265 | ds |
| 61 | `csa.ds.messaging` | Queues and streams | `csa.ds.concurrency` | `queues-and-streams`, `delivery-guarantees`, `idempotency`, `ordering`, `dead-letters`, `backpressure` | 261 | ds |
| 62 | `csa.ds.failure` | Handling failure | `csa.ds.concurrency`, `csa.ds.fallacies` | `timeouts`, `retries`, `breakers-and-bulkheads`, `load-shedding`, `health-checks`, `distributed-transactions` | 305 | ds, paper |
| 63 | `csa.ds.degradation` | Graceful degradation and feature flags | `csa.ds.availability`, `csa.ds.failure` | `essential-or-not`, `open-or-closed`, `fallbacks`, `flags-and-switches`, `exercise-the-fallback` | 258 | ds, paper |
| 64 | `csa.ds.capacity` | Capacity | `csa.ds.concurrency`, `csa.ds.availability` | `littles-law`, `measured-capacity`, `failure-headroom`, `plan-for-growth`, `autoscaling` | 303 | ds, paper |
| | `csa.m5.checkpoint` | Checkpoint 5: the napkin design | all fifteen | (draws on all) | 180 | paper |

Changes from the designers' lists:

- **Failure gains `csa.ds.fallacies`:** its write lab is a review in `design-check`'s format, which fallacies teaches (partitioning asked for the same, for the same reason). Degradation reaches it through failure.
- **Failure keeps a sixth skill, `distributed-transactions`,** proven by the explain, the review pool and one element of the write lab's review (section 5), not by a lab. Its designer recommended moving it; this plan keeps it (section 10, item 1).
- **Every topic's generated outline says 240 minutes and the checkpoint's 480;** the figures above replace them. They are the designers' estimates after this plan's trims, **not timings of a person**: nobody did any Module 5 lab from its prompt. Five topics are a little over 300 (concurrency, consensus, time at 300, failure, capacity); each has a trim named in section 5, and the cold review times each lab before `estimated_minutes` is fixed.
- **Order:** the spec's. Within the module several orders work (estimation, then latency or availability or fallacies); the prerequisites above are the real ones.

Module 4 is **not** a prerequisite of anything here (the map: 3 → 4 and 3 → 5). A Module 5 lesson that leans on a Module 4 idea (an SLA, MTTR, NTP and time sync, a token, a hash) says it in one plain sentence and links the glossary word; it never assumes the learner met it (section 3.4).

## 3. Rules every Module 5 item follows

Module 3's rules (its brief, section 3) and Module 4's (its brief, sections 3.1 to 3.3) stand: lessons on their own text (ADR-0031), one puzzle, one story with a read source, five to eight placed checks, figures (ADR-0032), typed items where the skill is a name or command, debug prompts that give purpose, symptoms, the number of faults and the rules of the fix and never what or where, allowlists over denylists, no file times, a range for a limit that must stay, pins two weeks old. These add to them.

### 3.1 Nothing in Module 5 asks the learner to program

Shell one-liners, reading a config file, a `calc` line's arithmetic with names and SQL typed into `psql` are allowed (Module 1 taught scripting; Module 4 used `psql`). Python, Go and any other language are not. Three cases the briefs raised are ruled allowed: latency's `write-pctl` (five lines of `sort -n`, `wc` and `sed`, all taught), partitioning's fill-in (seven words in a file of table definitions) and the estimate sheet's `calc` lines. Scenery may be Python the learner never reads; each lesson says once that it is ours where it stands in for real software (the shop API's WSGI file, the catalog's cache-aside, the shoppers' retry settings, the order desk).

### 3.2 Names

- Host names end in **`.test`**: `shop.test`, `db1.shop.test`, `flags.shop.test`. This overrules the designers' brief (section 9) and every prototype that used `.internal`.
- Machines are named by role as the briefs have them; a checkpoint's unfamiliarity comes from its story (Pagewell, Larder, Inkwell, Skyline), not from new tools.
- The identity base's `stock-api` is taken: fallacies' service is `stock-svc`.
- `message broker`, never bare "broker", which is the finance track's word.

### 3.3 Checks, wrong fixes and their attacks

- **Every wrong fix of a Module 5 lab starts `# fails: CHECK-ID`** (ADR-0018's fifth amendment, Proposed). Its named check must refuse it **by its answer, every time**: not by running out of time, and not by chance. A check whose verdict depends on which worker or node takes a message is written so every worker takes one (send until each has, or read who took each). The writer runs `labcheck test` three times before `ready`.
- **Every check stands alone:** it waits for what it needs itself (`wait_until` from `dslib.sh`), because under the amendment it may be the first command after boot. The critic ran each of the messaging debug's five checks alone, first, on a solved lab: all passed (CRITIQUE section 5).
- **No check waits out a failure.** A check that waits for a leader that never comes, or a sync that never happens, gives up after at most 20 s and says what it saw (consensus's debug had two wrong fixes that waited four minutes each).
- **A check may stop a scenery service and start it again** (the amendment's item 5, through `with_scenery_stopped`): last among checks that need the service, restored in an `EXIT` trap, waits until the service is active, has its own `timeout:`. It never touches what the learner made. This covers messaging's backlog check, degradation's `away`/`back`, consistency's paused replay and latency's `frankfurt-takes-over`.
- **A cut is `netlab link M IF cut`** (both ways, undone by `restore`), a pulled cable `down`/`up`, a machine that dies `netlab power M off|on`. A check that cuts twice waits for `mended` between the cuts.
- **Count at scenery the learner doesn't configure** (a broker's own counters, a database's statistics, the catalog's counter, the shop API's journal), never at a log the learner's configuration can switch off (caching's K7). A cache's copies survive a restart, so a check never reuses a key.
- **Paper labs' first check is `tool_intact`** on the checker and its words files (Python's `hashlib`), and the paper base has no `sudo`; a wrong fix that "replaces the checker" stays, as one line, to prove the hash check.
- **Proof checks that would teach go `--quiet`.** A `facts`, `answer`, `design` or per-flaw check in a proof prints one fixed sentence ("not yet: the word, the number or the cure"), never which of them is wrong; `reads` and `sums` stay the learner's own self-checks and speak plainly. Found by the critic: Checkpoint 5's per-flaw checks said "a cure does not answer the flaw", which tells the learner the word and the number are right and lets them try the fifteen cures in turn (section 6).
- **Measured thresholds sit in the middle of a measured gap,** and every load-based check's gap is measured ten times with four labs at once in the CI spike (P5) before the lab is `ready`. Load runs are 5 s where the gap allows.

### 3.4 Terms: who defines what

The rule (Module 4's 3.5): a term has one owner across all content; any other topic says it in a plain sentence and the app links the owner's entry. Terms already owned by written topics, found by searching every `glossary.yaml` on 2026-12-13, are used and never redefined: **percentile, headroom** (`csa.hw.cores-memory`), **health check, fail open, hysteresis, draining** (`csa.net.load-balancing`), **idempotent, idempotency key, shared cache, conditional request** (`csa.net.http-semantics`), **idempotency** (`csa.linux.scripting`), **TTL** (`csa.net.layers`), **round-trip time** (`csa.net.transport`), **CDN, memory hierarchy, negative caching, page cache, queue depth, IOPS**, **NTP, time server, time sync, leeway** (`csa.sec.federation`), **SLA, MTTR** (`csa.sec.vulnerabilities`), **hash** (`csa.sec.crypto`), **failure rate, rate limiting** (`csa.net.troubleshooting`), **throttling** (`csa.linux.cpu`), **broker** (`fin.markets.trading`), **median** (`ml.math.probability-and-statistics`).

| Term (claimants) | Owner | The others |
| --- | --- | --- |
| **quorum** (56, 57) | `csa.ds.replication`: "the least number of copies that must answer for an operation to count; a majority quorum is more than half" | 57 owns `split brain`, `leader election`, `fencing token`, `witness`, `lease` and uses `quorum` |
| **SLO** (51, 53) | `csa.ds.availability` (alias service level objective), with `service credit`, `MTBF`, `mean time to recover` (no `MTTR` alias), `availability zone` (alias zone), `region`, `failure domain`, `single point of failure` | 51 says SLO in a sentence for a latency target; `csa.ops.slos` (Module 15) later owns SLI, error budget, burn rate |
| **SLA** (53, Module 4) | `csa.sec.vulnerabilities`, **its definition widened** (section 3.5) | 53 teaches the availability kind in its own words |
| **MTTR** | stays `csa.sec.vulnerabilities` ("mean time to remediate") | 53's lesson says once that the same letters mean "mean time to recover" in availability, and defines that phrase |
| **fail open** (63, load balancing) | `csa.net.load-balancing`, **widened** (section 3.5) | 63 owns `fail closed`, `fail-safe`, `fail fast`; 62 says "fail fast" unbolded |
| **`synchronous_commit`** (55, 56; a setting, not a glossary word) | 55 teaches the five levels as a client's consistency choice | 56 teaches `synchronous_standby_names`, building the pair, and what each level loses on failover; neither lab asks for the other's setting |
| **partition** (55, 59) | 59 owns `partition` (alias shard) and `partition key` | 55 owns the phrase `network partition`; the longest match wins in the app; no topic defines the bare word twice |
| **warm-up** (51, 64, 60) | 64 owns `instance warm-up` (aliases instance warmup, initialization period); 60 owns `cache warming`, with **no** `warm-up` alias | 51 says "the first requests are slower" in plain words, no entry |
| **in flight** (64, 61) | 64 (with Little's law) | 61's is "unacknowledged" in plain words inside `acknowledgement`'s entry |
| **bounded queue**, **backpressure** (62, 61) | 61 | 62 owns `load shedding`, `admission control`; each lesson names the other's in a sentence |
| **backlog** (52's alias for the listen queue, 61) | 61 (alias consumer lag) | 52's `listen queue` keeps `accept queue` as its alias and drops `backlog` |
| **round trip** (51, 54) | 51 (a countable crossing) | 54 uses it; `round-trip time` stays `csa.net.transport`'s |
| **latency**, **response time** (51, 52) | 51 owns `latency` with alias `response time` | 52 writes "wait plus service" in plain words |
| **load test**, open and closed load (64, 52) | 64 | 52 says open and closed in plain words where its labs need it |
| **distributed system** (50, 54) | 50, in its module opening | 54 owns `fallacy of distributed computing`, `partial failure`, `chatty`, `administrative domain` |
| **N+1**, **N+2** | 64 | `csa.net.load-balancing`'s estimates link it |
| **autoscaling** | 64 (judgement and numbers) | a later compute module owns setting one up |
| **game day** | 63 | Module 22 builds on it |
| **cache** | 60 (first glossary entry; `csa.net.http-semantics` bolds it without one) | |
| **message broker** | 61 | |
| **stale read** (55), **stale copy** (63) | each its own phrase | 60 says "stale" plainly; `fresh`/`stale` as HTTP's words stay `csa.net.http-semantics`' lesson words |

Each brief's own list in its section 2 stands for every term not in this table.

### 3.5 Glossary changes to topics already written

Each is a one-line edit made in the pull request of the Module 5 topic that needs it, with the written topic's `rev` unchanged (a glossary is not graded):

1. `csa.net.load-balancing/glossary.yaml`, **fail open:** "Letting requests through as if a check had passed when the check can't give an answer, as AWS's load balancers do when every server fails its health checks." (degradation's wording, kept).
2. `csa.sec.vulnerabilities/glossary.yaml`, **SLA:** "Service-level agreement: a provider's written promise of a level of service, with what it pays when the promise is missed, such as a cloud's monthly uptime and its service credit. In vulnerability management, the time a policy allows between finding a flaw and fixing it."
3. `csa.net.layers/glossary.yaml`, **TTL**, caching's request: "…in DNS, or for any cached copy, the seconds an answer may be kept." One clause.

### 3.6 One month, said twice

A bill's month is **730 hours** (the clouds' calculators: AWS's page read as text by the critic's checker, section CRITIQUE 3); a downtime budget's month is **30 days, 43,200 minutes**, as the availability brief chose. The clouds' SLAs count a calendar or billing month; the lessons say so in one sentence. Estimation owns the four numbers (seconds in a day, minutes in a 30-day month, 730 hours, seconds in a year) and teaches them in its part 1; availability uses them. Every item states which month it means. The checkers' tolerances (2% on a review's minutes, 15% on a bill) accept either, so a learner who carries 730 hours into a downtime sum (43.8 for 43.2) is not failed, and is told in the lesson why both exist.

### 3.7 Estimates

Every estimate keeps ADR-0024's 30% cap; no `factor` tolerance is asked for (estimation's question 1: "within a factor of 2" is met on the sheet, where the learner chooses inputs; the spec's line says so, section 12). Made-up price sheets say `amounts: made-up`; real prices carry `prices_as_of` and are read again on the day of writing. Every calculation skill has at least three estimates with variants where the sum allows, worked through the validator and `tools/make_variant.py` (no designer ran either: section 11).

## 4. The lab bases, final

The base design (`lab-base-ds.md`) stands, with these decisions on its section 12.

### 4.1 The network base's changes, and how they are proven

Accepted as designed: the service registry (`services.d/`), `name ADDRESS NAME…`, `link M IF down` saving and restoring a machine's own routes, `link M IF cut`, `netlab power M off|on`, `lab-enter` binding every registered state folder, the `not-here` advice. Two README lines go with them (`down` is now safe; `cut` is the partition word).

**In two pull requests, each proven before it merges:**

- **PR N1, the plumbing** (everything above). Touching `content/lab-bases/net/` reruns every lab on `net` and `id` in the Labs job (ADR-0018, fourth amendment's consequence). **Proof:** that run green on every Module 3 and Module 4 lab, read in full before merging, with the ten Module 3 labs that use `netlab link … down` listed in the pull request by name and each one's contract time against `tools/lab-seconds.json` (a lab that got much faster or slower is looked at: the change is to what happens after `up`). The critic's own rule for reading it: a red identity lab on a re-run counts as red (Module 4's flake memory says read the log, don't retry blindly). Before opening it, the builder runs locally the three labs the base designer did not run and that use `down` with a routing protocol (BGP steering's, IPsec's and Checkpoint 3's cloud-link lab), because a route given back with `proto boot` beside FRR's own is the one interaction nobody watched.
- **PR N2, the clock kit** into the network base (`chrony` and `faketime` from the archive, the two preloads, `machine-clock`, `machine-clocks.service`, `chrony@` with `chronyd-machine` and `clock-follow@`), the identity base dropping its copies, **one `chrony@` for both bases** (the time brief's, which on a time server runs the identity base's exact command). **Proof:** the Labs run green on all thirteen identity labs, Checkpoint 4's `debug-the-staff-sign-in` among them (the only identity lab besides federation's example with `run … chrony`, and the base designer did not run it); and, locally, the time debug booted twenty times with every clock within its check's limit (the time brief's L8: one boot in six once left a clock 8 ms off, cause unknown). N2 merges after N1 and before `csa.ds.time` is written. Until it merges, `lab-base-ds` carries byte-identical copies with a test that they match, as the base design says.

### 4.2 `content/lab-bases/ds/` (`lab-base-ds`, `FROM lab-base-net`)

As designed: Ubuntu 24.04's packages of the base design's 2.1 (PostgreSQL 16 with pglogical, PgBouncer, psycopg2, Valkey 7.2 under `eatmydata`, etcd 3.4.30, NATS server 2.10.7, Gunicorn with gevent, python3-redis, `hey`, `httperf`, chrony, libfaketime); the two pins (`nats` 0.5.2, flagd 0.19.0) by version and SHA-256; one unit per service at the real paths; `ds-pg`; `ds-firstboot`; `dslib.sh`; scenery shared by the rule "two users, or one topic's several labs", each in `scenery/<owner>/`. Decisions on the base design's questions:

| # | Question | Decision |
| --- | --- | --- |
| 2 | flagd (121 MB) in the base | **In the base.** One download per learner and shard; disk is not the scarce thing (an identity lab already asks 1.4 GB). |
| 5 | Scenery in the base | **Accepted** by the rule given. Each program is written into the base by its owner topic's first writer, from the prototype named. |
| 6 | Checks that stop scenery | Accepted, and written into the ADR amendment (item 5) rather than read into the third amendment. |
| 7 | `ssl = off`, `local all postgres trust` | **Kept.** Module 5 teaches no database TLS or authentication; a lab that wants either sets it. |
| 8 | LLVM (121 MB) | **Kept** (a hard dependency). |
| — | etcd 3.4.30 from the archive, not a pinned 3.5 | **3.4.30**, as the consensus brief recommended; each lesson says which behaviours are 3.4's (no pre-vote by default, its log format). |
| — | Access-log format | `%(h)s %(m)s %(U)s %(s)s %(M)s` (caller first); concurrency's checks count with `requests_by_second`. |
| — | NATS or RabbitMQ | **NATS**, for the deduplication window a learner watches close; the lesson says how the clouds' dead letters differ (they move the message; NATS announces it). |

**Before any topic depends on a helper the base designer wrote but did not run** (`ds-pg blank`, `pg_basebackup` from blank, PgBouncer's reload under load, `with_scenery_stopped`, `requests_by_second`, `mended`, `tool_intact`, `db-watch`, `inflight`, `loadtest` on this base, `netlab power` on an etcd member), that topic's first writer runs it in a probe lab and adds a test or a line to the README.

### 4.3 `content/lab-bases/paper/` (`lab-base-paper`)

As designed: Module 3's plain first `RUN` byte for byte, then the four checkers (`sheet-check`, `design-check`, `av-check`, `clock-check`), root's and 755, `/etc/design-check/`, and `/etc/sudoers.d/learner` removed. Each checker formatted for Python 3.12 and with its test in `tools/tests/` from its prototype's cases. The checkers' versions:

- **`sheet-check`:** the capacity brief's extension (`ceil`, `max`, `min` in a sum; `measured`; `ms`; `agree`), **plus the checkpoint designer's gap 5:** an `assume` line is matched to the reference's slot **by name** when two slots share a dimension (a peak factor `x` and a hit ratio `%` collided). With that fix, Checkpoint 5's fresh version B may make the hit ratio an assumption again; until it is built and tested, B gives it as a fact, as designed. Concurrency's two sheets are rewritten in this format by its writer (the fold of `conc-check` was argued, not run: if Amdahl's or the curve's sum can't be written, the writer adds a line kind with its test, never a second checker).
- **`design-check`:** the checkpoint designer's version (`cure` lines and their words file, the `cures` part, `--only`, "flaw" in its sentences), with **`--quiet` for `found`, `sums` and `cures`** (section 3.3). No words built in: with no words file it stops with status 2.
- **`av-check`:** the availability prototype plus `--quiet`, tried by the checkpoint designer on every wrong budget.
- **`clock-check`:** the time prototype.

### 4.4 Kernel and runner needs

All seen on Docker Desktop 29.10.1 on the owner's PC. **Nothing in Module 5 has run on a GitHub runner.** The CI spike (P5) settles each row.

| Need | Who | Docker Desktop | Runner |
| --- | --- | --- | --- |
| Load tests four at once on four CPUs (`httperf --hog` spins a core) | concurrency, caching, failure, capacity, latency | gaps measured on one lab at a time | **untried; the main risk to thresholds** |
| `sch_netem` delays and loss | latency, fallacies, consistency, consensus | works | works (Module 3's spike) |
| libfaketime, `daemon-timestamps.so`, `clock-follow` under chronyd | time | works (L8 seen once) | untried; the identity base found `/dev/shm` behaves differently |
| `eatmydata` under `lab-enter` | partitioning, caching | works | untried |
| `@ih` matching in nftables | failure | works | untried |
| Elections timed against a round trip | consensus | works | untried |
| Disk: `lab-base-ds` 1.34 GB beside `lab-base-id` 1.35 GB in one shard | all | fine | 14 GB a runner; about 2.7 GB of bases |

## 5. The topics

Each section names the designer's file and lists only what changes. "CI cap" is the contract a lab may take measured alone on the owner's PC with the amendment; "drop" names wrong fixes or labs cut. "Lesson" gives the story's source and whether the critic re-read anything; every designer's puzzle and `<Check>` list stands.

### `csa.ds.estimation` ([brief](csa.ds.estimation.md))

- **As designed,** on `lab-base-paper`. Owns `distributed system` and the module's opening paragraph; owns the four time numbers of section 3.6, including **minutes in a 30-day month (43,200)**, which availability needs.
- **Wrong fixes:** the build ships twelve (`average-not-peak`, `one-copy`, `installs-as-daily-users`, `bytes-not-bits`, `day-of-reports-as-month`, `noun-mismatch`, `one-year-kept`, `peak-of-ten`, `size-as-a-given`, `data-out-left-out`, `brief-edited`, `checker-replaced`); the rest of the 40, the four `cheat-*` included, become cases in `tools/tests/test_sheet_check.py`. The debug keeps its ten.
- **Not run:** the example, fill-in and write as labs; the full fuzz (a third ran). All three run before the lesson.
- **Lesson.** Story: Pokémon GO's launch, 2016 (Google Cloud Blog, read by the designer). The lesson's price table is dated; the critic's checker re-read S3's $0.023 and the 730 hours (confirmed).
- **Minutes:** 240. **CI cap:** 1 minute a paper lab; **about 3** for the topic.

### `csa.ds.latency` ([brief](csa.ds.latency.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (Valkey's file at the machine's `/etc/valkey/valkey.conf`; `budget-check` and `measure` in its scenery folder, root's and mode 700).
- **Owns** `latency` (alias response time), `round trip`, `tail latency`, `p50`, `p99`, `fan-out`, `latency budget`, `hop`, `throughput`, `hedged request` (one sentence; the mechanism is failure's), `edge`. **Not** `SLO` (availability's), **not** `warm-up` (section 3.4), **not** `percentile` (retrieved from `csa.hw.cores-memory`).
- **Trims as designed:** `measure` stops early once the median is twice the limit; the debug drops `not-restarted.sh` and `no-reuse.sh`; the build keeps six wrong fixes.
- **Not run:** the example, fill-in and build as labs (the build's Singapore, Tokyo and Frankfurt numbers were never set up). The build's contract runs before the lesson.
- **Checkpoint:** no planted latency flaw (`chatty` is a distractor word only).
- **Lesson.** Story: Discord's cache and its p99, **read by the designer only through a 250-word summary**: the writer reads the post itself, or tells GitHub's 2018 slow cross-country path instead.
- **Minutes:** 285 (283 and the TLS-1.2 paragraph's question). **CI cap:** 5 each proof; **about 12** for the topic.

### `csa.ds.concurrency` ([brief](csa.ds.concurrency.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (the base's `shop-api`, its log format, `loadtest`).
- **`conc-check` is folded into `sheet-check`** (4.3); the curve sheet and the pool write are written in the sheet's format and their journal checks stay.
- **Trims:** the curve sheet loses its third rate; `mcq-cloud-poolers` and `est-two-share-a-queue` review-only; load runs of 5 s; six wrong fixes in the build; `apache2-utils` is not in the base (nobody needs `ab`).
- **Not run:** worked example, fill-in, both writes, build, review labs as labs; a second PostgreSQL machine. The build's contract runs first.
- **Owns** `utilization`, `service time`, `arrival rate`, `queueing delay`, `listen queue` (alias accept queue; **not** backlog), `connection pool`, `connection pooler`, `thread pool`, `worker`, `event loop`, `async I/O`, `Amdahl's law`. Says "in progress at once" and that capacity names it Little's law.
- **Minutes:** 305. **CI cap:** 5 each proof; **about 16** for the topic (its own shard if the spike says so).

### `csa.ds.availability` ([brief](csa.ds.availability.md))

- **Skills, ladder, proofs, review pool:** as designed: the pair labs on `lab-base-ds` (HAProxy, `avprobe`, `shop-app`), the budget labs on `lab-base-paper` with `av-check`.
- **Owns** the terms in section 3.4's SLO row; **SLA** is taught in its own words against the widened Module 4 entry (3.5).
- **Wrong fixes:** the build keeps six (of seven plus four to add); the debug six (of fourteen; the "four of five" set to two).
- **Not run:** the worked example and debug as labs; the fill-in and write in containers; `inter 10s fall 3` (the debug's seed). The debug's contract runs first.
- **Overlap with `csa.cloud.slas`** (Module 8): this topic owns every sum and enough reading to know an SLA is not a forecast; 96 owns the fine print.
- **"Before your first Module 5 lab on `lab-base-ds`"** goes on whichever ds lab the walk meets first: latency's worked example in the spec's order (machines, `on`, `run` lines, the journal, how to cut and mend). Availability's example carries a two-line note for the pair.
- **Facts re-read by the critic's checkers:** Azure VMs 99.99% across zones, 99.95% in an availability set, 99.9/99.5/95% single VM by disk (the SLA document of 1 December 2026); EC2 99.99% and 99.5% with the six-minute rule; Compute Engine's tiers; the SRE book's 52.56 minutes. All confirmed. Add: Azure's availability-set SLA "does not apply to Availability Sets leveraging Azure shared disks".
- **Lesson.** Story: S3's 2017 outage (the series sum made visible). AWS's five SLA pages were read by the designer through a summary only; the writer reads each as text.
- **Minutes:** 295 (292 plus the shared-disk sentence and the 730-hour note). **CI cap:** pair labs 5, budget labs 1; **about 12**.

### `csa.ds.fallacies` ([brief](csa.ds.fallacies.md))

- **Skills, ladder, proofs, review pool:** as designed. Its network labs start `FROM lab-base-ds` (they need nothing from it, but one base for the module's software labs keeps the walk simple); the review lab on `lab-base-paper` with `design-check` and the eight words in its words file.
- **`stock-svc`** answers in one piece (`TCP_NODELAY`); the lesson, puzzle and figure use the measured crossing count.
- **Trims:** the write lab's `slow-calls` at 100 calls; its ranges fixed after three more runs at the labs' own loss.
- **Not run:** any contract. Every lab runs its contract first. **The quotations in section 5 came back through a summarising fetch**: the writer reads each incident's page as text (the critic's checker confirmed GitHub's 2018 DDoS figures and Google's MTU as text).
- **History:** both accounts of the list's origin in three sentences; no item on a year or a name beyond "Sun, early 1990s, Deutsch".
- **Fallacy 7's outage:** Kinesis 2020 for the machine cost; Prime Video told in two sentences as InfoQ's report.
- **Minutes:** 255. **CI cap:** about 10.

### `csa.ds.consistency` ([brief](csa.ds.consistency.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (`ds-pg standby`, `cut`, `name` lines; the base designer's rerun of its build held in 371 s). Owns `synchronous_commit`'s levels as consistency options (3.4).
- **Prerequisites:** `[csa.ds.latency, csa.ds.availability]` (fallacies is not needed: its 2018 GitHub partition is one sentence here).
- **Checkpoint:** no planted consistency flaw; E10 (a stale count that is fine) is a sound element with `stale-read` as a tempting word.
- **Not run:** example, fill-in, review lab as contracts; the build's second story.
- **Facts re-read:** Cosmos DB's bounded staleness minimums (10 writes or 5 s in one region; 100,000 or 300 s across regions) and DynamoDB's multi-region strong consistency in exactly three Regions: confirmed as text.
- **Minutes:** 292. **CI cap:** 5 each proof (about 310 and 330 s as designed, under half with the amendment); **about 11**.

### `csa.ds.replication` ([brief](csa.ds.replication.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (`ds-pg`, `netlab power` in place of `lab-power`, `mended`, the base's first boot in place of `lab-pg-firstboot`). Owns `quorum` (3.4). `conflicts` is proven by the explain and the review pool, as designed.
- **Wrong fixes:** build 13 to 7, debug 10 to 6. **CI cap:** 8 each.
- **`netlab power M on` was tried once** (a standby streaming again at once); `example-two-leaders`' `lab-rule` was never prototyped: both are tried before the lesson.
- **No leaderless lab;** quorums are sums and PostgreSQL's `ANY k`.
- **Checkpoint:** lost writes = rate × lag, the synchronous second-zone standby as the cure for a database that is a single point of failure, and that cross-region copies are asynchronous unless paid for, as the designer listed.
- **Facts re-read:** Cloud SQL HA's synchronous zonal disks and "about sixty seconds" of failover (the page adds that it "might differ"; say so); `wal_sender_timeout` 60 s. Confirmed.
- **Videos:** neither watched; the writer watches both before choosing `resources[0]`.
- **Minutes:** 290. **CI:** about 14.

### `csa.ds.consensus` ([brief](csa.ds.consensus.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (etcd 3.4.30; the base's `link … up` gives routes back, so the checks' hand-made route re-adding goes: the base designer's rerun held without it).
- **Owns** `split brain`, `leader election`, `Raft`, `Raft term`, `election timeout`, `heartbeat`, `fencing token`, `fencing`, `lease`, `witness`, `failure detector`, `Paxos`, `Zab`, `safety`, `liveness`; **uses** `quorum` (replication's).
- **Added, for Checkpoint 5:** one estimate, `est-two-zone-quorum-minutes`: "a store of four members, two in each of two zones, each zone up 99.9%; minutes in a 30-day month with no majority", answer 86.4 (exactly 86.3568; within 2%), mistakes 43.2 ("counted one zone") and 0 ("thought four members survive a zone"), two variants (three zones of 2, 2, 1 at 99.95%: a zone of 2 lost still leaves 3 of 5, so only two zones down together counts; the writer works it through `make_variant.py`). It goes in the review pool under `quorum-sums`.
- **CI:** build cap 8 (drop the ready key and its wrong fix; fold `survives-two-machines` into `survives-a-site`); **debug cap 8: no check waits more than 20 s for a leader**, so the two wrong fixes that waited four minutes each fail in under 30 s by the check's own answer. Debug 2,111 s as designed; the writer measures it again after the change and the amendment, and if it is still over 8 minutes drops wrong fixes to six.
- **Trims to 320:** `mcq-multi-paxos`, `mcq-safety-liveness`, `mcq-up-to-date` review-only. Its two worked examples stay (the writer confirms the validator takes a second `example` stage, as Module 3's topics have); if not, `example-two-primaries` becomes a fill-in's preamble.
- **Fencing by doing** is not proven by a lab (a fencing program is code); `split-brain-and-fencing` is proven by the explain, items and Checkpoint 5's sound element E12.
- **Facts re-read:** etcd's 100 ms heartbeat and 1,000 ms election timeout with the ten-times-round-trip rule; 3.4.30's randomised timeout line in `raft.go`. Confirmed.
- **Minutes:** 320. **CI:** about 16.

### `csa.ds.time` ([brief](csa.ds.time.md))

- **Skills, ladder, proofs, review pool:** as designed: the clock labs on `lab-base-ds` with the one `chrony@` (4.1, N2) and `postgres@` in place of `pg@`; the build and paper write on `lab-base-paper` with `clock-check`.
- **Does not start before PR N2 merges** (the clock kit's home). Owns the terms its brief lists; `NTP`, `time server`, `time sync`, `leeway` are `csa.sec.federation`'s, a Module 4 topic the learner may not have done, so the lesson defines each in a sentence as it first uses it.
- **Trims to 300:** `write-sync-the-till` becomes a review lab, not a practice rung; the debug keeps eight wrong fixes.
- **pglogical diverges rather than losing a write:** kept; the lesson says both outcomes exist.
- **Facts re-read:** Spanner's ε (1 to 7 ms, 4 ms on average; the 30 s poll and 200 µs/s drift) and CockroachDB's 500 ms default with nodes stopping at 80% (the 250 ms advice is for multi-region clusters only: say so). Confirmed.
- **"27 leap seconds"** is from memory: the writer counts them.
- **Minutes:** 300. **CI:** about 10 (the build is a paper lab: 1).

### `csa.ds.partitioning` ([brief](csa.ds.partitioning.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (each node's own `/etc/valkey/valkey.conf`; `--dir` from the unit: the base designer's rerun held in 293 s); the write lab on `lab-base-paper` with `design-check`.
- **Added for Checkpoint 5** (its gaps 1 and 3): the write lab `write-review-the-ticket-seller` adds a **`cure` line** for each finding, with its own cures file (`write-sharding compound-key more-nodes rebalance bigger-node`, at least one wrong for each flaw); the lesson says once that a hot node's **share** and its **multiple of an even share** are the same fact (multiple = share ÷ even share; 62.5% of 4 nodes is 2.5 times); and a separate estimate, `est-hot-multiple` (the busiest partition's load as a multiple of an even share, from a stated hot key and its partition count), under `spot-the-hot-partition`, with the share as its mistake. Not a variant of `est-hot-share`: it asks a different question.
- **Wrong fixes:** build and debug six each (of twelve). **Threshold:** keep 40%, and make the debug's story hotter so kv1 doesn't start at 41.9%.
- **The word `hot-partition`** covers a hot key, a monotonic key and skew, as the designer asked.
- **Facts re-read:** DynamoDB's 3,000 read and 1,000 write units a partition (read by the critic in the saved page), Cosmos DB's 20 GB and 10,000 RU/s a logical partition, 50 GB a physical one, and the cross-partition query's 2 to 3 RU a physical partition (the page writes "RU/s" once; the lesson says RU). All confirmed.
- **Minutes:** 280. **CI:** about 9.

### `csa.ds.caching` ([brief](csa.ds.caching.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (`db-watch` from the base; the catalog in its scenery folder, used also by failure's miss path and degradation's stale-on-error if their writers take it).
- **Owns** `cache`, `cache hit`, `cache miss`, `hit ratio`, `working set`, the six patterns, `invalidation`, `eviction`, `LRU`, `cache stampede`, `request coalescing`, `stale-while-revalidate`, `TTL jitter`, `cache warming` (no `warm-up` alias), `cold cache`. TTL is `csa.net.layers`' (3.5's clause).
- **Trims:** `app-load 400 5`, the edge's lifetime 5 s to 3 s, two wrong fixes each proof dropped. **CI cap:** 5 each (602 and 555 s as designed).
- **Checkpoint:** E6 (sessions in one Valkey server) is judged as a single point of failure; it is **not** mapped to `choose-a-pattern` (a session store is not a cache), so caching gives no `test_skills` to Part 2.
- **Facts re-read:** ElastiCache's 99.99/99.9/99.5% SLA tiers, its Redis retirement dates, nginx's `proxy_cache_lock_timeout` of 5 s. Confirmed.
- **Minutes:** 265. **CI:** about 12.

### `csa.ds.messaging` ([brief](csa.ds.messaging.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (NATS from the base, `store_dir: /var/lib/nats`, the pinned CLI; the base designer's rerun of the debug held in 368 s and the critic's in 377 s).
- **`write-stock-in-order` is built** (7.7), so ordering is proven by doing: 261 minutes.
- **Owns** `message broker`, `backlog`, `backpressure`, `bounded queue`, `deduplication window`, `poison message`, `dead-letter queue`, `visibility timeout`, the three delivery words, `ordering key` and the rest of its list; `idempotency key` stays `csa.net.http-semantics`' (the lesson widens it in a sentence: a message's key is the business's id).
- **Wrong fixes:** debug keeps its eight, each with its `# fails:` line (the critic's run: all eight refused by their named check, 58 s); the build trims nine to six. The two wrong fixes whose refusal depends on which worker takes a copy (`shared-file-only`, `key-message`) were refused in every one of the critic's repeats (CRITIQUE 5), but the check still rests on chance: `resent-order-not-charged` sends until each worker has handled a copy.
- **The backlog check stops the workers** (ADR-0018 fifth amendment, item 5).
- **Facts re-read:** Service Bus's duplicate detection (10 minutes by default, 20 s to 7 days), SQS's retention (4 days; 1 minute to 14 days) and its 30 s visibility timeout. Confirmed.
- **Minutes:** 261. **CI:** about 9.

### `csa.ds.failure` ([brief](csa.ds.failure.md))

- **Skills:** the five designed **and `distributed-transactions`**, kept here (section 10, item 1). **Prerequisites:** `[csa.ds.concurrency, csa.ds.fallacies]`.
- **`distributed-transactions` without a lab:** a lesson section of about 500 words (2PC's two phases and the in-doubt participant that blocks while the coordinator is gone; PostgreSQL's `PREPARE TRANSACTION` shown, not run; a saga's steps and compensations, orchestration against choreography, the pivot step, no isolation; choosing), four items (two quick, one estimate of what blocks and for how long, one choice between the two for a stated business), a required explain rubric line, two review questions, and **one element of the write lab's design review** (a checkout that holds a two-phase commit across three services' databases, judged with a word `blocking-commit` and the cure `saga`). Module 14's `csa.int.workflows` builds sagas on the clouds; the lesson points there. The 2PC worked example with two databases is not built.
- **Added for Checkpoint 5** (gap 1): the write lab `write-review-the-ticket-sale` adds a **`cure` line** for each finding, with its own cures file (`retry-budget one-retry-layer circuit-breaker backoff longer-timeout autoscale saga`), so the format is practised before Part 2 proves it.
- **Scenery:** one shop program for concurrency, capacity and failure (concurrency's launcher with failure's stutter, blip and counters).
- **Trims:** the build's drops as designed; the debug folded (6.5 minutes estimated, so its cap applies and its writer measures it).
- **Not run:** the debug as a lab (its checks, `stock-orders`, its wrong fixes); the build's final thresholds (0.5, 1.6). Both run before the lesson, and the build's contract goes in the CI spike with four at once.
- **Facts re-read:** the AWS SDKs' retry defaults (3 attempts, 50 and 1,000 ms bases, 20 s cap, 500/14/5 tokens, and the opt-in `AWS_NEW_RETRIES_2026` banner: date every item that uses it) and nginx's `max_fails` 1 and `fail_timeout` 10 s. Confirmed.
- **Minutes:** 305 (291 and the transactions section). **CI:** about 12.

### `csa.ds.degradation` ([brief](csa.ds.degradation.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` (flagd from the base, `flagd@` with `HOME`); the review lab on `lab-base-paper` with `design-check`.
- **Owns** `fail closed`, `fail-safe`, `fail fast`, `graceful degradation`, `degraded mode`, `fallback`, `feature flag`, `kill switch`, `game day` and its list; `fail open` is load balancing's, widened (3.5).
- **Checkpoint:** none of its flaws is planted. Its rule "access, money and data fail closed" is why Part 2 does **not** accept `make-it-soft` as a cure for the session store (section 6).
- **Facts re-read:** nginx's `inactive` 10 minutes; Google's incident times. Confirmed.
- **Lesson.** Knight Capital is not used (no primary source read).
- **Minutes:** 258. **CI:** about 10 (build 429 s and debug 315 s as designed, under the caps with the amendment).

### `csa.ds.capacity` ([brief](csa.ds.capacity.md))

- **Skills, ladder, proofs, review pool:** as designed, on `lab-base-ds` and `lab-base-paper` (the N+2 sheet).
- **Owns** `Little's law`, `in flight`, `capacity`, `load test`, `utilization limit`, `usable capacity`, `N+1`, `N+2`, `static stability`, `capacity planning`, `lead time`, `autoscaling`, `instance warm-up`, `cooldown`, `stabilization period`, `target tracking`. `headroom` is `csa.hw.cores-memory`'s.
- **The sheet's extension lands before any topic uses `ms`** (latency or concurrency), with the estimation cases rerun against it and the fuzz run in full.
- **Wrong fixes** as the designer trimmed: build four (`no-zone-loss`, `uneven`, `balancer-live-only`, `capacity-typed-in`), debug five; load runs of 5 s. `checker-replaced` is tested once in `tools/tests/`.
- **Autoscalers, re-read by the critic's checker:** AWS's default cooldown is 300 s and applies to simple scaling; target tracking and step scaling use an instance warm-up that is "not enabled or configured by default" and fall back to the cooldown. Azure's cooldown is set per rule with **no default** (PT5M is the page's example only); autoscale evaluates every 30 to 60 s. Google's initialization period defaults to 60 s, its scale-in stabilization to 10 minutes. Any item or table that gives Azure a default of 5 minutes is wrong and says "set per rule".
- **Minutes:** 303 (306 less the two review-only estimates). **CI:** about 11.

## 6. Checkpoint 5: the napkin design (designer: `csa.m5.checkpoint.md`)

**Prerequisites:** the fifteen topics. **`estimated_minutes`: 180** (Part 1 60, Part 2 45, Part 3 40, explain 20, starting labs 15). The proof block, objectives, story (Pagewell) and explain as designed, with the swap below. **All three parts are paper proofs on `lab-base-paper`;** the case for paper is accepted (section 10, item 3): the live skills were proven in their topics, and the napkin is what the checkpoint retrieves.

**Order.** The page shows the build as Part 1, the debug as Part 2 and `more` as Part 3 (ADR-0012's amendment). The review is the debug, so the spec's items 2 and 3 change places (section 12). Ids and slots as designed: `build-napkin-the-lending` (Part 1), `debug-review-the-holds` (Part 2), `build-budget-the-borrowing` with its version `build-budget-the-uploads` (Part 3).

**Part 1, `build-napkin-the-lending`** (60 minutes): as designed and prototyped (a 43-line reference, 19 wrong answers each refused for its reason; the critic re-worked the reference: 125 requests a second, 3 a zone, 9 servers, 10,200 GB, 25 Mbit/s, $971.20). Decided:

- Trim `vm-word-kept`, `years-not-converted` and `a-day-billed-as-a-month` to `tools/tests/` (each is refused by `sums` alone, as `bytes-not-bits` already shows).
- The bill's 15% tolerates the `rounded-whole-fleet` mistake (7 servers, 12% low): accepted, since `per-zone` and `servers` refuse it.
- Fresh version B (`build-napkin-the-forecasts`) gives the hit ratio as a fact until `sheet-check` matches assumptions by name (4.3); then it may become an assumption.
- Every wrong answer that is a file becomes a `wrong/*.sh` that writes it (the real `labcheck` runs only `.sh`), each with its `# fails:` line.

**Part 2, `debug-review-the-holds`** (45 minutes): as designed (twelve elements, four flaws, eight sound; the critic re-worked every sum: 13.0 x, 27 x, 43.2 and 86.4 minutes), with three changes:

1. **The per-flaw checks and `nothing-extra` run `design-check --quiet`:** one fixed sentence when anything in the element is wrong. The critic's run of the designed lab (CRITIQUE 5) showed `flaw-a` printing "a cure does not answer the flaw it is written for" for a review whose word and number were right, which lets a learner try the fifteen cures one at a time; `nothing-extra` printed the same sentence. With `--quiet` a wrong element costs the word, the number and the cure together. `reads` and `complete` stay plain (the learner's own self-checks).
2. **E6's accepted cure is `second-zone` only.** `make-it-soft` is refused: the session check decides who someone is, and degradation teaches that access fails closed, so "soft" sign-in is the wrong lesson. The cures file keeps `make-it-soft` as a tempting wrong cure.
3. **`flaw-d`'s `test_skills`** are `csa.ds.availability/redundancy` and `csa.ds.availability/downtime-from-nines`; `csa.ds.caching/choose-a-pattern` is dropped (a session store is not a cache).

Known limit, recorded: reasons are free text and never graded (a review whose every reason is the same filler sentence passes every check: the critic tried it). The words, numbers and cures carry the proof; the explain carries the reasoning, as in every review lab of the module.

**Part 3, `build-budget-the-borrowing`** (40 minutes, in `prove.more`): as designed (only `db2` + `lic2` meets 99.85% within 500: 99.9073%, 487.4 minutes a year, 480; re-worked by the critic). The drill logs are recaptured on the shipped `lab-base-ds` pair with the same settings once it exists, and kept in the lab's folder with the settings and date in a comment. Accepted seconds 8 to 10.5.

**Gaps in the topics, all closed** (the designer's section 8.2):

| Gap | Decision |
| --- | --- |
| 1. `cure` lines met first in the checkpoint | Failure's and partitioning's write labs add them (section 5). Fallacies' build does not: its cures are other topics' |
| 2. a quorum's downtime composed with availability | consensus's `est-two-zone-quorum-minutes` (section 5) |
| 3. a hot share against a multiple | partitioning's lesson sentence and `est-hot-multiple` (section 5) |
| 4. two months | section 3.6 |
| 5. two plain-number assumptions collide in `sheet-check` | matched by name (4.3) |
| 6. latency, time, degradation untested | accepted: the spec names three flaws; `chatty` and `clock-order` stay distractors |

**Explain:** as designed. Its cloud numbers (DynamoDB's 1,000 write units a partition, Cosmos DB's 10,000 RU/s and 20 GB a logical partition) were re-read as text by the critic's checker on 2026-12-13 and confirmed; "what each cloud's autoscaler waits" in the `clouds` rubric line uses capacity's corrected facts (Azure: set per rule).

**CI:** three proofs about 3 minutes measured, the example, four steps and three versions about 1.5 more. **Cap: 6.**

## 7. Platform work, in order

| # | What | Smallest version | ADR | Blocks |
| --- | --- | --- | --- | --- |
| P0 | **The spec change** | `spec-replacement.md`, then `python -m uv run python tools/outline_cloud_track.py` | none | the outlines' prerequisites and minutes |
| P1 | **`labcheck`: named wrong fixes** | ADR-0018 fifth amendment, items 1 to 4: in `test_lab`, read `# fails:`; run only those checks; a stop at the limit breaks the contract; once the solution passes, run each named check alone, first, in a fresh solved container. Validator: a named id must exist, once. Tests in `tools/tests/`. About 20 lines and four tests | **fifth amendment, Proposed** | the CI budget |
| P2 | **PR N1, the network base's plumbing** | section 4.1 | none (the third and fourth amendments cover a base change) | `lab-base-ds` |
| P3 | **`lab-base-ds` and `lab-base-paper`** | `base/files/ds/` and `files/paper/` as `content/lab-bases/ds/` and `paper/`, with READMEs (section 8 of the base design is the core), the four checkers' tests, `dslib.sh`'s untried helpers tried | none | every Module 5 lab |
| P4 | **PR N2, the clock kit and one `chrony@`** | section 4.1 | none | `csa.ds.time` |
| P5 | **A CI spike** | One early pull request with probe labs under a draft topic (`csa.ds.base-probes`): consensus's build, messaging's debug, the time debug, failure's build and caching's build, **four at once on a runner**, each three times, with the amendment's named checks. Read: each load check's gap ten times, boots, memory. Then refresh `tools/lab-seconds.json` | none | every load-measuring lab's thresholds |
| P6 | **Figures** | each topic's two in `web/src/figures/`, drawings first; the lessons stand without the sliders | none | lessons only |
| P7 | **`content/README.md`** | "Module 5 labs" (the ds base, `run` lines, `cut`, `power`, `with_scenery_stopped`, standing-alone checks, `# fails:`) and "Paper labs" (the four checkers, `tool_intact`, no `sudo`) | none | writers |
| P8 | **The backfill** of `# fails:` lines into existing labs | the amendment's item 6; a separate chore, after Module 5's first wave | the amendment | nothing in Module 5 |
| P9 | **Ten shards** | only if a shard passes 30 minutes after P5 and the first wave | none | nothing |

**Not needed, so nobody builds it:** a new item type, a `factor` tolerance, a sixth or seventh checker, RabbitMQ, Cassandra, Garage, ZooKeeper, Patroni, Envoy, `wrk`, `ab`, an open-loop generator from outside the archive, a real-cloud lab, a leaderless store.

## 8. Writing waves

Every lab keeps its contract under `labcheck test`, restart trial included, **three times**, before its lesson is written, and each batch gets a cold review (which times the labs from their prompts: no Module 5 lab has been).

| Wave | Topics | Waits on |
| --- | --- | --- |
| 0 | P0 to P3, P5 | P3 on P2; P5 on P1 and P3 |
| 1 | `csa.ds.estimation`, `csa.ds.latency`, `csa.ds.availability`, `csa.ds.fallacies` | the paper base (estimation, the budget and review labs); latency carries the module's "first lab on `lab-base-ds`" note; `sheet-check`'s extension lands with latency (`ms`) |
| 2 | `csa.ds.concurrency`, `csa.ds.consistency`, `csa.ds.partitioning`, `csa.ds.caching` | latency's percentiles; the shop API (concurrency writes it into the base); availability's terms |
| 3 | `csa.ds.replication`, `csa.ds.messaging`, `csa.ds.failure`, `csa.ds.capacity` | consistency (replication); concurrency's scenery (messaging, failure, capacity); fallacies' review format (failure) |
| 4 | `csa.ds.consensus`, `csa.ds.time`, `csa.ds.degradation` | replication's `quorum`; P4 (time); failure (degradation) |
| 5 | `csa.m5.checkpoint` | every topic; the `cure` lines in failure's and partitioning's write labs; consensus's and partitioning's new estimates; `design-check --quiet`; the drill logs recaptured on the shipped pair |

## 9. Cost and CI time

**Money: none.** No lab, proof or review touches a cloud account; every cloud number is taught from a dated page.

**Labs CI today** (`tools/lab-seconds.json`, run 45248096174): 296 labs, 42,466 s, **11.8 hours** of contracts, four at once on each of eight shards, about 22 minutes a shard.

**Module 5 as designed:** about 415 minutes measured on the owner's PC (about 9 hours in CI at the base designer's 1.0 to 1.6 ratio); one lab, consensus's debug, 35 minutes alone.

**The budget: 180 minutes for the module, measured alone on the owner's PC** (with the amendment), which is about 3 to 4.8 hours in CI and puts a shard at about 29 to 32 minutes.

| Topic | Cap a lab (min) | Topic |
| --- | --- | --- |
| estimation | 1 (paper) | 3 |
| latency | 5 | 12 |
| concurrency | 5 | 16 |
| availability | 5 (pair), 1 (paper) | 12 |
| fallacies | 5 | 10 |
| consistency | 5 | 11 |
| replication | **8** build and debug | 14 |
| consensus | **8** build and debug | 16 |
| time | 5 | 10 |
| partitioning | 5 | 9 |
| caching | 5 | 12 |
| messaging | 5 | 9 |
| failure | 5 | 12 |
| degradation | 5 | 10 |
| capacity | 5 | 11 |
| checkpoint | 1 a part | 6 |
| **Module 5** | | **173, and 7 in reserve: 180** |

Rules: a worked example, fill-in or write at most 3; a paper lab at most 1; **no lab over 10, ever** (one lab is one job, and its length is its shard's floor). The writer measures the whole contract with `labcheck test` before `ready`, as `time:content` is measured for Python; `tools/lab-seconds.json` is refreshed after wave 1. A topic over its line cuts in this order: wrong fixes that repeat a neighbour's refusal, then load-run seconds, then checks that only restate another; never the restart trial, never a wrong fix that is the only refusal of a shortcut the prompt forbids.

**How it is met:** the amendment (half a contract: the base designer's four estimates, and the critic's run of the messaging debug, wrong fixes 265 s to 58 s); six wrong fixes a proof (more where each refuses something new); checker cases in `tools/tests/`; 5 s load runs; checks that give up in 20 s.

**If the owner declines the amendment,** the budget is **240 minutes** (about 4 to 6.4 hours in CI) and each proof keeps four wrong fixes, chosen to refuse the prompt's forbidden shortcuts first; the caps rise to 7 and 10 (cluster labs), still no lab over 10. P9 (ten shards) is then likely needed.

**Image sizes:** `lab-base-ds` 1.34 GB as Docker reports it (681 MB over the network base); `lab-base-paper` 268 MB (50 kB over the layer every plain lab shares). A learner's laptop: the largest Module 5 lab measured held 181 MiB.

## 10. Decided for the owner, and for the owner queue

**Decided under the owner's rule** (each goes under _Decided for you_; the entries are in `owner-queue-entries.md`):

1. **No `csa.ds.transactions` topic.** Two-phase commit and sagas stay in `csa.ds.failure` as a lesson section, four items, an explain line and one review element. Best learning: Module 14's `csa.int.workflows` builds sagas on the clouds' real workflow services, and a second full topic here would teach the same choice twice while forcing a proof that has to be paper anyway (a saga's compensations are code). Retention: the idea comes back in reviews under its own skill. Free either way. Cost of the alternative it avoids: renumbering every topic from 63 to the end of the track, and about four hours of learner time.
2. **Checkpoint 5's items 2 and 3 swap** in the spec, so its order is the page's (Part 2 is the debug). No content changes.
3. **All three checkpoint parts on paper,** one with a real drill's log.
4. **Two bases** (`ds`, `paper`) and the network base's changes in two proven steps; the paper base without `sudo`.
5. **Two pinned downloads** (the `nats` CLI 0.5.2, flagd 0.19.0), each two weeks old or more on 2026-12-13, by SHA-256.
6. **NATS over RabbitMQ; etcd 3.4.30 from the archive; Valkey for every key-value lab; PostgreSQL 16 for every database lab.**
7. **Four paper checkers,** no more; `--quiet` in proofs.
8. **One owner a word,** and two written topics' glossary sentences widened (`fail open`, `SLA`) and one clause added (`TTL`).
9. **Two months on purpose:** 730 hours for bills, 30 days for downtime.
10. **`shop.test`** for every host name.
11. **A wrong fix names its check; checks may stop scenery** (ADR-0018, fifth amendment, Proposed).
12. **The CI budget of 180 minutes** (240 without the amendment).
13. **No real-cloud lab, no video assigned** unless a writer watches one first and records its licence and embedding.
14. **About 74 hours** for the module.

**For the owner queue's _Open_ list:** nothing (no decision here spends money, touches the live site or an account, makes anything public or is hard to undo).

## 11. Look up again on the day of writing

- **The spike's answers** (4.4) before any load-measuring lab is `ready`.
- **Pins:** the `nats` CLI and flagd (newest two weeks old on the day the base is built); Ubuntu 24.04's versions of every package in 4.2 (the base design read them on 2026-12-13).
- **Cloud numbers that move:** every SLA (AWS's load balancer SLA changed on 25 November 2026; Microsoft reissues its document monthly), every price (S3, Blob, Cloud Storage, data out), DynamoDB's and Cosmos DB's partition limits, the AWS SDKs' 2026 retry behaviour (opt-in today), the autoscalers' defaults, Cloud SQL's failover figure, ElastiCache's Redis dates, Spanner's and CockroachDB's clock figures.
- **Read as text by nobody yet** (each brief's "Not verified"): AWS's five SLA pages (availability), the fallacies brief's incident quotations, Discord's post (latency), the Kinesis 2020 summary (concurrency, fallacies), Brooker's and Yanacek's articles (failure), the Metastable Failures paper, the Zab and Chubby papers, Kleppmann's book everywhere it is cited, each Microsoft Learn and Google Cloud page's licence line.
- **Incidents** each writer reads at the source before telling: Pokémon GO (read), S3 2017, GitHub 2018 (consensus's story; one sentence elsewhere), Discord, GitLab 2017, Facebook 2010 (caching), the Google incident (degradation), Kinesis 2020.
- **Mechanisms nobody ran:** each brief's labs "not run as labs" (named per topic in section 5); `netlab power` on an etcd member; `ds-pg blank`; the conc-check fold; the full sheet fuzz; `design-check --quiet`'s sentences; the three Module 3 routing labs named in 4.1; Checkpoint 4 part 2 on the new `chrony@`.
- **Dates that will pass:** the AWS SDK opt-in; Redis's retirement dates on ElastiCache.

## 12. Replacement text for the spec

In `spec-replacement.md` beside this file: the Module 5 section in full. In short: no row added or renumbered; five "You'll be able to…" cells gain a clause (estimation's "within a factor of 2" defined; availability's SLA promise and credit; partitioning's fixed slots; capacity's lost zone and autoscaling; failure unchanged); the checkpoint's items 2 and 3 swap, item 1 names servers with a zone lost. Then `python -m uv run python tools/outline_cloud_track.py`.
