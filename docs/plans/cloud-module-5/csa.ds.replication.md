# Writing brief: `csa.ds.replication` (topic 56), Replication

Design only; nothing here is in the repository. Sources were read on 2026-12-12; "read as text" means the page was fetched with `curl -sL`, stripped of tags and searched (the copies are in `sources/`), "summary only" means it was not. Lab mechanics marked **tried** ran on 2026-12-12 in Docker Desktop 29.10.1 on the owner's PC, in privileged systemd containers started as `labcheck` starts them (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`), on `lab-base-net` plus PostgreSQL 16; every container and image made was removed afterwards. Prototype files are under `prototypes/` beside this brief:

`base/` (the image and its helpers), `pair/` with `trial.sh` and three `captured-*.txt` (the failover that counts lost orders), `build/` and `debug/` (each with its checks, solution, wrong fixes and `contract-run*.txt`), `two-leaders.sh` with its capture, and `contract.sh` (what `labcheck test` does for a systemd lab with the restart trial).

## 1. What the learner will be able to do

1. Say what a commit waits for under **asynchronous** and **synchronous** replication, what each costs, and choose; name each cloud's managed form.
2. Read **replication lag** on a real leader and **predict how many acknowledged writes a failover loses** before measuring it.
3. Build leader-follower replication on PostgreSQL 16 from a blank machine, promote a standby, and find the ways a working pair quietly stops protecting you.
4. Do **quorum** arithmetic with N, W and R.
5. Explain why two leaders (or none) make **conflicts**, what **last-writer-wins** throws away, what a **CRDT** keeps and costs, and when to give each record one leader.

**The six-month core**, which the review pool is built around:

- Asynchronous: the customer is told "done" when the leader's own disk has the write. Lose the leader and you lose what had not arrived: **rate × delay**. Synchronous: "done" only once a copy has it, so nothing acknowledged is lost with one machine, each commit costs a round trip, and with the copy gone writes **stop**.
- Lag is not a constant. A line slower than the log lets it grow without limit; the leader's own lag figures include the trip back, so they overstate what is at risk by up to a round trip.
- Waiting for **any one of two** copies keeps both promises: nothing lost with one machine, nothing stopped by one machine. Then a failover must promote the copy that is **furthest ahead**.
- W + R > N means every read meets the latest write. Writes survive N − W lost copies, reads N − R.
- Two leaders will, one day, both change one record. Last-writer-wins keeps one and drops the other without an error; whose clock is ahead decides. A structure that merges (a counter that adds, a set of events) loses nothing but only fits some data.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.consistency]` (topic 55), which reaches the rest of Module 5 so far through its own. If 55 names only `csa.ds.fallacies`, add `csa.ds.latency` here: the lesson uses "round trip" and "about 1 ms a 100 km there and back" as known.

**Builds on (for the writer, not `prerequisites:`).** Also used without re-teaching: least privilege (`csa.sec.authn-authz`), `tc netem`, `netlab link` and `journalctl -u` (Module 3), and GitHub's 2018 outage (topic 54's story, recalled in one sentence).

| Topic | What this topic uses |
| --- | --- |
| `csa.ds.consistency` (55) | eventual and strong consistency, read-your-writes, CAP: what a *client* sees. This topic says how copies get that way; a stale read is one sentence. |
| `csa.ds.latency` (51) | round trip, the orders of magnitude between zones and regions, percentiles. A synchronous commit "costs one round trip to the copy" is arithmetic on its numbers. |
| `csa.ds.availability` (53) | **failover**, **standby**, **active-passive**, **active-active**, **redundancy**, "a switch costs seconds" (its glossary, if its brief stands). This topic adds what a database's switch costs in *data*. |
| `csa.ds.concurrency` (52) | a pool of connections; "in progress = rate × time", which is why 20 connections that each wait 300 ms take only 66 orders a second. |
| `csa.sec.secrets` (Module 4) | PostgreSQL as "a database", `sudo -u postgres psql`, a role with a password. SQL is pasted, never written: the topic's whole SQL is "the nine lines" (section 4). |
| `csa.linux.shell` | `sort`, `wc -l`. **New here:** `comm -23 A B` (lines only in A): one sentence and a `predict_shell` item before a lab needs it (no Module 1 lesson teaches `comm`; searched 2026-12-12). |

**Terms this topic defines itself** (searched `content/topics/*/glossary.yaml`, 2026-12-12: none is defined anywhere): replication; replica; leader (alias: primary); follower (the lesson says "standby" is topic 53's word for the same machine seen as a spare); write-ahead log (alias: WAL); streaming replication; asynchronous replication; synchronous replication; replication lag; promote; base backup; replication slot; quorum (open question 2); multi-leader replication (alias: multi-master); leaderless replication; write conflict; last-writer-wins (alias: LWW); CRDT; read repair.

**Terms left to neighbours, one plain sentence each:** RPO and RTO (`csa.rel.dr`, Module 22; the spec's "Words used here" has them); split brain, leader election, majority, Raft and Paxos (57); clock skew and "the latest write" (58); idempotency key (`csa.net.http-semantics`); partitioning data (59); a network partition and CAP (55).

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `sync-or-async` | What the leader waits for before answering, by setting; the price of waiting (a round trip a commit, fewer commits a connection, a stop when the copy is gone or silent) and of not waiting; `ANY 1` of two; each cloud's managed forms. **A calculation skill: three estimates.** |
| `lag-and-loss` | Lag in time and bytes, read from the leader, and why its figure includes the trip back; lost acknowledged writes = rate × delay; lag that grows, and catching up; bytes behind as seconds at risk against an RPO; counting the loss after a real failover. **A calculation skill (four estimates) and a doing skill.** |
| `build-a-standby` | The parts of PostgreSQL streaming replication and what each is for (a role that may only replicate, its access rule, a base backup, the standby's connection line and name, a slot, start and enable, promote); which standby to promote; a slot nobody reads; a standby that lost its access. **A doing skill.** |
| `quorums` | N, W, R; W + R > N and why; copies you can lose for writes and for reads; commit time as the W-th fastest copy; `ANY k (…)` as a write quorum; Dynamo's (3, 2, 2), Aurora's 4 and 3 of 6; leaderless replication and read repair in outline. **A calculation skill: four estimates.** |
| `conflicts` | Why one leader has no write conflicts and two do; what PostgreSQL does with no rule; last-writer-wins, what it drops, its dependence on clocks; CRDTs by two examples and their cost; one leader a record; DynamoDB global tables and Cosmos DB. **A calculation skill: three estimates.** |

Five skills; each has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,300 words in three parts of about 30 minutes, cut at the questions. The lesson stands on its own text; `resources[0]` is a video that plays in the page between parts 2 and 3 (section 6). Everything measured is this topic's own lab's numbers (section 5, facts L1 to L12), so the words, the estimates and the labs say one thing.

**`<Puzzle>` (draft, 47 and 89 words).**

`<Puzzle question="A shop's database copies every order to a second machine in another city, 150 ms away. It takes 100 orders a second and tells each customer 'confirmed' the moment its own disk has the order. The first machine burns down. Roughly how many confirmed orders are gone?">`

About 15. A confirmed order still has to travel to the copy, and that takes 150 ms; at 100 orders a second, 15 are always on the way. Pull the plug and those never arrive. You will do exactly this in the lab and count 14 to 18. To lose none, the shop must wait for the copy before saying "confirmed", and then every order takes a round trip longer, and none can be confirmed at all while the copy is unreachable.

`</Puzzle>`

### Part 1: One leader, and how far behind its copies are

1. **Why copy at all.** To survive losing a machine (this topic's centre), to answer reads from more machines, to be near users. A copy for the first must not be behind; a copy for the second may be.
2. **The log is the database.** A database writes every change to its **write-ahead log** (WAL) first, and "committed" means that line of the log is on disk. Replication is shipping that log: the **leader** takes every write; a **follower** receives the log and replays it, and can answer reads but refuses writes. Picture a ship's logbook and a clerk ashore copying it page by page: the clerk can tell you where the ship was, never write in the book.
3. **Asynchronous: answer, then ship.** The leader tells the client "done" when its own disk has the line, then ships it. The window between "done" and "arrived" is the **replication lag**. PostgreSQL's own words: the loss "is proportional to the replication delay at the time of failover" (fact P1). In numbers: **lost ≈ acknowledged writes a second × seconds behind**. The lab's pair: 100 orders a second, a copy 150 ms away, 14 to 18 confirmed orders gone in five failovers (fact L3). `<Check item="est-lost-on-failover" />`
4. **Reading lag on a real leader.** `select * from pg_stat_replication` on the leader: one row a follower, with its name, `state` (`streaming`), `sync_state`, four positions in the log (sent, written, flushed, replayed) and three lags. Two things a beginner gets wrong. The lag columns are the time until the leader *heard back*, so they hold the trip there and the trip back: the lab's 150 ms line shows `write_lag` 0.30 s while what is at risk is 0.15 s of orders (facts P4, L2). And bytes behind (`pg_wal_lsn_diff(pg_current_wal_lsn(), write_lsn)`) turn into orders by dividing by an order's size in the log. `<Check item="read-the-lag" />`
5. **Lag that grows.** A delay gives a steady lag. A line that carries less than the leader writes gives a lag that grows for as long as that lasts: the lab's line throttled to 200 kbit/s under 320 kbit/s of log was 6 s behind after 10 s and 16 s behind after 30 s, and the failover then lost 1,585 confirmed orders (fact L5). Nightly imports and bulk deletes do this to real systems. Catching up takes behind ÷ (line − new log). `<Check item="est-lag-grows" />`
6. **`<Story>`: GitLab, 31 January 2017** (below), placed here: a follower that fell too far behind, a leader that had already thrown the log away, and a rebuild that went wrong.
7. **`<Figure name="replication-timeline" />`** (new drawing): client, leader and follower on two timelines. Asynchronous: "confirmed" leaves before the log lands, the gap shaded "lost if the leader dies here". Synchronous: "confirmed" leaves after the follower's reply. The lab's 150 ms.

### Part 2: Waiting for the copy, failover, and quorums

8. **Synchronous: ship, wait, then answer.** The leader holds "done" until a named follower says the line is on *its* disk. Nothing acknowledged can be lost with one machine. The lab: zero lost in three failovers (fact L4). Two prices. Each commit now takes a round trip: 2 ms became 86 ms with the copy 40 ms away, and 323 ms on the 150 ms line, where 20 connections could confirm only 64 orders a second of the 100 arriving and the rest queued or were turned away (facts L4, L7). And when the copy is gone the leader does not fall back to answering alone: every commit waits, for ever (fact L8: 0 acknowledged, waiting rising by 100 a second, each backend in `SyncRep`). A system that prefers stopping to lying. `<Check item="est-sync-throughput" />`
9. **"Committed here, lost there": the setting that skips the wait.** `synchronous_commit` can be set for the whole server, one database, one role or one session; `local` and `off` answer without the copy. A team that sets it for one busy role "for speed" has an asynchronous system with a synchronous diagram. The tell is physics: a commit that takes 2 ms cannot have waited for a copy 60 ms away. (The debug's first fault.)
10. **Any one of two.** Name two followers and ask for any one: `synchronous_standby_names = 'ANY 1 (db2, db3)'`. A commit waits for whichever answers first (measured 3 to 5 ms with one copy next door and one 40 ms away), losing either copy stops nothing, and nothing acknowledged is on fewer than two machines. `FIRST 1 (db2, db3)` reads alike and is not: it waits for db2 while db2 is *connected*, and a copy that has gone silent stays "connected" for `wal_sender_timeout`, 60 seconds by default, with every order waiting (facts P6, L9). `<Check item="est-any-one-commit" />`
11. **Failover.** Promoting a follower makes it a leader: it stops following, starts a new timeline and takes writes (`select pg_promote()`, about a second in the lab). Three things the promote does not do. It does not move the clients (the lab's order desk lists both machines and asks for "the one that takes writes"; DNS and its TTL are topic 53's sum). It does not stop the old leader coming back and taking writes too (**split brain**, topic 57). And it does not choose: with `ANY 1` of two, an order may be on either follower, so promote the one whose received position is highest, or lose orders the other one had.
12. **Quorums.** The same idea with letters. N copies; a write is done when W have it; a read asks R. If **W + R > N** the two groups must share a copy, so every read meets the latest write (five seats, three taken by the write, three by the read: one person is in both). Writes go on with N − W copies lost; reads with N − R. `ANY 1 (db2, db3)` is N = 3, W = 2. Dynamo's common setting is (3, 2, 2); Aurora keeps six copies in three zones, writes at 4 and reads at 3, so it can write with a zone gone and read with a zone and one more gone (facts Q1, Q3). A commit's time is the W-th fastest copy's round trip, not the slowest. `<Check item="est-quorum-overlap" />` `<Figure name="quorum-overlap" />` (new, to try: sliders for N, W and R; N dots, W ringed "write", R ringed "read", the overlap filled; three lines under it: "every read sees the latest write: yes/no", "writes survive k lost", "reads survive k lost").
13. **Leaderless, in outline.** Dynamo-style stores (Cassandra) drop the leader: a write goes to all N and counts at W; a read asks R, takes the newest and mends the stale copies it met (**read repair**). No failover, because nobody is special; the price is part 3's.

`<Resource index={0} />` (Kleppmann, "Quorums", 9 min 36 s) sits here: the same sums drawn by someone else.

### Part 3: More than one leader

14. **Why anyone wants two leaders.** Writes near users in two regions; a region that keeps selling when the link between regions is cut; a phone that works offline. The price: one record changed in two places before either hears of the other, a **write conflict**. One leader never has one, because it puts every write in one order.
15. **What happens with no rule at all** (the lab, fact L10). Two PostgreSQL leaders, each sending its changes to the other. The link is cut; site A sells one pen (50 → 49), site B sells five (50 → 45); the link returns. A now says 45 and B says 49: each took the other's write, they disagree for good, and no log line says so. Insert one new key on both sides instead and replication **stops** with `duplicate key value violates unique constraint`, and nothing later crosses until a person steps in (fact P8).
16. **Last-writer-wins.** Stamp every write with a time; on a conflict keep the later stamp. Both sides now agree: 45. The pen sold at site A is gone from the count, with no error anywhere (fact L11). LWW converges by deleting. And "later" is by the writers' clocks: a site whose clock runs a minute fast wins every argument for a minute (topic 58). It is the default in DynamoDB global tables and Cosmos DB, and Cassandra's only rule (facts C5, C6, Q4). Right when the newest value is all that matters (a profile's last-seen time); wrong for anything that adds up. `<Check item="est-lww-lost-stock" />`
17. **CRDTs: data that merges.** Keep the record in a form where two versions always combine to one answer, whatever the order. Two a beginner can hold. A **counter** kept as one count a site: A = 7, B = 3 on one copy, A = 5, B = 6 on another; merge by taking the larger of each (7 and 6) and add: 13. Adding the four numbers counts likes twice; keeping one copy's pair loses likes. A **set of events**: store "sale 8f3a: one pen" as a row of its own, never overwrite a total; two sites' rows never collide, the union is the merge, and the stock is a sum (the lab does this with the same two leaders). The cost: only some data fits (a counter, a set, a flag, a collaborative text), the bookkeeping grows with sites and with deleted items, and an invariant such as "stock never below zero" still cannot be kept by two sides that cannot talk. `<Check item="est-gcounter-merge" />`
18. **The cheapest conflict is the one that cannot happen.** Give each record one leader (each customer's data is written in a home region and only read elsewhere). Most multi-region designs that work are this.
19. **Where the clouds differ** (facts C1 to C6). *One leader, a synchronous copy in another zone:* RDS Multi-AZ, Azure Database for PostgreSQL's zone-redundant high availability, Cloud SQL high availability (synchronous too, but of the *disk*, with about 60 seconds of failover). *Asynchronous copies for reads or another region:* read replicas on all three. *Quorum storage:* Aurora, 4 of 6. *Many leaders:* DynamoDB global tables (last-writer-wins by default; a strong mode that refuses a conflicting write) and Cosmos DB multi-region writes (last-write-wins on `_ts` by default, or your own rule). The architect's reading: a second zone buys zero loss; a second region is asynchronous unless the page says otherwise, so its failover has an RPO you can estimate.

**`<Recap>`**: the five bullets of the six-month core, and the nine lines.

**The nine lines** (all the SQL the topic uses; the lesson shows each once, the worked examples paste them, and nothing else is ever needed): `select * from pg_stat_replication;` · `select pg_is_in_recovery();` · `select pg_promote();` · `select pg_last_wal_receive_lsn();` · `select * from pg_replication_slots;` · `select pg_drop_replication_slot('NAME');` · `create role NAME replication login password '…';` · `alter system set SETTING = 'VALUE';` · `show SETTING;`, with psql's `\x` and `\drds`, and `select count(*) from orders;` and `select id from orders;` in the first worked example.

**`<Story>` (draft facts; the writer tells it in under 200 words).** `title="GitLab loses six hours of data, 2017"`, `source="https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/"`, `sourceTitle="Postmortem of database outage of January 31"`, `license="linked, not copied"`. Read as text. What the source says: on 31 January 2017 a load spike left GitLab.com's PostgreSQL secondary too far behind; "the replication failed as WAL segments needed by the secondary were already removed from the primary"; engineers wiped the secondary's data folder to copy it afresh with `pg_basebackup`, which sat silent (it "will wait for the primary to start sending over replication data and it will sit and wait silently"); believing leftover files were in the way, an engineer removed the data folder again, on the primary by mistake: "around 300 GB of data had already been removed" within a second or two. The restore came from a snapshot taken about 6 hours earlier; changes "between 17:20 and 00:00 UTC" were lost, "roughly 5,000 projects, 5,000 comments and 700 new user accounts"; GitLab.com "was down for about 18 hours". In this topic's terms: lag grew past what the leader kept (no slot), a second copy is not a backup, and the build's `pg_basebackup` pauses silently in the same place (fact L1). Published 10 February 2017.

**`<Check>` questions placed in the lesson:** the eight named above; leave `est-gcounter-merge` to the ladder if eight is one too many.

## 5. Verified facts

All read or run on 2026-12-12. "text" = read as the page's own text; "run" = measured in the prototype (file named).

**PostgreSQL 16 (documentation, all text).**

| # | Claim | Source |
| --- | --- | --- |
| P1 | "PostgreSQL streaming replication is asynchronous by default. If the primary server crashes then some transactions that were committed may not have been replicated to the standby server, causing data loss. The amount of data loss is proportional to the replication delay at the time of failover." | https://www.postgresql.org/docs/16/warm-standby.html (27.2.8) |
| P2 | Synchronous: "each commit of a write transaction will wait until confirmation is received that the commit has been written to the write-ahead log on disk of both the primary and standby server"; such commits "may never be completed if any one of the synchronous standbys should crash". | same page |
| P3 | `FIRST 2 (s1, s2, s3)` is priority-based; `ANY 2 (s1, s2, s3)` is "quorum-based" and waits for "at least any two". A standby's name is its `application_name`; "the default is the setting of `cluster_name` if set, else `walreceiver`". | same page; https://www.postgresql.org/docs/16/runtime-config-replication.html |
| P4 | `write_lag`: "Time elapsed between flushing recent WAL locally and receiving notification that this standby server has written it". So it includes the reply's trip. | https://www.postgresql.org/docs/16/monitoring-stats.html |
| P5 | `synchronous_commit`: "Valid values are `remote_apply`, `on` (the default), `remote_write`, `local`, and `off`"; it "can be set by individual users". `wal_level` defaults to `replica`. | https://www.postgresql.org/docs/16/runtime-config-wal.html ; warm-standby |
| P6 | `wal_sender_timeout`: "Terminate replication connections that are inactive for longer than this amount of time … The default value is 60 seconds." | runtime-config-replication |
| P7 | Slots "ensure that the primary does not remove WAL segments until they have been received by all standbys"; by default (`max_slot_wal_keep_size` -1) they "may retain an unlimited amount of WAL files". | warm-standby; runtime-config-replication |
| P8 | Logical replication: "A conflict will produce an error and will stop the replication; it must be resolved manually by the user." A subscription with `origin = none` asks for "only … changes that don't have an origin" (what lets two leaders feed each other without a loop). | https://www.postgresql.org/docs/16/logical-replication-conflicts.html ; https://www.postgresql.org/docs/16/sql-createsubscription.html |

**Measured in the prototype (run).** PostgreSQL 16 from Ubuntu 24.04, the order desk at 100 orders a second on 20 connections, each order about 390 bytes of log.

| # | What was seen | File |
| --- | --- | --- |
| L1 | **Two PostgreSQL machines with their own data folders work on the network base**, with one line added to `lab-enter` (`/var/lib/postgresql` among the per-machine state folders) and each machine's own `/etc/postgresql` under `/etc/netns/M/`. A standby built from blank by a learner's commands (`create role … replication`, two `pg_hba.conf` lines, reload, `pg_basebackup -R -C -S`, `systemctl enable --now postgres@db2`) streamed at once, under the name `db2` (from `cluster_name`). `pg_basebackup` took 9.7 s, silent, for a 45 MB database. | `build/solution.sh` |
| L2 | A 150 ms each-way line (`netem` on both ends): `write_lag` 0.300 to 0.305 s, 11.5 to 13 KB behind. | `captured-async.txt` |
| L3 | **Asynchronous, plug pulled, standby promoted: 14, 16, 18, 14, 15 acknowledged orders lost** (prediction 100 × 0.15 = 15). | `captured-async.txt`, `captured-sync.txt` |
| L4 | **Synchronous (`'db2'`) on the same line: 0, 0, 0 lost**; commit 323 ms; 64 of 100 orders a second acknowledged, 38 a second turned away once 5 s of orders were queued. | `captured-sync.txt` |
| L5 | Line throttled (`netem delay 150ms rate 200kbit`): `write_lag` 6.2 s after 10 s and 15.8 s after 30 s, 853 KB behind; the failover lost **1,585** acknowledged orders. | `captured-slowline.txt` |
| L6 | The count is only right when the receipts are copied **before** the table is read: read the other way round on a live system, a synchronous run "lost" 2 orders that had been confirmed in between. | `captured-sync.txt` (first run) |
| L7 | Three machines, db2 on the same switch, db3 40 ms away each way. Commit time by setting: none 2.3 ms; `ANY 1 (db2, db3)` 3.1 to 5.2 ms; `FIRST 1 (db2, db3)` 4.8 ms; `db3` 86 to 87 ms; `FIRST 2 (db2, db3)` 96 to 102 ms. `sync_state` reads `quorum`/`quorum`, `sync`/`potential`, `async`/`sync`, `sync`/`sync`. | session output |
| L8 | With `'db3'` and db3's cable down: 0 acknowledged a second, waiting 146, 246, 346; 20 backends in `wait_event = SyncRep`. Cable back: all were acknowledged within 4 s (slowest 4.6 s). With `ANY 1 (db2, db3)` and db3 down: no change (3 to 4 ms). | session output |
| L9 | `FIRST 1 (db3, db2)` with db3 made **silent** (`netlab link … silent`): a write was not acknowledged within 3 s, and with `FIRST 1 (db2, db3)` and db2 silent the same; `ANY 1` was. | `build/contract-run.txt` |
| L10 | Two leaders (logical replication both ways, `origin = none`): a change on either reached the other in under a second, with no loop. Link cut, pen set to 49 on one and 45 on the other, link back: **the first held 45 and the second 49**, and the journal held no error. The same key inserted on both: `ERROR: duplicate key value violates unique constraint "stock_pkey"`, and a later change no longer crossed; `apply_error_count` 4 and rising. | `captured-two-leaders.txt` |
| L11 | With a ten-line trigger that drops an arriving change older than the row (`enable replica trigger`): both sides agreed on 45, and the sale of one was gone (44 was right). | same |
| L12 | `select pg_promote()` returned `t` within a second; the desk, given both addresses and `target_session_attrs=read-write`, was writing to the new leader 5 s later, untouched. | `trial.sh` |

**Quorums and conflicts.**

| # | Claim | Source |
| --- | --- | --- |
| Q1 | Dynamo: "Setting R and W such that R + W > N yields a quorum-like system"; "The common (N,R,W) configuration used by several instances of Dynamo is (3,2,2)". It falls back to "simple timestamp based reconciliation logic of 'last write wins'" where applications do not merge. | https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html (text) |
| Q2 | Derivation used by the lesson: a write reaches W of N copies and a read asks R. If W + R > N the two sets cannot be disjoint (they would need W + R ≤ N seats), so they share at least W + R − N copies. Worked: N = 5, W = 3, R = 3: 3 + 3 − 5 = 1 shared copy; R = 2: 3 + 2 = 5, not greater, and the two sets can miss. Smallest R = N − W + 1. | derived |
| Q3 | Aurora: "we distribute six copies of data across three Availability Zones"; "acknowledge the write as complete once we obtain an acknowledgement from four of the six copies"; its table gives V = 6, write quorum 4, read quorum 3. | https://aws.amazon.com/blogs/database/amazon-aurora-under-the-hood-quorum-and-correlated-failure/ (text) |
| Q4 | Cassandra: `QUORUM` is "A majority (n/2 + 1) of the replicas"; it "uses a simpler last-write-wins model where every mutation is timestamped", the timestamp coming "from a client clock or, absent a client-provided timestamp, from the coordinator node's clock". | https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html (text) |
| Q5 | State-based CRDTs merge with a function that is commutative, associative and idempotent; the grow-only counter keeps one count a node and merges by the element-wise maximum; "strong eventual consistency". Worked: (7, 3) merged with (5, 6) is (7, 6), value 13. | https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type (text, the G-Counter's pseudocode included: "merged by taking the max() of every element"; Shapiro et al. 2011, which the page cites, was not opened) |

**The clouds (all text).**

| # | Claim | Source |
| --- | --- | --- |
| C1 | RDS Multi-AZ: "Amazon RDS automatically provisions and maintains a synchronous standby replica in a different Availability Zone." | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZSingleStandby.html |
| C2 | RDS read replicas: "Amazon RDS copies them asynchronously to the read replica." | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html |
| C3 | Azure Database for PostgreSQL: "The primary server synchronously replicates data changes to the standby server to ensure zero data loss during a failure of the primary server". Read replicas "are updated asynchronously". | https://learn.microsoft.com/en-us/azure/reliability/reliability-azure-database-postgresql ; https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-read-replicas |
| C4 | Cloud SQL high availability: "Through synchronous replication to each zone's persistent disk, all writes made to the primary instance are replicated to disks in both zones before a transaction is reported as committed"; "When a failover occurs, you can expect the instance to be unavailable for about sixty seconds." Read replicas are "asynchronously replicated". | https://cloud.google.com/sql/docs/postgres/high-availability ; https://cloud.google.com/sql/docs/postgres/replication |
| C5 | DynamoDB global tables, eventual mode: "asynchronously replicated to all other replicas, typically within a second or less"; a simultaneous change is settled by "the latest internal timestamp on a per-item basis, referred to as a 'last writer wins' conflict resolution method". Strong mode: a conflicting write "fails with a ReplicatedWriteConflictException". | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html |
| C6 | Cosmos DB: "Last Write Wins is the default conflict resolution policy and uses timestamp `_ts`"; a custom numerical property or a custom policy is available for the API for NoSQL. | https://learn.microsoft.com/en-us/azure/cosmos-db/conflict-resolution-policies |
| C7 | GitLab 2017: every quotation in the `<Story>` draft above. | https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ |

**Where sources disagree.** The leader's lag columns include the reply's trip (P4 against L2 and L3); the topic teaches rate × one-way delay and treats the leader's figure as an upper bound.

## 6. Resources

| # | Title | URL | Type | Licence (as the source states it) | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Distributed Systems 5.2: Quorums", Martin Kleppmann | https://www.youtube.com/watch?v=uNxl3BFcKSA | video, `use: embed`, `end: 576` | the watch page says "Creative Commons Attribution license (reuse allowed)" (text); oEmbed answered 200 | 10 | quorums | 2026-12-12; **not watched** (see "Not verified") |
| 1 | "Distributed Systems 5.1: Replication", Martin Kleppmann, optional | https://www.youtube.com/watch?v=mBUCF1WGI_I | video, `use: embed`, 1,520 s | the same notice; oEmbed 200 | 25 | conflicts | 2026-12-12; not watched |
| 2 | PostgreSQL 16 documentation, 27.2.8 "Synchronous Replication", optional | https://www.postgresql.org/docs/16/warm-standby.html#SYNCHRONOUS-REPLICATION | reading | the PostgreSQL Licence (its legal notice, text); not on `tools/reading_html.py`'s list by that name, so linked | 8 | sync-or-async | 2026-12-12 |
| 3 | "Postmortem of database outage of January 31" (GitLab) | the Story's link | reading | no licence stated for the text. Linked | 15 | build-a-standby | 2026-12-12 |
| 3b | "Conflict-free replicated data type" (Wikipedia), optional: the lead and "Known CRDTs" down to the G-Counter | https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type | reading | CC BY-SA 4.0 (page footer, text). Could be copied | 6 | conflicts | 2026-12-12 |
| 4 | *Designing Data-Intensive Applications*, Kleppmann, chapter 5: go deeper | https://dataintensive.net/ | book | all rights reserved; named and linked, never excerpted | — | all | not opened |

The video is main because it can play in the page and quorums gain most from a second voice; the lesson's text carries the rest. If 5.2 turns out to assume 5.1, swap them and set `end:`.

## 7. Practice ladder

Every lab is a network lab (`lab: { init: systemd, restart_trial: true }`) `FROM lab-base-ds`, with machines `app` (the order desk), `db1`, `db2` and sometimes `db3`. The **order desk** (`orders@app`, scenery) places 100 orders a second on 20 kept connections and appends the number of every order the database acknowledged to `/var/lib/shop/acked`: the receipts. Its journal prints a line a second: `orders: 100 placed, 100 acknowledged, 0 failed, 1 waiting, commit 2.4 ms (slowest 6.2)`. The learner never reads its code. A machine's plug is pulled with `sudo lab-power db1 off` (section 10).

### 7.1 `example-lag-and-loss` (worked example; `prototypes/pair/`), skills `lag-and-loss`, `sync-or-async`

**Tried** as `trial.sh` (nine runs, facts L2 to L6, L12); not run as a lab with checks. db1 leads, db2 follows asynchronously over a line 150 ms each way. A "Before your first database lab" note: three machines, `on db1 sudo -u postgres psql` opens the database, `\x` turns rows on their side, `\q` leaves. Steps:

1. **See the pair**: the desk's journal; `pg_stat_replication` on db1; `pg_is_in_recovery()` and a row count, twice, on db2.
2. **Read the lag**: `write_lag` 0.30 s; `on db1 ping -c 3 10.0.2.2` shows 300 ms there and back, so half of the lag is the reply.
3. **Predict**: in `~/example/predicted.txt`, the confirmed orders lost if db1 dies now (the step gives rate × one-way delay; the learner does the sum).
4. **Pull the plug**: `sudo lab-power db1 off`; the desk shows `0 acknowledged`.
5. **Promote**: `on db2 sudo -u postgres psql -c "select pg_promote()"`; the desk recovers alone, and `cat /etc/shop/orders.conf` shows why (both addresses, "the one that takes writes").
6. **Count**, receipts first and then the table (fact L6, said in the step): `sort /var/lib/shop/acked > ~/example/acked.txt`; `on db2 sudo -u postgres psql -d shop -Atc "select id from orders" | sort > ~/example/have.txt`; `comm -23 ~/example/acked.txt ~/example/have.txt | wc -l > ~/example/lost.txt`.
7. **Read it** against the prediction; `comm -13` shows orders stored but never confirmed: harmless here, a double order if a client retries (idempotency keys).

Checks (end states): `promoted` (db2 is not in recovery and takes a write as `shop`); `counted` (`lost.txt` equals the check's own count from the receipts and db2's table, which is stable because every later receipt is in the table); `lost-some` (that count is between 5 and 40: the failover really happened under load); `predicted` (`predicted.txt` holds a number between 10 and 20). Wrong fixes: `promoted-only.sh` (no files), `table-first.sh` (the count taken table first, while orders flow: off by the orders in between; make it fail by having the check compare exactly), `clean-stop.sh` (`systemctl stop postgres@db1`, which ships everything first: lost 0, fails `lost-some`). About 30 minutes.

### 7.2 Recall on lag and loss

One row an item. Multiple choice follows content/README.md's length rules; the writer writes each choice in full and measures.

| Id | Kind | Skill | Idea, answer, mistakes |
| --- | --- | --- | --- |
| `est-lost-on-failover` | estimate | lag-and-loss | 100 acknowledged orders a second, copy 150 ms away one way, asynchronous, leader lost: orders lost? Within 10%. **15** (`rate * delay_ms / 1000`). Mistakes 30 (`rate * 2 * delay_ms / 1000`, the round trip), 0 (`"0"`, thinking confirmed means copied). Variants: 400, 80 → **32**; 250, 40 → **10**. |
| `est-lag-grows` | estimate | lag-and-loss | An import writes 6 MB of log a second for 30 minutes; the line carries 4. GB behind at the end (1 GB = 1000 MB)? Within 5%. **3.6** (`(make - carry) * minutes * 60 / 1000`). Mistakes 10.8 (`make * minutes * 60 / 1000`), 0.06 (`(make - carry) * minutes / 1000`). Variants: 10, 7, 40 → **7.2**; 5, 4.5, 60 → **1.8**. |
| `est-catch-up` | estimate | lag-and-loss | 3.6 GB behind; the line carries 4 MB/s and normal work writes 1. Minutes to catch up? Within 5%. **20** (`behind * 1000 / (carry - normal) / 60`). Mistakes 15 (`behind * 1000 / carry / 60`), 60 (`behind * 1000 / normal / 60`). Variants: 5.4, 7, 1 → **15**; 1.8, 4.5, 0.5 → **7.5**. |
| `est-seconds-at-risk` | estimate | lag-and-loss | The copy is 2.4 MB behind; an order is 300 bytes of log; 500 orders a second; the promise is "at most 5 seconds lost". Seconds of orders at risk? Within 5%. **16** (`behind_mb * 1000000 / bytes / rate`). Mistakes 8000 (`behind_mb * 1000000 / bytes`, orders not seconds), 4.8 (`behind_mb * 1000 / rate`). Variants: 1.2, 400, 600 → **5**; 9, 300, 1000 → **30**. |
| `count-the-lost` | predict_shell | lag-and-loss | `acked.txt` (101 to 110) and `have.txt` (101 to 106, 108, 111), sorted; `comm -23 acked.txt have.txt \| wc -l`. Prints `3`. The explanation: 111 was stored and never confirmed, and is not a loss. Pin in Git Bash and on Linux. |
| `read-the-lag` | predict_shell | lag-and-loss | The captured `\x` output of fact L7's two followers as `status.txt`; `grep -E 'application_name\|sync_state\|write_lag' status.txt \| awk '{print $3}'`. Prints six lines. Teaches where to look. |
| `mcq-lag-overstates` | mcq | lag-and-loss | `write_lag` reads 0.30 s on a 150 ms line. Right: about 0.15 s of writes is at risk, since the figure includes the reply's trip. Distractors: 0.30 s; 0.60 s; none, lag is only about reads. |


### 7.3 Recall on synchronous or asynchronous

| Id | Kind | Skill | Idea, answer, mistakes |
| --- | --- | --- | --- |
| `est-sync-throughput` | estimate | sync-or-async | A synchronous copy 40 ms away each way; 20 connections, one order at a time each. Most orders a second? Within 5%. **250** (`connections * 1000 / (2 * one_way_ms)`). Mistakes 500 (`connections * 1000 / one_way_ms`), 12.5 (`1000 / (2 * one_way_ms)`). Variants: 50, 25 → **1000**; 10, 100 → **50**. (The lab: 20 and 150 gives 66.7; 64 measured.) |
| `est-any-one-commit` | estimate | sync-or-async | A local commit takes 2 ms; copies 1 ms and 40 ms away each way; any one must confirm. Typical commit, ms? Within 10%. **4** (`local + 2 * min(near, far)`). Mistakes 82 (`local + 2 * max(near, far)`), 3 (`local + min(near, far)`). Variants: 3, 5, 60 → **13**; 2, 10, 35 → **22**. |
| `est-how-far` | estimate | sync-or-async | A commit may take 20 ms; 2 ms is local; a signal covers 200 km a millisecond in fibre. How far, in km, may a synchronous copy be? Within 5%. **1800** (`(budget - local) / 2 * km_per_ms`). Mistakes 3600 (`(budget - local) * km_per_ms`), 2000 (`budget / 2 * km_per_ms`). Variants: 10, 2 → **800**; 50, 5 → **4500**. |
| `mcq-copy-gone` | mcq | sync-or-async | One synchronous standby, named alone, loses power. Right: every commit waits until it returns or the setting is changed. Distractors: the leader carries on alone after a timeout; commits fail with an error at once; only reads are affected. |
| `mcq-silent-first` | mcq | sync-or-async | `FIRST 1 (db2, db3)`, db2 stops answering but its connection has not dropped. Right: commits wait for db2 until the sender's timeout ends the connection, 60 s by default. Distractors: db3 takes over at once; commits are confirmed unreplicated; db2 is skipped after one missed reply. |
| `mcq-role-setting` | mcq | sync-or-async | Orders are confirmed in 2 ms; the only synchronous standby is 60 ms away there and back. Right: these commits are not waiting for it; look for where the wait was switched off. Distractors: the standby is fast; lag is negative; the network cached the reply. |
| `typed-wal` | typed (text) | sync-or-async | "What is the file of changes a database writes before anything else, and ships to its copies? Name it." Answers: `write-ahead log`, `WAL`. Mistake: `backup` ("a backup is a copy of the data at one moment; the log is every change in order"). |

### 7.4 `fill-make-it-wait` (fill-in; the pair of 7.1), skills `sync-or-async`

**Not tried as a lab;** every mechanic is fact L4 or L8. The shop will no longer accept a lost order. `/etc/postgresql/16/main/conf.d/20-shop.conf` on db1 has two gaps (`synchronous_standby_names = '...'`, and `synchronous_commit = ...` planted as `local`); the prompt names the reload and says a wrong first gap makes every order wait while a wrong second one runs and protects nothing. The learner saves the desk's line before and after to `~/fill/before.txt` and `after.txt`. Checks: `waits` (with db2 made silent, a write as `shop` is not acknowledged in 4 s; restored after); `flows` (the desk has 50 or more acknowledgements in the last 2 s); `cost-seen` (`after.txt`'s commit figure is at least 250 ms and `before.txt`'s under 50). Wrong fixes: `local-left.sh`, `wrong-name.sh` (`'standby'`: fails `flows`), `not-reloaded.sh`. About 20 minutes.

### 7.5 Recall on quorums

| Id | Kind | Skill | Idea, answer, mistakes |
| --- | --- | --- | --- |
| `est-quorum-overlap` | estimate | quorums | 5 copies, writes wait for 3. Fewest copies a read must ask to be sure of the latest write? Exactly. **3** (`n - w + 1`). Mistakes 2 (`n - w`), 5 (`n`). Variants: 7, 4 → **4**; 6, 5 → **2**. |
| `est-quorum-failures` | estimate | quorums | N = 5, W = 4, R = 2. How many copies may be down with writes still accepted? Exactly. **1** (`n - w`). Mistakes 3 (`n - r`, that is reads), 2 (`(n - 1) / 2`). Variants: 7, 4, 4 → **3**; 9, 7, 3 → **2**. |
| `est-quorum-commit` | estimate | quorums | Copies 1, 12 and 45 ms away each way; a write needs any 2 of them; 2 ms local. Typical commit, ms? Within 10%. **26** (`local + 2 * (a + b + c - min(a, b, c) - max(a, b, c))`). Mistakes 4 (`local + 2 * min(a, b, c)`), 92 (`local + 2 * max(a, b, c)`). Variants: local 1; 2, 20, 50 → **41**; local 2; 5, 8, 70 → **18**. |
| `est-aurora-short` | estimate | quorums | Aurora: 6 copies, 2 a zone, writes need 4. A zone and one more copy are lost. How many copies short of a write quorum? Exactly. **1** (`write_q - (copies - per_zone - 1)`). Mistake 0 (`"0"`: three copies still serve reads, which need 3, not writes). No variants: a real system's numbers (fact Q3). |
| `typed-quorum-rule` | typed (text) | quorums | "Reads are sure to meet the latest write when W + R is greater than what? One letter." Answers: `N`. Mistake: `W` . |
| `mcq-any-one-is-a-quorum` | mcq | quorums | `ANY 1 (db2, db3)` on a leader: N and W? Right: N = 3, W = 2, counting the leader. Distractors: 2 and 1; 3 and 1; 3 and 3. |
| `mcq-promote-which` | mcq | quorums | The leader of that trio dies. Right: compare the two standbys' received positions and promote the higher, because an order may be on either. Distractors: the nearer one; either, they are identical; the one listed first. |


### 7.6 `example-two-leaders` (worked example; `prototypes/two-leaders.sh`), skill `conflicts`

**Tried** as a script (facts L10, L11); not run as a lab with checks. Two leaders, `east` and `west`, replicating a `stock` table both ways; a `sales` table (a row a sale, a random id); a rule that is off. Steps: (1) change a quantity on east, read it on west; (2) `sudo netlab link west eth0 down`, sell one pen on east and five on west (two pasted `update` lines), link `up`, read both: 45 and 49, swapped; save to `~/leaders/no-rule.txt`; the journal has no error; (3) pens back to 50, `sudo lab-rule last-writer-wins on`, repeat: both 45; save to `lww.txt`; a sale is missing and nothing says so; (4) repeat with sales as rows: both sides hold both rows and `select 50 - sum(n)` is 44; save to `rows.txt`; (5) insert the *same* new item on both sides while cut: read the error in the journal, see that step 1 no longer works, and stop there.

Checks: `diverged-seen` (`no-rule.txt` holds 45 and 49); `lww-seen` (`lww.txt` holds 45 twice); `rows-agree` (both leaders' `sales` hold the same two or more ids and sum alike); `stuck-seen` (a subscription's `apply_error_count` is above 0). Wrong fixes: `never-cut.sh` (the same writes with the link up: no conflict, `no-rule.txt` holds one value twice), `files-only.sh` (the three files typed by hand, no rows: fails `rows-agree` and `stuck-seen`). About 25 minutes. The page says which part is ours (open question 3).

### 7.7 Recall on conflicts

| Id | Kind | Skill | Idea, answer, mistakes |
| --- | --- | --- | --- |
| `est-lww-lost-stock` | estimate | conflicts | 50 pens. Cut off from each other, site A sells 1 at 12:00:01 and site B sells 5 at 12:00:02; last-writer-wins. Quantity both show afterwards? Exactly. **45** (`start - later`). Mistakes 44 (`start - earlier - later`, what really happened), 49 (`start - earlier`). Variants: 200, 12, 30 → **170**; 80, 7, 2 → **78**. |
| `est-gcounter-merge` | estimate | conflicts | A like counter keeps one count a site. Copy 1: A = 7, B = 3. Copy 2: A = 5, B = 6. The merged total? Exactly. **13** (`max(a1, a2) + max(b1, b2)`). Mistakes 21 (`a1 + b1 + a2 + b2`), 11 (`a2 + b2`). Variants: 12, 4, 9, 10 → **22**; 30, 18, 30, 25 → **55**. |
| `est-pn-counter` | estimate | conflicts | Added: A = 10, B = 4. Removed: A = 3, B = 1. Value? Exactly. **10** (`a_add + b_add - a_rem - b_rem`). Mistake 14 (`a_add + b_add`). Variants: 20, 5, 8, 2 → **15**; 9, 9, 1, 4 → **13**. Review-only. |
| `typed-lww` | typed (text) | conflicts | "Name the rule that settles a conflict by keeping the write with the latest timestamp." Answers: `last-writer-wins`, `last write wins`, `LWW`. |
| `mcq-fast-clock` | mcq | conflicts | Two sites use last-writer-wins; site B's clock runs 40 s fast. Right: for 40 s after any write by B, A's later writes to that record are dropped. Distractors: nothing, stamps are compared by the database; B's writes are rejected; both are kept. (Why clocks drift is topic 58's.) |
| `mcq-no-rule` | mcq | conflicts | Two PostgreSQL leaders with no conflict rule both change one row. Right: each ends with the other's value, and no error is logged. Distractors: replication stops; the later write wins on both; the row is locked. |
| `mcq-what-fits-a-crdt` | mcq | conflicts | Which fits a merging structure with nothing lost? Right: the number of likes on a post. Distractors: a bank balance that must not go below zero; a seat that one person may book; a username that must be unique. |


### 7.8 `write-promote-and-count` (write, and a review lab), skills `lag-and-loss`, `build-a-standby`, `quorums`

**Not tried as a lab;** its mechanics are facts L3, L7 and L12. A ticket office: `db1` leads with `ANY 1 (db2, db3)`; `db2` is next door, `db3` 200 ms away each way, and a second cut-rate line makes one of them fall behind (which one is set at the image's build from the lab's name, so the fresh copy differs from the review copy). The prompt: db1's building has lost power (`sudo lab-power db1 off` is given, to be run when ready); put the office back in business on the standby that loses the fewest tickets, and write how many confirmed tickets are gone in `~/lost.txt`. No commands beyond that one.

Checks: `right-one` (exactly one of db2 and db3 is out of recovery, and every id in the other's table is in its table); `selling` (the desk has acknowledgements in the last 2 s); `counted` (`lost.txt` equals the check's own count); `receipts-whole` (the receipts file has as many lines as the desk's journal says it acknowledged, plus the seed: an edited receipts file fails). Wrong fixes: `nearest.sh` (promotes by distance, when the far one is ahead), `both.sh` (promotes both: two leaders), `receipts-trimmed.sh` (deletes the lost ids from the receipts and writes 0), `guessed.sh` (writes the rate × delay estimate). About 15 minutes.

### 7.9 Ladder order for `topic.yaml`

Part 1: `example-lag-and-loss`, `est-lost-on-failover`*, `read-the-lag`*, `count-the-lost`, `est-lag-grows`*, `est-catch-up`, `est-seconds-at-risk`, `mcq-lag-overstates`. Part 2: `est-sync-throughput`*, `mcq-copy-gone`, `fill-make-it-wait`, `est-any-one-commit`*, `mcq-silent-first`, `mcq-role-setting`, `est-quorum-overlap`*, `est-quorum-failures`, `mcq-any-one-is-a-quorum`, `mcq-promote-which`, `write-promote-and-count`. Part 3: `example-two-leaders`, `est-lww-lost-stock`*, `est-gcounter-merge`, `mcq-no-rule`, `mcq-fast-clock`, `mcq-what-fits-a-crdt`. (* placed in the lesson as a `<Check>`.) 21 quick items, two worked examples, a fill-in, a write. Review-only: the rest of 7.2 to 7.7.

**Practised before proven.** `sync-or-async`: the fill-in and six items; the build's choice of setting is idea 10, `est-any-one-commit` and `mcq-silent-first`. `lag-and-loss`: the first example, the write, six items. `quorums`: five items and the figure. `conflicts`: the second example and five items (proven in the explain and the review pool only: open question 4). `build-a-standby`: **the gap to close.** The build is the learner's first standby, so idea 11 is followed by a boxed walk-through of the five parts with their commands (role, access line, `pg_basebackup -R -C -S`, start and enable, check), and `example-lag-and-loss` gains a step 0 that reads each part on the ready pair (`\du`, the last lines of `pg_hba.conf`, db2's `postgresql.auto.conf`, `select * from pg_replication_slots`). See open question 5.

## 8. Proofs

### 8.1 Build: `build-three-copies` (60 minutes; `prototypes/build/`), skills `build-a-standby`, `sync-or-async`, `quorums`

**Tried, whole contract** (below). **Story** (the writer sets it somewhere other than the shop: a clinic's appointment book; the prototype kept the shop's names). `db1` holds the data and takes 100 writes a second from `app`. `db2` (same building) and `db3` (another region, 40 ms away each way, reached over db1's second cable) have PostgreSQL installed and never started: their data folders are empty. The prompt gives the addresses, each machine's files, the unit names (`postgres@db2`), where the desk's line is, and these requirements and nothing else:

1. db2 and db3 each hold a full copy of db1's data and keep following it, each under its own name.
2. The copying uses an account that can do nothing else, and db1 accepts it from those two machines only, with a password.
3. A write that was acknowledged survives the loss of any one machine.
4. Losing either standby, or its link, never keeps a write waiting more than 3 seconds.
5. A write's commit normally takes under 30 ms.
6. All of it is still true after a reboot.

**Checks** (descriptions state end states; the commands are `prototypes/build/checks`):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `both-follow` | db1 shows `db2` and `db3` streaming; each says it is in recovery; a marker row written as the app's role through db1 appears on both within 5 s; db1 is still the leader | two fresh databases that merely run (`separate-databases.sh`); one standby |
| `own-role` | no sender's role is a superuser, `postgres` or the app's role, or can read the orders table; no replication rule in `pg_hba_file_rules` uses `trust`, `password` or `ident`, or admits every address | replicating as the superuser; `0.0.0.0/0 trust` |
| `no-acked-loss` | makes **both** standbys silent (`netlab link … silent`), writes as the app's role with a 4 s limit, mends the links (in an `EXIT` trap too) and waits until both standbys hold everything again: the write must **not** have been acknowledged | asynchronous; `alter role … set synchronous_commit = local` (the check writes as that role, so a setting anywhere is seen by its effect) |
| `survives-one-standby` | silent db3: a write is acknowledged within 3 s; mended; silent db2: the same | one named standby; `FIRST 2`; `FIRST 1 (…)` in either order (fact L9) |
| `fast-enough` | the middle one of 21 commits from `app` is under 30 ms | the far standby as the only or first synchronous one |
| `lasts` | `postgres@db1`, `@db2` and `@db3` are enabled (the restart trial then proves the rest) | started, not enabled |
| `scenery` | `netlab intact` (topology, the desk and its config are sealed); the desk has 150 or more acknowledgements in 2 s | editing the desk's connection line to skip the wait; a setting that stops all writes |

The two cutting checks come last, mend what they cut and change nothing the learner made, as the network base's rules allow. **Found while running the contract:** after a silent cut is mended, TCP may wait seconds before sending again, so a check that cuts again at once failed a correct setup once (`open-to-all`, first run). Each cutting check now ends by waiting until both standbys' `flush_lsn` has passed the leader's position at the mend (`mended` in the script). This belongs in the base's README.

**Contract as run** (`build/contract-run*.txt`): pristine fails six checks; `solution.sh` (eleven lines, applied in 30 s, 20 of them two silent `pg_basebackup` runs) passes all seven in 16 s and again after `docker restart`; thirteen wrong fixes each fail for their own reason: `async` and `shop-skips-the-wait` → `no-acked-loss`; `near-only` and `near-first` → `survives-one-standby`; `far-only`, `far-first`, `both-required` → `fast-enough` and `survives-one-standby`; `not-enabled` → `lasts`; `open-to-all`, `superuser-from-anywhere` → `own-role`; `one-standby`, `separate-databases` → `both-follow` and more; `wrong-names` → `both-follow`, `scenery` and more. **About 70 s a wrong fix, 16 minutes in all**, against the five-minute aim. To trim: keep `async`, `shop-skips-the-wait`, `near-first`, `far-only`, `open-to-all`, `not-enabled`, `separate-databases` (about 10 minutes); `-c fast` did not shorten the base backup.

### 8.2 Debug: `debug-the-drill-lost-orders` (45 minutes; `prototypes/debug/`), skills `build-a-standby`, `sync-or-async`, `lag-and-loss`

**Tried, whole contract** (below). **Prompt** (purpose, symptoms, count, rules; never what or where). The shop's database: `db1` leads; `db2`, in another region 60 ms away there and back, is its synchronous standby, so that no confirmed order is lost if db1's building is; `db3`, in db1's building, is an asynchronous copy the reports team reads; every standby has a slot of its own name. A fourth machine, db4, was retired in November. Since then:

- last week's drill pulled db1's plug, promoted db2, and found confirmed orders missing;
- db1's disk is filling: its database folder is far larger than the data in it, and grows;
- the reports team says db3 shows Monday's numbers.

There are three faults. Rules: db2 stays the one synchronous standby and db3 stays asynchronous (reports must never hold an order up); replication stays limited to the two standbys, with the replication account's password; no order may be removed and nothing rebuilt from scratch; the order desk and its settings are not to be changed.

**The faults** (planted at build): (1) `alter role shop set synchronous_commit = local`: the desk's commits take 2 ms beside a 60 ms round trip, `show synchronous_commit` as `shop` says `local`, `\drds` lists it. (2) a slot `db4` that nothing reads, holding 57 MB of log at boot and growing (`pg_wal` 97 MB). (3) db1's access file names db3 as `10.0.1.3/32` (it is `10.0.1.30`): db3's journal says `no pg_hba.conf entry for replication connection from host "10.0.1.30"`, and db3's own slot is therefore idle too, holding the same log. The trap between 2 and 3: two idle slots, one to drop and one whose reader must be mended.

**Checks:**

| Id | End state | Fails on |
| --- | --- | --- |
| `all-follow` | db2 and db3 stream; a marker row reaches both; db1 leads and still has its orders | fault 3; db3's slot dropped |
| `slots` | no slot is idle; the slots in use are exactly `db2` and `db3` | fault 2; a size cap in place of the drop; db3 re-pointed without its slot |
| `narrow` | as the build's `own-role` rules, and the access file has no unreadable line | `0.0.0.0/0 trust` to "fix" db3 |
| `reports-dont-slow` | with db3 silent a write is acknowledged within 3 s | `FIRST 2`, or db3 made synchronous |
| `no-acked-loss` | with **db2** silent a write as `shop` is not acknowledged in 4 s | fault 1; a server-wide setting that the role's own still overrides; `ANY 1 (db2, db3)`, where the copy in the same building counts as safe; synchronous switched off |
| `scenery` | sealed files intact; the desk is acknowledged; all three units enabled | the desk edited |

**Contract as run** (`debug/contract-run.txt`, 565 s): pristine fails four checks; the three-line solution passes all six in 18 s and again after `docker restart`; ten wrong fixes each fail: `role-setting-left`, `server-setting-only`, `sync-off` and `near-counts-as-safe` (`ANY 1 (db2, db3)`) → `no-acked-loss`; `slot-left` and `cap-instead-of-drop` (`max_slot_wal_keep_size`) → `slots`; `reports-left` and `both-slots-dropped` → `all-follow` and more; `hba-open` → `narrow`; `wait-for-both` (`FIRST 2`) → `reports-dont-slow`. The first run found two things: the image's own loopback replication rules tripped `narrow` (the check now reads addresses and methods only), and dropping a slot made at build failed until the data folder was copied at first boot (section 10, B1). About 45 s a wrong fix; six of them would bring it to about 6 minutes.

### 8.3 Explain

**Prompt.** "A shop's order database has a leader in one region. The owner asks you for a second copy so that a fire cannot lose orders, and later wants to take orders in two regions at once. Explain, in your own words: what the customer is told and when under asynchronous and synchronous copying, and what each can cost; how you would estimate the orders lost in a failover, with a number of your own; what 'any one of two' buys and what a failover must then check; what W + R > N promises; and what goes wrong when two regions both take writes, what last-writer-wins loses, and one way to lose nothing. Name one managed service for each kind of copy on one cloud."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `ack-and-cost` | yes | asynchronous confirms before the copy has the write, so a lost leader loses what had not arrived; synchronous confirms after, costs a round trip a commit and stops writes while the copy is unreachable |
| `loss-estimate` | yes | lost ≈ acknowledged writes a second × how far behind the copy is, with a worked number; lag can grow when the line is slower than the log |
| `quorum` | yes | waiting for any one of two copies survives one machine without stopping; promote the standby that is furthest ahead; W + R > N means a read meets the latest write |
| `conflicts` | yes | two leaders can change one record before hearing of each other; last-writer-wins keeps one write and silently drops the other, decided by clocks; a merging structure (a counter a site, a row an event) or one leader a record loses nothing |
| `clouds` | no | for example RDS Multi-AZ (synchronous) and read replicas (asynchronous); DynamoDB global tables or Cosmos DB for many leaders, last-writer-wins by default |

## 9. Review pool

Two or more a skill, mostly produced answers; `review_labs: [write-promote-and-count, review-orders-have-stopped]`.

- `sync-or-async`: `est-sync-throughput`, `est-how-far` (review-only), `typed-wal`, `mcq-role-setting`.
- `lag-and-loss`: `est-lost-on-failover`, `est-seconds-at-risk`, `est-catch-up`, `count-the-lost`.
- `build-a-standby`: `write-promote-and-count`, `review-orders-have-stopped`, and two review-only items: `mcq-idle-slot` (a slot nothing reads: the leader keeps its log without limit until the disk is full; distractors: the slot expires after a day; the standby is deleted; nothing) and `typed-recovery` ("Which function tells you whether a PostgreSQL server is a standby? Type its name." `pg_is_in_recovery`, also with `()`; `kind: text`, `case: sensitive` not needed).
- `quorums`: `est-quorum-overlap`, `est-quorum-failures`, `est-quorum-commit` (review-only), `est-aurora-short` (review-only), `typed-quorum-rule`.
- `conflicts`: `est-lww-lost-stock`, `est-gcounter-merge`, `est-pn-counter`, `typed-lww`.

**`review-orders-have-stopped`** (review lab, one fault, 10 minutes; **not tried as a lab**, its symptom is fact L8). The pair of 7.4, synchronous. Prompt: since this morning no order is confirmed (the desk's line shows it); one fault; the shop must end up taking orders and still never confirming one the standby does not hold. The fault: `postgres@db2` is stopped and disabled after "maintenance". Checks: `flows`; `waits` (as 7.4); `lasts` (enabled). Wrong fixes: `sync-switched-off.sh` (orders flow, `waits` fails), `started-not-enabled.sh`, `skip-for-the-desk.sh` (the role setting).

## 10. Platform work needed first

**From `lab-base-ds`** (all from Ubuntu 24.04's archive; versions as installed on 2026-12-12 or 13):

| What | Version, licence | Size, memory, boot |
| --- | --- | --- |
| `postgresql-16` with `postgresql-client-16` (`psql`, `pg_basebackup`, `pg_ctlcluster`) | 16.16-0ubuntu0.24.04.1; the PostgreSQL Licence | already asked by topic 52 (44.5 + 4.3 MB installed, and `libllvm17t64`, 121 MB, by `dpkg-query` here). `m5proto-repl-base` is 990 MB as Docker Desktop reports it, against the net base's 659 MB |
| `python3-psycopg2` (the order desk) | 2.9.9-1build1; LGPL by its `copyright` file's heading (the body was not read) | 465 KB installed; asked by topic 52 too |
| Nothing else. No `valkey`, no pooler, no load generator: the desk is the load. | | A four-machine lab (three databases and the desk at 100 orders a second) booted to `running` in under 8 s and used 130 MiB (`docker stats`) |

**Pieces the base must carry** (each is in `prototypes/base/` and was used by every run above):

| # | What | Smallest version |
| --- | --- | --- |
| B1 | **A machine's own PostgreSQL data.** `lab-enter`'s list of per-machine state folders gains `/var/lib/postgresql` (one line; tried). A lab lays each machine's folder down at build with `lab-pg-machine M seeded\|blank`, which also gives M its own `/etc/postgresql` with `cluster_name = 'M'`; better, a `postgres` service in `netlab enable` and a topology word. **And `lab-pg-firstboot`:** a folder that came with the image must be copied once at the container's first boot, or dropping a slot made at build fails with `could not rename file "pg_replslot/db4" … Invalid cross-device link` (overlayfs cannot rename a lower layer's directory; found by the debug's contract). |
| B2 | **`postgres@M.service`** as in the prototype: `Type=notify` with `NotifyAccess=all` (worked through `lab-enter`), `ExecReload` a HUP, `KillSignal=SIGINT`, `Restart=on-failure`. `recovery_init_sync_method = syncfs` and `listen_addresses = '*'` in the image's `conf.d/00-lab.conf`. A plain `postgresql.service` that says "runs on each machine, as postgres@MACHINE", like the base's other plain units. |
| B3 | **`lab-power M off\|on`**: every cable of M down within milliseconds, then its units killed; `on` brings them back. `off` was used in every failover above; **`on` was not tried.** Topic 57 will want the same word; it could be `netlab power`. |
| B4 | **The order desk** (`orders`, `orders@.service`, `/etc/shop/orders.conf`): rate, connections, a connection line that may list two hosts; receipts in `/var/lib/shop/acked`; a line a second in the journal; orders turned away after 5 s of queue. 150 lines of Python. Other topics that need "writes that are counted" (57, 61) can use it. |
| B5 | For `example-two-leaders`: `wal_level = logical`, the publications and subscriptions made at build, the `lww` trigger (off) and `lab-rule last-writer-wins on\|off`. `lab-rule` is **not prototyped**; the trigger is. |
| B6 | Check helpers for `checklib.sh`: `pg M SQL…` (psql as `postgres` on M, bare answer), `mended` (above), and a marker-row probe. A `desk_check` table owned by the app's role in every seeded database, so no check writes into the learner's tables. |

**In the app:** two figures in `web/src/figures`: `replication-timeline.tsx` (a drawing) and `quorum-overlap.tsx` with `quorum.ts` and its tests (to try). Nothing in the validator: every estimate uses only `min`, `max` and arithmetic. `tools/reading_html.py` may gain "PostgreSQL" (section 6); not needed. **No ADR.**

## 11. Cost and time

- **Money:** none; no cloud account is touched.
- **Learner minutes** (lab minutes are estimates from doing each by script and reading the prompts, **not timed at a keyboard**): lesson 33 (4,300 words) and its video 10; 21 quick items 32; `example-lag-and-loss` 30; `fill-make-it-wait` 20; `write-promote-and-count` 15; `example-two-leaders` 25; build 60; debug 45; explain 20: **290**, in three parts of about 60, 95 and 70 before the proofs.
- **CI container time:** build 16 minutes with thirteen wrong fixes, about 10 with seven; debug 9.4 minutes with ten; the other five labs are not built (by their size about 3 minutes each). **About 41 minutes for the topic** as designed, about 31 with the trims, in a shard of its own.
- **Image:** the base as above; each seeded or ready-made copy adds 45 MB, the debug's planted log about 100 MB.

## 12. Open questions, each with a recommendation

1. **Leaderless replication has no lab.** Nothing light and real in Ubuntu's archive is leaderless with tunable quorums. Cassandra is the honest choice and costs a JVM a node; Garage (one static binary, AGPL-3.0) is lighter; both are from outside the archive and **neither was tried**. **Recommendation:** no lab: quorums are sums (four estimates and the figure), and PostgreSQL's `ANY k` is a real write quorum the learner sets and cuts. A real leaderless lab, if wanted, belongs with Module 13's storage topics, Garage first.
2. **Who owns "quorum"?** This topic needs it first (W, R, N) and topic 57 needs it for elections. **Recommendation:** 56 defines `quorum` in its glossary as "the least number of copies that must answer for an operation to count"; 57 uses it and defines `majority` and `split brain`.
3. **The last-writer-wins rule in `example-two-leaders` is ours** (a ten-line trigger); PostgreSQL 16 has none. **Recommendation:** keep it, labelled as ours on the page; the swap without it and the stop on a doubled key are the database's own and the stronger lesson.
4. **`conflicts` is proven by the explain and the review pool, not by the build or the debug.** A conflict to debug needs a resolution to check, and every resolution in PostgreSQL is hand surgery on rows. **Recommendation:** accept it, as Module 4's audit topic accepted `cloud-audit-trails`; the worked example's checks make the learner produce the conflict.
5. **The build is the learner's first standby.** **Recommendation:** the walk-through and step 0 (section 7.9); if the first learner stalls, add `example-one-standby` (20 minutes) and drop the fill-in.
6. **A learner with `sudo` can edit the receipts**; `receipts-whole` compares them with the desk's journal. The module-wide question is already with the critic.
7. **Overlaps found.** *53*: it measures a stateless pair's switch in seconds and offered to take this topic's promote time into its sheet; **recommend no** (this topic's number is orders, and the lab is full). Its `standby`, `failover` and `active-active` are used, not redefined. *55*: a stale read is one sentence here; CAP's choice is idea 8 against idea 15, said in one line. *57*: this topic promotes by hand and names split brain once; automatic failover is 57's, and `lab-power` and the desk are offered to it. *58*: `mcq-fast-clock` only. *54*: GitHub 2018 is its story; this topic uses GitLab 2017. *62*: the desk turning orders away is load shedding, unnamed here. *Modules 13 and 22* own the clouds' products and RPO in depth.
8. **Checkpoint 5.** To be fair, this topic must have taught: lost writes = rate × lag as a line of an estimate; a synchronous copy in a second zone as the standard cure for a database that is a single point of failure, with its price in milliseconds; and that a cross-region copy is asynchronous unless paid for.
9. **No sheet:** `sheet-check` and `fal-check` are not used.

## Not verified

- **Not tried as labs** (no image with checks, no contract): `example-lag-and-loss`, `fill-make-it-wait`, `example-two-leaders`, `write-promote-and-count`, `review-orders-have-stopped`; their mechanics ran by script, as each section says. Not tried at all: `lab-power M on`; `lab-rule`; the `sales`-rows step (rows with different keys did cross both ways); a throttled line that makes one of two standbys fall behind; `receipts-whole`.
- **No lab ran under the real `tools/labcheck.py`**; `contract.sh` copies its order of work. The build's contract ran before `lab-pg-firstboot` joined the base; only the debug ran with it.
- **Nobody timed a lab at a keyboard.** Every learner minute for a lab is an estimate.
- **Neither video was watched.** Their titles, lengths (576 s, 1,520 s), embedding (oEmbed 200) and the licence line on the watch page were read; what each covers is from the titles. The writer watches both before choosing `resources[0]`.
- **Not read:** Shapiro et al.'s CRDT report; Kleppmann's book; the body of `psycopg2`'s licence; anything about Cassandra's or Garage's weight (open question 1 is from general knowledge); pgEdge's and EDB's conflict rules (named from memory in question 3 and in the worked example's note: check or drop the names); whether CI's runner shows the same commit times (all measurements are Docker Desktop on one PC, with other designers' containers running beside them).
- **GitLab's licence** was not found on the page (recorded as linked). **Azure's** first page tried returned 404; fact C3 quotes the reliability page.
- **Arithmetic:** every estimate was worked by hand, not run through the validator or `tools/make_variant.py`.
