# Writing brief: `csa.ds.consensus` (topic 57), Consensus

Design only; nothing here is in the repository. Sources were read on 2026-12-12 and 2026-12-13 **as each page's own text** (`curl`, then `tools/strip.py` or `pdftotext`; copies in `research/`) unless a row says otherwise. Mechanics marked **tried** ran on those days in Docker Desktop 29.10.1 on the owner's PC, in privileged systemd containers `FROM lab-base-net`, started as `labcheck` starts them; every image and container was removed afterwards. Under `prototypes/`: `base/` (what this topic asks of `lab-base-ds`), `three/`, `sites3/`, `five/`, `brain/` (mechanics), `build/` and `debug/` (whole labs), `contract.py` (the estimation designer's, adapted), `captured/` (real output).

## 1. What the learner will be able to do

1. Say why "the standby takes over when the primary stops answering" produces two leaders, and what **split brain** costs.
2. Do the **majority** sums in their head: the quorum of N, the failures N survive, the smallest cluster for F failures, why four survives no more than three, what a spread across sites leaves after a site is lost.
3. Explain **Raft** in outline and read it off a running cluster; explain **Paxos** in outline; say how Raft, Multi-Paxos and ZooKeeper's Zab relate.
4. Run a real consensus cluster (etcd): read who leads and in which term, predict what each side of a partition does, lose quorum and get it back, replace and add members, fit the timings to the links.
5. Say what a **lock or lease** from such a system guarantees and what it doesn't, and what a **fencing token** adds.
6. Say where consensus sits in etcd, ZooKeeper, DynamoDB, Spanner and Cosmos DB, from what each documents.

**The six-month core**, which the review pool is built around:

- A machine can't tell a dead peer from an unreachable one. Any rule of the form "if I can't hear the leader, I lead" makes two leaders when a link is cut.
- Majority of N is N/2 rounded down, plus 1. N members survive (N − 1)/2 failures, rounded down: 3 survives 1, 4 survives 1, 5 survives 2. Two sites can never survive the loss of either; three can.
- The quorum is counted over the members the cluster was told it has, not the ones still alive.
- A term is a numbered reign. At most one leader a term; a higher term always wins; a leader that can't reach a majority can't commit anything, whatever it believes.
- Election timeout at least ten round trips; heartbeat about one round trip (etcd's rule). Too tight and the cluster holds elections instead of working.
- A lock is a lease: it runs out, and the old holder may not know. Only the thing written to can refuse it, by a number that only goes up.
- Consensus picks one history. It does not bring back writes that never reached a majority.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.replication]` (topic 56), which should reach `csa.ds.consistency` (55) and `csa.ds.fallacies` (54) through its own.

**Builds on (for the writer):**

| Topic | What this topic uses |
| --- | --- |
| `csa.ds.replication` (56) | leader and follower, the replication log, **read and write quorums (N, W, R)**, data lost in a failover. This topic says once that a majority quorum is W = R = majority and never re-teaches N, W, R. |
| `csa.ds.consistency` (55) | linearizable against stale reads, CAP. An etcd read is linearizable by default and a cut-off member refuses it; `--consistency=s` is the stale read (tried). |
| `csa.ds.fallacies` (54) | "partition" in one sentence, and Cloudflare's 2 November 2020 etcd incident: pointed back to, not retold. |
| `csa.ds.availability` (53) | failover, standby, single point of failure, failure domain. Its pair is stateless; this topic is what a stateful pair needs. |
| Modules 1 and 3 | `systemctl enable --now`, `journalctl -u`, reading a unit file and a twelve-line shell script; the network labs' machines, `on MACHINE`, `netlab link … down`. **Nothing here asks the learner to write a program.** |

**Terms this topic defines** (its `glossary.yaml`; `content/topics/*/glossary.yaml` searched 2026-12-13, none is taken): consensus; quorum (alias: majority quorum); split brain; leader election; Raft; Raft term (not `term`, an everyday word); election timeout; heartbeat; candidate; committed entry; replicated log; Paxos; Multi-Paxos; Zab; lease; fencing token; fencing; witness (alias: tiebreaker); failure detector; learner member (alias: non-voting member); safety; liveness.

**Terms another topic owns:** `quorum` is **disputed with 56** (section 12, question 1). Leader, follower, replica, failover: 56 and 53. Linearizability, stale read, CAP: 55. Logical clock: 58 ("a term is a logical clock" is the Raft paper's phrase; one sentence). Two-phase commit: 62 (named once, as **not** consensus: it stops when its coordinator dies). Health check, timeout, retry: 62 and `csa.net.load-balancing`. Lease: `csa.sec.secrets` uses the word for OpenBao's secrets without a glossary entry; same idea, one sentence.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `quorum-sums` | Majority of N; failures survived; smallest N for F failures; even sizes; a spread across sites after a site is lost; two sites against three; which follower a write waits for. **A calculation skill: five estimates.** |
| `elections-and-terms` | Dead or cut off; heartbeat and election timeout; Raft's states, terms and votes; reading leader and term from `etcdctl` and the journal; what the old leader believes; fitting timings to the round trip. **Estimates and doing.** |
| `split-brain-and-fencing` | The naive standby; what split brain costs; locks as leases; the paused or cut-off holder; fencing tokens; what `etcdctl lock` does and doesn't do. |
| `raft-and-paxos` | Safety and liveness; the replicated log; Raft's commit rule; Paxos's roles and two phases; Multi-Paxos; Zab. |
| `run-a-cluster` | etcd from its configuration; the data directory as identity; size and placement; partitions, quorum loss and recovery; replacing and adding members; clients that list every member. **A doing skill.** |
| `consensus-in-products` | What etcd, ZooKeeper, DynamoDB, Spanner and Cosmos DB each document; what a managed service hides and what still shows. |

Six skills; each is practised before a proof asks for it and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in three parts of about 30 minutes, cut at the questions. Eleven `<Check>` questions stand after the ideas they test (starred in section 7.8). The lesson carries the topic: the main resource is a video (section 6) that plays in the page, and every item can be answered from the lesson's own text.

### Puzzle (draft, 47 words; answer 96)

`question`: "A database has a primary and a standby in two buildings. The standby's rule: if the primary stops answering for five seconds, take over. One night a digger cuts the cable between the buildings. Both machines are fine. What does each one do, and who is right?"

Answer: "The primary carries on: nothing happened to it. The standby hears silence, decides the primary is dead and takes over. Now there are two primaries, each taking orders the other never sees. Neither can know it is wrong, because from inside one building a dead neighbour and a cut cable look the same. No rule that one machine can apply alone fixes this. The answer in every serious system is the same: nobody leads without the agreement of more than half of a fixed group. Two buildings can't give you that. Three can."

### Part 1: who is in charge? (about 1,300 words)

1. **Why one leader.** Topic 56's leader gives writes one order. Left open there: when it dies, who decides who is next?
2. **Dead or cut off: you can't tell.** A **failure detector** is a heartbeat and a timeout. It reports silence, and silence has two causes. Picture: two rooms joined by one telephone; when it goes quiet, neither knows whether the other fainted or the line was cut.
3. **Split brain, shown** (fact T10). The lab's stock database with the standby's twelve-line watcher printed in the lesson. Stop the primary and both standbys promote; the office then sells the same lamp from both. Define **split brain** and its cost: two histories that can't both be kept, double-spent stock.
4. **The majority rule.** Nothing is decided without more than half of a fixed list of members. Two majorities of one list share a member, so two leaders can't both be confirmed. The sums F1 to F3 with etcd's table for 1 to 9 (E2). **Four survives no more than three.** The list is fixed: five with two dead still needs three.
5. **Sites** (F4, F5). Two sites can't survive the loss of either; a third holding one member (a **witness**) fixes it: 2-2-1. The price (F8, T6): a write waits for the majority's slowest member, so every write crosses a link.


### Part 2: how the agreement is reached (about 1,500 words)

6. **Consensus, the problem.** Agree on one value (the next entry of a log) though machines crash and messages are late. **Safety**: never two different decisions. **Liveness**: a decision once enough can talk. A partition takes liveness, never safety. A **replicated log** applied in one order gives every member the same state.
7. **Raft in outline** (R1 to R6). **Terms**, numbered reigns. Follower, **candidate**, leader. Heartbeats; a follower that hears none for its **election timeout** raises the term and asks for votes; one vote a member a term, refused to a candidate whose log is behind; a majority makes a leader; random timeouts make ties rare. An entry is **committed** once a majority has stored it, and only then is the client told yes. A higher term makes an old leader step down. Picture: a chaired meeting with numbered sessions, where nothing is minuted until most of the room has written it down, and a chair who walks back in with a lower session number is told to sit.
8. **What the lab shows** (T2 to T4). Leader cut off: a new one in about 1.3 s, term 3. For a second the old one still says it leads, in term 2: two "leaders" told apart by the term, and only one can commit. A write on the cut-off side fails after five seconds; a stale read still answers. Alone, the old leader calls election after election, and its return forces one more (etcd 3.4 has pre-vote off).
9. **Timings** (R6, E3, F6, F7, T7, T8, T17). Raft's rule; etcd's defaults of 100 and 1,000 ms; etcd's rule for slow links; the election timeout counted in whole heartbeats; what too tight looks like (term 163 in forty seconds, no leader kept).
10. **Paxos in outline** (P1 to P4). **Proposers**, **acceptors**, learners. Phase 1: a proposer picks a higher number and asks a majority to **promise** to ignore lower ones; each reports what it already accepted. Phase 2: it asks them to **accept** a value (the one already accepted under the highest number, else its own); a majority accepting means chosen. Two proposers can outbid each other for ever, so real systems pick one, a leader, who skips phase 1 from then on: **Multi-Paxos**. For an architect: proposal numbers are terms, promises are votes, both rest on overlapping majorities; the Raft paper calls its result "equivalent to (multi-)Paxos".
11. **Zab** (Z1, Z2). ZooKeeper's own atomic broadcast: a leader, numbered epochs, every change stamped with a rising id, agreed by a quorum; its documentation says it is not Paxos.


`<Story>` after 9 (draft facts, G1; the writer reads the page again; at most 200 words). **Title:** "GitHub's 43 seconds, 2018". **Source:** https://github.blog/news-insights/company-news/oct21-post-incident-analysis/ , "October 21 post-incident analysis", `license="linked, not copied"`. On 21 October 2018, maintenance cut GitHub's US East Coast hub from its main East Coast data centre for 43 seconds. Orchestrator, which manages its MySQL clusters and "is built on top of Raft for consensus", lost its leader there; its members on the West Coast and in the East Coast cloud "were able to establish a quorum" and promoted West Coast databases. The election was correct. But the old East Coast primaries held "a brief period of writes that had not been replicated" west, and the West now had writes of its own. Service was degraded for 24 hours and 11 minutes. The lesson: consensus chose one leader cleanly and could not bring back writes that had never reached the other side (topic 56).

### Part 3: using it (about 1,400 words)

12. **What it is for.** Every write waits for a majority, so consensus holds the few facts everything else depends on: who leads something else, who is a member, configuration, locks. etcd holds all of a Kubernetes cluster's state (E1, K1).
13. **Where the clouds differ: you rarely run it, you choose around it.** AWS: DynamoDB's replication groups, Multi-Paxos, a leader **lease**, and a new leader that waits out the old one's lease (D1): fencing by waiting. Google Cloud: Spanner's Paxos per split, one leader a replica set (S1). Azure: Cosmos DB commits on a majority quorum and names no algorithm (C1); don't claim one. Managed Kubernetes on all three keeps etcd for you. What still shows: three zones, because a majority needs three failure domains; a leader lives somewhere, so far-away writes pay the round trip.
14. **Locks are leases** (L1, T11 to T13, F9). A lock that never ran out would be held for ever by a dead holder, so every lock from such a store is a **lease**. The trap: a holder that is paused or cut off doesn't know its lease ran out; etcd gives the lock to the next after 10 s and the first is still running. What works: the thing written to refuses the stale holder, by a number that only rises (a **fencing token**; `ETCD_LOCK_REV`), or, when that thing is the store itself, by a transaction conditional on the lock key. The blunter form: power the other machine off first (**fencing**).
15. **Running one** (E2, E4, T14, T16 to T18). Sizes 3, 5 or 7. No failure domain holds a majority. Membership changes one at a time, the dead member out before its replacement in; a new member can join as a **learner**. A member's data directory is its identity: the `initial-…` lines are read once. Clients list every member and really move on when one is silent. Losing a majority for good is a restore from a snapshot (named only; Module 22).


### Figures

1. **`quorum-explorer`, one "to try" (new; none of the existing figures fits).** A row of N circles (a stepper, 1 to 9) with a draggable cut that splits them into two groups; each side is labelled "majority: can elect and write" or "minority: refuses", and a line under it gives majority and failures survived. At N = 4 cut 2-2 both sides say "refuses". Sums in `quorum.ts` with tests.
2. **`raft-terms`, a drawing (new).** A timeline for three members across terms 2 and 3: heartbeats, the cut, a follower's timeout, the vote, the new leader's heartbeats, and the old leader's line running on alone, marked "still thinks it leads (term 2)".

**Recap:** the six-month core of section 1.

## 5. Verified facts

Read 2026-12-12 and 2026-12-13. "Text" means read as the page's own text (copies in `research/`).

### 5.1 Formulas, derived and worked

| # | Formula | Derivation and one worked example |
| --- | --- | --- |
| F1 | majority(N) = ⌊N/2⌋ + 1 | The smallest whole number above N/2. N = 6: 3 + 1 = **4**. N = 7: 3 + 1 = **4**. etcd writes "(n/2)+1" (E2). |
| F2 | failures survived = N − majority(N) = ⌊(N − 1)/2⌋ | N = 4: 4 − 3 = **1**. N = 5: 5 − 3 = **2**. Matches etcd's table (E2) and ZooKeeper (Z1). |
| F3 | smallest N for F failures = 2F + 1 | From F2. F = 3: **7**. |
| F4 | spare after a site is lost = N − (members there) − majority(N) | The quorum is still of N. Nine as 4, 3, 2, the 4 lost: 9 − 4 − 5 = **0**. The tempting wrong sum treats the five left as a new store: ⌊4/2⌋ = 2. |
| F5 | no split over two sites survives the loss of either | Surviving each loss needs a ≥ ⌊N/2⌋ + 1 and b ≥ ⌊N/2⌋ + 1; added, N ≥ 2⌊N/2⌋ + 2 > N. |
| F6 | election timeout ≥ 10 × round trip; heartbeat 0.5 to 1.5 × round trip | etcd's rule (E3), not a law. 120 ms: at least **1,200 ms**; 60 to 180 ms. |
| F7 | a follower's timer is drawn from [timeout, 2 × timeout − 1] | etcd 3.4.30, `raft/raft.go` line 1587: `r.electionTimeout + globalRand.Intn(r.electionTimeout)` (text). With 1,500 ms: just under **3,000 ms** at most before an election starts. |
| F8 | a write waits for the (majority − 1)-th fastest follower | The leader counts itself. Five as 2-2-1, leader at a site of two, followers at 2, 120, 120, 120 ms: the second fastest is **120 ms**. As 3-1-1, leader among the three: 2, 2, 120, 120: **2 ms**. The course's own wording; consistent with T6. |
| F9 | two-holder window = pause − lease, when the pause is longer | Lease 10 s, pause 25 s: the next holder starts at 10 s, the first wakes at 25 s: **15 s**. |

### 5.2 Sources

| # | Claim | Source |
| --- | --- | --- |
| R1 | Raft "is a consensus algorithm for managing a replicated log. It produces a result equivalent to (multi-)Paxos". | Ongaro and Ousterhout, "In Search of an Understandable Consensus Algorithm (Extended Version)", https://raft.github.io/raft.pdf (text) |
| R2 | "Election Safety: at most one leader can be elected in a given term." Leader Completeness: "if a log entry is committed in a given term, then that entry will be present in the logs of the leaders for all higher-numbered terms". | same, Figure 3 |
| R3 | "A candidate wins an election if it receives votes from a majority of the servers in the full cluster for the same term. Each server will vote for at most one candidate in a given term, on a first-come-first-served basis". A voter "denies its vote if its own log is more up-to-date". | same, 5.2 and 5.4.1 |
| R4 | "election timeouts are chosen randomly from a fixed interval (e.g., 150–300ms)". | same, 5.2 |
| R5 | "Terms act as a logical clock in Raft, and they allow servers to detect obsolete information such as stale leaders." A server that sees a higher term "convert[s] to follower". | same, 5.1 and Figure 2 |
| R6 | "A log entry is committed once the leader that created the entry has replicated it on a majority of the servers". Timing: broadcastTime ≪ electionTimeout ≪ MTBF; "The broadcast time should be an order of magnitude less than the election timeout", which "is likely to be somewhere between 10ms and 500ms". | same, 5.3 and 5.6 |
| P1 | Roles: "proposers, acceptors, and learners". | Lamport, "Paxos Made Simple", 1 Nov 2001, https://lamport.azurewebsites.net/pubs/paxos-simple.pdf (text) |
| P2 | Phase 1: "A proposer selects a proposal number n and sends a prepare request with number n to a majority of acceptors"; an acceptor that has answered no higher number "responds … with a promise not to accept any more proposals numbered less than n and with the highest-numbered proposal (if any) that it has accepted". Phase 2: an accept request for n with "the value of the highest-numbered proposal among the responses, or … any value if the responses reported no proposals". | same, 2.2 |
| P3 | "Because any two majorities have at least one acceptor in common, this works". | same, 2.2 |
| P4 | "To guarantee progress, a distinguished proposer must be selected as the only one to try issuing proposals." | same, 2.4 |
| E1 | etcd "is written in Go and uses the Raft consensus algorithm to manage a highly-available replicated log". | https://github.com/etcd-io/etcd README (raw text, main branch) |
| E2 | "For a cluster with n members, quorum is (n/2)+1." Its table, size/majority/tolerance: 1/1/0, 2/2/0, 3/2/1, 4/3/1, 5/3/2, 6/4/2, 7/4/3, 8/5/3, 9/5/4. "an etcd cluster probably should have no more than seven nodes. Google Chubby lock service … suggests running five nodes." | https://etcd.io/docs/v3.4/faq/ (text) |
| E3 | Defaults: "a 100ms heartbeat interval", "a 1000ms election timeout". Heartbeat "normally around 0.5-1.5x the round-trip time". "Election timeouts must be at least 10 times the round-trip time". "The upper limit of election timeout is 50000ms (50s)". "The heartbeat interval and election timeout value should be the same for all members in one cluster." | https://etcd.io/docs/v3.4/tuning/ (text) |
| E4 | Adding a member to a 3-member cluster with one down raises the quorum to 3 of 4, and if the new one is misconfigured "there's no way to recover quorum"; removing the downed member first keeps it at 2. `strict-reconfig-check` rejects "reconfiguration requests that would cause quorum loss". | https://etcd.io/docs/v3.4/faq/ (text) |
| E5 | etcd 3.4.30's own help: `--heartbeat-interval '100'`, `--election-timeout '1000'`, `--pre-vote 'false'`, `--strict-reconfig-check 'true'`; `etcdctl lock --ttl=10` "timeout for session". The lock command gives its child `ETCD_LOCK_KEY` and `ETCD_LOCK_REV` (source, lines 110 and 111, text). | run in the prototype image; https://raw.githubusercontent.com/etcd-io/etcd/v3.4.30/etcdctl/ctlv3/command/lock_command.go |
| E7 | Ubuntu 24.04's archive (universe) has `etcd-server` and `etcd-client` **3.4.30-1ubuntu0.24.04.3**, Apache-2.0 (the package's copyright file; ten files BSD-3-clause). etcd.io's 3.4 pages say "This version of etcd is no longer supported"; its menu lists 3.5 to 3.8. | `apt-cache policy`, the package's copyright file (prototype); https://etcd.io/docs/v3.4/faq/ (text) |
| K1 | Kubernetes: etcd is the "Consistent and highly-available key value store for all API server data". "a five-member cluster is recommended in production". | https://kubernetes.io/docs/concepts/overview/components/ ; https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/ (text; pages CC BY 4.0) |
| Z1 | "As long as a majority of the servers are available, the ZooKeeper service will be available." "with four machines ZooKeeper can only handle the failure of a single machine". | ZooKeeper 3.9 documentation, https://zookeeper.apache.org/doc/r3.9.4/zookeeperOver.html and zookeeperAdmin.html (text) |
| Z2 | "At the heart of ZooKeeper is an atomic messaging system that keeps all of the servers in sync." Proposals are agreed "with a quorum of ZooKeeper servers" and "stamped with a zxid". "Isn't this just Multi-Paxos? No, Multi-Paxos requires some way of assuring that there is only a single coordinator. We do not count on such assurances." The admin guide names "the ZAB protocol and the Fast Leader Election protocol". | https://zookeeper.apache.org/doc/r3.9.4/zookeeperInternals.html and zookeeperAdmin.html (text). The name "Zab" comes from Junqueira, Reed and Serafini's 2011 paper, **not read**. |
| D1 | "The replicas for a partition form a replication group. The replication group uses Multi-Paxos for leader election and consensus. Any replica can trigger a round of the election. Once elected leader, a replica can maintain leadership as long as it periodically renews its leadership lease. Only the leader replica can serve write and strongly consistent read requests." "A write is acknowledged to the application once a quorum of peers persists the log record". "The new leader won't serve any writes or consistent reads until the previous leader's lease expires." | Elhemali and others, "Amazon DynamoDB: A Scalable, Predictably Performant, and Fully Managed NoSQL Database Service", USENIX ATC 2022, https://www.usenix.org/system/files/atc22-elhemali.pdf (text). **The DynamoDB Developer Guide's read-consistency page does not mention Paxos** (text, searched). |
| S1 | "Spanner uses a synchronous, Paxos-based replication scheme, in which voting replicas take a vote on every write request before the write is committed." One leader a Paxos replica set. | https://docs.cloud.google.com/spanner/docs/replication (text) |
| C1 | "Replica-sets durably commit writes using a majority quorum". | https://learn.microsoft.com/en-us/azure/cosmos-db/global-dist-under-the-hood (text). No algorithm is named on the page. |
| L1 | A lock is wanted "for efficiency" or "for correctness". If a "GC pause lasts longer than the lease expiry period, and the client doesn't realise that it has expired, it may go ahead and make some unsafe change." The fix: "include a fencing token with every write request to the storage service"; with ZooKeeper, "the zxid or the znode version number". | Kleppmann, "How to do distributed locking", 8 Feb 2016, https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html (text; CC BY 3.0 by the page's footer) |
| G1 | The story's facts, as quoted in section 4. | https://github.blog/news-insights/company-news/oct21-post-incident-analysis/ (text) |

### 5.3 Tried (Docker Desktop 29.10.1, the owner's PC; output in `prototypes/captured/`)

| # | What was seen | File |
| --- | --- | --- |
| T1 | Three members as `etcd@e1` to `etcd@e3` on the network base's machines: boot 2.2 to 2.8 s, all healthy 0.6 s later; 46 MiB for the container, 28 to 29 MB a member. Five members at three sites behind a router: boot 3.3 s, 60 MiB. | `three/`, `five/` |
| T2 | The leader's cable cut, defaults: a new leader 1,330 ms later, term 2 → 3. Asked on itself, the old leader still said leader, term 2, at that moment, and "no leader" three seconds later. | `election-3-default.txt` |
| T3 | On the cut-off member `put` and a default `get` each failed after 5 s (`Error: context deadline exceeded`); `get --consistency=s` answered with the old value; `endpoint health` called it `unhealthy`. | same, `quorum-loss-3.txt` |
| T4 | Alone, the old leader's journal shows `became candidate at term 19`, 20, 21 …; on its return the store held one more election (term 23) and changed leader; it caught up 5.1 s after the cable. **`RAFT TERM` in `endpoint status` is the term of the last entry the member applied**, so a cut-off member shows its old term there. | `election-3-default.txt` |
| T5 | Two of three cut off: the last says no leader, refuses writes, lists three members, answers stale reads. One cable back: writes 1.3 s later. `docker restart`: all back, same data, term one higher. | `quorum-loss-3.txt` |
| T6 | Three members at three sites, delay on each leg (`tc netem`), defaults. Leader killed, time to a new one: 2.3 s at no delay, 2.5 s at a 100 ms round trip, 4.7 s at 400 ms; one write then took 66, 141 and 450 ms. No election in 25 quiet seconds at any. | `election-delay.txt` |
| T7 | Round trip 1,200 ms, defaults: no steady leader; term 163 after 40 s; leaders elected and lost within a second. | by hand, not saved |
| T8 | Five members 2-2-1, 120 ms round trip, heartbeat 20 and election 100: first leader after 31.6 s at term 248; a killed leader replaced after 22 s once and not at all the second time; left overnight, term 17,731. Four members 2-2 with the same: 73 elections won and lost in 150 s; with 50/250 and 100/500, steady. | `timing-five.txt`, `timing-four.txt` |
| T10 | Valkey 7.2.14, a primary and two replicas each running the watcher: primary stopped, both promoted within 6 s; `decr` on one and `decrby 3` on the other left 4 and 2. | `split-brain.txt` |
| T11 | Promotion under `etcdctl lock shop/primary …` on all three: holder stopped, exactly one replica promoted 2.1 to 2.2 s later. `ETCD_LOCK_REV` was 2, then 5, then 6. | same |
| T12 | The holder's cable to etcd cut, its client network up: 9.9 s later (the 10 s lease) the other replica held the lock and promoted. **The first holder's `etcdctl` and its command kept running; both were primaries**, also after the cable returned. | same |
| T13 | `etcdctl txn` with the condition `create("KEY") > "0"`: `SUCCESS` with the live lock key, `FAILURE` with one whose lease had run out, the value unchanged. | `fencing-txn.txt` |
| T14 | A member whose data directory was lost, started as it was: the unit fails and stays failed. `member remove`, `member add`, `initial-cluster-state: existing`, start: joined with a new ID and the data. A second `member add` seconds later: `etcdserver: unhealthy cluster`. | `replace-member.txt` |
| T15 | `etcdctl` 3.4 stops with "conflicting environment variable "ETCDCTL_ENDPOINTS" is shadowed by corresponding command-line flag" when both are given. | by hand |
| T16 | With a dead member still listed, `member add` for its replacement was refused (`unhealthy cluster`). A copy of `e1`'s data directory started on `e3` ran as a second `e1` (`ID mismatch`), and `member list` then timed out. | `add-before-remove.txt` |
| T17 | **etcd runs the election timeout as whole heartbeats, rounded down:** heartbeat 150 with election 20000 logged `embed: election = 19950ms`; so 130 with 1200 runs at 1,170 ms. The checks judge the logged value. | by hand |
| T18 | **`etcdctl` 3.4 does not move on from a silent endpoint:** given all five members with the first unplugged, `get` failed at a 3 s limit and at 10 s. The debug's app therefore tries its listed members one at a time. | by hand |
| T19 | **`netlab link M IF down` then `up` loses M's default route** (the kernel drops a route with its interface, and `up` does not put the topology's `route` line back). A member unplugged and plugged in again on a routed lab stayed leaderless until its route was re-added. | by hand, `five/` |

**Chosen where sources or measurements disagree.** The Raft paper's example timeouts (150 to 300 ms) assume one data centre; etcd's default is 1,000 ms and draws each timer from one to two times the setting (F7). The lesson gives both and uses etcd's. Election times in T2 and T6 differ (1.3 s against 2.3 s) because the second script polls more slowly; the lesson says "one to three seconds with the defaults".

## 6. Resources

| # | Title | URL | Type | Licence | Minutes | Skills |
| --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Distributed Systems 6.2: Raft", Martin Kleppmann (University of Cambridge lecture) | https://www.youtube.com/watch?v=uXEYuDwm7e4 | video | Standard YouTube licence (official embed); oEmbed answered 200 on 2026-12-13. **Length not read:** the writer times it and sets `end:`, or assigns a clip if it runs past 20 minutes | to time | elections-and-terms, raft-and-paxos |
| 2 | "How to do distributed locking", Martin Kleppmann: from "Protecting a resource with a lock" to "Making the lock safe with fencing" | https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html | reading | CC BY 3.0 (page footer, text). Copyable; the importer needs `--select` or a `SITES` line | 5 (about 600 words) | split-brain-and-fencing |

Optional: the same series' "6.1: Consensus" (https://www.youtube.com/watch?v=rN6ma561tak, oEmbed 200, length not read). Optional, linked, no licence stated on any (© their authors): the Raft paper (sections 1, 2, 5.1, 5.2), "Paxos Made Simple" (section 2) and the DynamoDB paper (section 2), at the URLs in 5.2. The lesson says what each adds. Kleppmann's book and the SRE book were not opened.

## 7. Practice ladder

Every lab is a network lab on `lab-base-ds` (section 10) with `lab: { init: systemd, restart_trial: true }`. A member is `etcd@MACHINE`, configured in the machine's `/etc/etcd/etcd.conf.yml`, its data in the machine's `/var/lib/etcd`. `etcdctl` on a member with no flags asks that member; `--cluster` asks all; no lab sets `ETCDCTL_ENDPOINTS` (T15). Multiple-choice rows give the scenario, the right answer and distractor ideas; the writer writes and measures the choices.

### 7.1 `example-cut-the-leader` (worked example), skills `elections-and-terms`, `run-a-cluster`

**Scenery** (`prototypes/three/`): `e1`, `e2`, `e3` and `office` on one switch; three members with etcd's defaults. The prompt carries a "Before your first store lab" note (machines, `on`, that `etcdctl` on a member asks that member). Labelled steps, each with the output to expect, all **tried** (T1 to T5):

1. **Look.** `on e1 etcdctl endpoint status --cluster -w table` (one leader, one term), `member list -w table`, and the configuration file read line by line.
2. **Write and read** a key through two different members.
3. **Cut the leader off** (`sudo netlab link LEADER eth0 down`) and at once ask each member on itself. Two say leader, in different terms. Save the three tables to `~/example/during.txt`.
4. **The majority works; the minority refuses.** `put shop/price 11` on a connected member; on the cut-off one, five seconds and `context deadline exceeded`; `get --consistency=s` there still says 10.
5. **Read its journal:** `became candidate at term …`, again and again.
6. **Heal**, watch all three agree; the term has jumped.
7. **Lose the quorum** (two cables): no leader, refuses, still lists three members. One cable back: writes return in about a second.

**Checks** (end states): `healthy` (all three, cables up, `netlab intact`); `an-election-happened` (the applied term is above 2 on all three); `majority-write-kept` (`shop/price` is 11 on every member); `saved-the-moment` (`during.txt` holds two `true` lines with different terms). **Wrong fixes:** `never-cut.sh` (steps 1 and 2 only), `left-cut.sh` (cable still down), `wrote-before-cut.sh` (11 written, no election). **Shortcut refused:** writing 11 without a cut passes `majority-write-kept` alone; `an-election-happened` needs an election (`move-leader` causes one too: accepted). **Not run as a lab.** About 30 minutes; contract about 2 minutes.

### 7.2 Recall on quorum sums (calculation skill)

All estimates "Exactly." unless said. Variants as numbers → answer.

| Id | Kind | Skill | The idea, givens and working | Answer | Mistakes (value: why) | Variants |
| --- | --- | --- | --- | --- | --- | --- |
| `est-majority` | estimate | quorum-sums | A store has 6 members. How many must agree before a write counts? `n // 2 + 1` | 4 | 3: half is not more than half; 6: not all | n=9 → 5; n=4 → 3 |
| `est-failures-survived` | estimate | quorum-sums | 6 members: how many can fail with writes still accepted? `(n - 1) // 2` | 2 | 3: `n // 2`, leaves exactly half; 4: that is the majority | n=8 → 3; n=10 → 4 |
| `est-size-for-failures` | estimate | quorum-sums | The smallest store that survives 3 failures at once. `2 * f + 1` | 7 | 4: `f + 1` leaves one of four, not a majority; 6: three of six is half | f=2 → 5; f=4 → 9 |
| `est-site-spread` | estimate | quorum-sums | 9 members at three sites as 4, 3 and 2. The site of 4 burns down. How many more single machines can fail before writes stop? `n - big - (n // 2 + 1)` | 0 | 2: `(n - big - 1) // 2`, the five left are not a new store of five; 5: those are the survivors | n=9, big=3 → 1; n=11, big=3 → 2 |
| `est-write-waits-for` | estimate | quorum-sums | Five members as 2, 2, 1; the leader is at a site of two. Its site-mate answers in 2 ms, the other three in 120 ms. About how long does one write wait? Within 10%. Working done by eye (F8): `far` | 120 | 2: the nearest follower makes two, and a majority of five is three | **own working (ADR-0024, 2026-12-12):** as 3, 1, 1, leader among the three, local 3, far 90 → 3 (`local`) |
| `mcq-four-or-three` | mcq | quorum-sums | A team adds a fourth member to a store of three "for safety". Right: it still survives one failure, and now has four machines that can fail. Distractors: survives two; survives one and a half; writes get faster. | | | |
| `mcq-two-sites` | mcq | quorum-sums | Six members, three in each of two data centres, must survive the loss of either. Right: no split over two sites can; put a member at a third site. Distractors: move to 4 and 2; add a seventh at the bigger site; lower the quorum to three. | | | |

### 7.3 `fill-three-member-store` (fill-in), skill `run-a-cluster`

Three blank machines `s1`, `s2`, `s3` and an office (a parcel depot's store). Each configuration file has gaps: the member's `name`, its address in two lines, the whole `initial-cluster` line; on `s3` also `initial-cluster-state`. The prompt says which gaps stop etcd at once (a name not in the list) and which start a wrong store (a list of one: three stores of one member each), and gives the trap from T14: once a member has started, its data directory decides, and a corrected file changes nothing until `/var/lib/etcd/member` is removed.

**Checks:** `one-store` (as the build's, section 8.1), `three-voters`, `starts-at-boot`, `depot-key` (a key the prompt asks for). **Wrong fixes:** `three-stores.sh` (each lists itself), `two-and-a-stray.sh` (`s3` bootstraps alone), `started-not-enabled.sh`, `wrong-name.sh`. **Shortcut refused:** three single stores each answer `put`; `one-store` compares every machine's view. **Not run as a lab;** its checks are the build's, which were. About 20 minutes; contract about 2 minutes.

### 7.4 Recall on elections, Raft and Paxos

| Id | Kind | Skill | The idea | Answer | Mistakes / distractors |
| --- | --- | --- | --- | --- | --- |
| `mcq-naive-standby` | mcq | split-brain-and-fencing | The lesson's watcher script, quoted; the primary is stopped and two standbys run it. Right: both promote, because each decides alone. | | one promotes, the lower address wins; neither, each waits for the other; the first to notice tells the second |
| `est-election-floor` | estimate | elections-and-terms | Members 40 ms apart there and back. By etcd's rule, the least election timeout in ms. `10 * rtt` | 400 | 40: that is about the heartbeat; 60: 1.5 times is the heartbeat's top. Variants: 130 → 1300; 350 → 3500 |
| `est-longest-wait` | estimate | elections-and-terms | Election timeout 1,500 ms, heartbeat 100 ms. etcd draws each follower's timer between one and two times the timeout. The leader dies just after a heartbeat. The longest, in ms, before any follower can start an election. `2 * el` | 3000 | 1500: the shortest; 1600: timeout plus a heartbeat. Variants: el=1000 → 2000; el=4000, hb=300 → 8000 |
| `typed-raft-term` | typed (text) | elections-and-terms | "Raft numbers each leader's reign. What is that number called?" | `term` (also `Raft term`, `the term`) | `epoch`: Zab's word; `index`: an entry's place in the log |
| `mcq-one-vote` | mcq | elections-and-terms | Five members, two candidates in term 7. Why can't both win? Right: each member votes once a term and a win needs three; two threes would share a voter. | | the lower ID withdraws; the leader of term 6 chooses; votes are weighted by log length |
| `mcq-two-leaders-two-terms` | mcq | elections-and-terms | A captured pair of status lines (T2): e1 leader term 2, e3 leader term 3. Right: e3 leads; e1 is cut off, hasn't noticed, and can commit nothing. | | split brain, both accept writes; e1, the lower term is the original; neither until an operator picks |
| `mcq-up-to-date` | mcq | raft-and-paxos | A member that was cut off for an hour asks for votes with a higher term. Right: refused, its log is behind; but its term makes the leader step down and a new election follows. | | it wins, the term is higher; it is ignored entirely; it must be removed by hand |
| `mcq-committed` | mcq | raft-and-paxos | When does etcd answer `OK` to a `put`? Right: when a majority has stored the entry. | | when the leader has; when every member has; when the client's own member has |
| `mcq-paxos-phase` | mcq | raft-and-paxos | In Paxos, what does an acceptor promise in phase 1? Right: to accept nothing numbered lower, and it reports what it already accepted. | | to accept this proposer's value; to vote once this round; to forward to the leader |
| `mcq-multi-paxos` | mcq | raft-and-paxos | Why do real Paxos systems elect a leader? Right: two proposers can outbid each other for ever; one distinguished proposer makes progress and skips phase 1 afterwards. | | safety needs it; acceptors can't store two proposals; to halve the quorum |
| `mcq-safety-liveness` | mcq | raft-and-paxos | A store of five is split 2 and 3 for an hour. Which property does the side of 2 give up? Right: liveness; it decides nothing, and so never decides wrongly. | | safety; both; neither |
| `typed-zab` | typed (text) | consensus-in-products | Review-only. "Name ZooKeeper's agreement protocol." | `Zab` (also `ZAB`, `ZooKeeper atomic broadcast`) | `Paxos`: its own documentation says it is not; `Raft`: etcd's |

### 7.5 `example-two-primaries` (worked example), skill `split-brain-and-fencing`

**Scenery** (`prototypes/brain/`): the shop's stock database, Valkey on `v1` (primary), `v2`, `v3` (replicas); the shop's store, etcd on `e1` to `e3`; `office`. Two networks: `front` (clients, databases) and `back` (databases, store). `naive-failover@v2` and `@v3` run the watcher. Labelled steps, all **tried** (T10 to T13):

1. **Read the watcher** (`cat /usr/local/bin/naive-failover`) and say what it will do.
2. **Stop the primary**, wait six seconds, ask each standby its role (`on v2 valkey-cli info replication`): two primaries. Sell a lamp from each; read the two counts. Save the roles to `~/example/roles.txt`.
3. **Put it back** (commands given) and switch the watchers off.
4. **Promotion by lock.** Start `primary-lock@v1`, then `@v2` and `@v3`: a unit whose one line is `etcdctl --endpoints=… lock shop/primary /usr/local/bin/be-primary`. Read it. `on e1 etcdctl get --prefix shop/primary --keys-only`: one holder, two waiting.
5. **Stop the primary again.** Exactly one standby promotes, in about two seconds; its journal line gives a higher lock revision.
6. **What the lock can't do.** Cut the new primary's cable to the store only (`sudo netlab link V eth1 down`). Ten seconds later the other standby holds the lock and promotes: two primaries again.
7. **What can.** Cable back. As the stale holder, run the conditional write the prompt gives (`etcdctl txn`: the lock key must still exist; then `put`): `FAILURE`. As the live holder: `SUCCESS`. Save both to `~/example/txn.txt`. Valkey has no such check, which is why step 6 ended as it did.

**Checks:** `saw-two` (`roles.txt` shows two `role:master`); `one-lock-holder` (one live key under `shop/primary/`, held by a running `primary-lock@` unit); `stale-refused` (`txn.txt` holds one `FAILURE` and one `SUCCESS`); `cables-up`. **Wrong fixes:** `skipped-the-lock.sh`, `cable-left-down.sh`, `only-success.sh`. **The lab's last paragraph says:** this is a demonstration, not a failover system; a real one also repoints the replicas and makes the old primary step down. **Not run as a lab; every step's mechanic was.** About 35 minutes; contract about 2 minutes.

### 7.6 Recall on split brain, leases and products

| Id | Kind | Skill | The idea | Answer | Mistakes / distractors |
| --- | --- | --- | --- | --- | --- |
| `mcq-lease-ran-out` | mcq | split-brain-and-fencing | A job holds an etcd lock with a 10 s lease and is frozen for 25 s (a paused VM). Right: the store gave the lock to the next waiter at 10 s, and the first carries on unaware when it wakes. | | the store kills the first; the lock waits for the first to return; etcd extends a lease while its holder is paused |
| `est-two-holders` | estimate | split-brain-and-fencing | Lease 10 s; the holder is frozen for 25 s and then carries on. For how many seconds have two jobs both believed they hold the lock when it wakes? `pause - ttl` | 15 | 25: the first 10 s were still its own; 10: that is the lease. Variants: pause=40 → 30; ttl=30, pause=35 → 5 |
| `typed-fencing-token` | typed (text) | split-brain-and-fencing | "A lock service hands each new holder a number that only goes up, and the storage refuses a lower one. What is that number called?" | `fencing token` | `lease`: that is the time limit; `term`: Raft's own number |
| `mcq-who-checks` | mcq | split-brain-and-fencing | Who must check the token? Right: the resource being written to; the stale holder can't be trusted to check itself. | | the lock service; the old holder; the new holder |
| `mcq-dynamodb-documents` | mcq | consensus-in-products | What does AWS's 2022 paper say DynamoDB uses within a partition's replicas? Right: Multi-Paxos for leader election and consensus, a write acknowledged once a quorum has persisted it. | | Raft through etcd; last-writer-wins among three replicas; ZooKeeper for each table |
| `mcq-new-leader-waits` | mcq | consensus-in-products | The same paper: a new leader "won't serve any writes or consistent reads until the previous leader's lease expires". Why? Right: the old leader may still believe it leads; waiting out its lease means there are never two. | | to copy the data; to let caches empty; AWS bills by lease |

### 7.7 `write-replace-a-member` (write), skill `run-a-cluster`

The `three` scenery as the depot's store, 30 keys seeded at first boot. **Prompt:** `e3`'s disk died last night and was replaced with an empty one; `etcd@e3` fails when started. Make the store three healthy voting members again on the same three machines, without the store ever being unable to accept a write, and without losing a key. Lasts a restart.

**Checks:** `three-voters` (three started voters, one a machine, one store); `e3-is-new` (the member at `e3`'s address has a new ID, against a root-only record from first boot); `same-store` (cluster ID as recorded; the 30 keys present); `e3-has-the-data` (a stale read on `e3` returns a seeded key); `never-stopped` (a scenery writer puts a counter once a second through `e1` and `e2` and logs each refusal to a root-only file: none since boot); `starts-at-boot`.

**Shortcuts refused, each with its wrong fix:** `fresh-store.sh` (wipe all three and bootstrap again, re-putting the keys: fails `same-store` and `never-stopped`); `add-first.sh` (adds before removing: etcd refuses, T16, and the store is unchanged); `state-new.sh` (`initial-cluster-state` left `new`: `e3` refuses to start); `copied-data.sh` (`e1`'s data directory copied to `e3`: a second `e1`, T16); `not-enabled.sh`. **Mechanics tried (T14, T16); not run as a lab;** `never-stopped`'s writer is untried. About 30 minutes; contract about 3 minutes.

### 7.8 Ladder order, and practised before proven

`example-cut-the-leader`, `est-majority`*, `est-failures-survived`*, `est-size-for-failures`, `mcq-four-or-three`, `mcq-two-sites`*, `est-site-spread`*, `est-write-waits-for`, `fill-three-member-store`, `mcq-naive-standby`*, `mcq-one-vote`*, `mcq-two-leaders-two-terms`*, `typed-raft-term`, `est-election-floor`*, `est-longest-wait`, `mcq-up-to-date`, `mcq-committed`, `mcq-paxos-phase`*, `mcq-multi-paxos`, `mcq-safety-liveness`, `example-two-primaries`, `mcq-lease-ran-out`*, `est-two-holders`, `typed-fencing-token`, `mcq-who-checks`, `mcq-dynamodb-documents`*, `mcq-new-leader-waits`, `write-replace-a-member`. (* placed in the lesson.) That is 24 quick items, two worked examples, a fill-in and a write. Review-only: `typed-zab`.

**Practised before proven:** quorum-sums in five estimates and two questions before the build asks for a size and a spread; the timing rule is produced in `est-election-floor` before the build and the debug rely on it; `run-a-cluster` in the first example (reading a configuration), the fill-in (writing one) and the write (`member remove`, `member add`, `existing`), which is everything the build and the debug need; `raft-and-paxos` and `consensus-in-products` are proved in the explain.

## 8. Proofs

Both labs were built and their **whole contracts run** (`prototypes/build/`, `prototypes/debug/`, `contract.py`; output in `captured/contract-*.txt`). Check scripts are in each lab's `lab/` folder; `lab/lib.sh` holds what they share.

### 8.1 Build: `build-the-seat-store` (50 minutes), skills `run-a-cluster`, `quorum-sums`, `elections-and-terms`

**Scenery** (sealed): three sites behind the provider's router `wan`, each leg adding 60 ms (`netem`), so two sites are 120 ms apart there and back. North: `a1`, `a2`, `a3`, `office`. South: `b1`, `b2`, `b3`. Depot: `c1`. Seven machines with etcd installed, an empty configuration each, no unit enabled.

**Prompt (draft, ready to keep).** "A cinema chain sells seats from three sites. Seven machines are ready for its seat store: `a1`, `a2` and `a3` at North, `b1`, `b2` and `b3` at South, and `c1` at the Depot (`netlab show` lists them with their addresses). Two sites are 120 ms apart there and back; try `on a1 ping -c 3 10.7.2.11`. Nothing is set up. Build the store so that:

1. It is one etcd store, with as few members as the rest of this list allows.
2. With any one site cut off from the others, the remaining sites accept a write within 15 seconds and the cut-off site accepts none.
3. With any two machines down, it accepts a write within 15 seconds.
4. Its heartbeat and election timings fit these links by etcd's own tuning rule, and are the same on every member.
5. Each member serves clients on its own address at port 2379 and the other members at port 2380.
6. The key `booking/ready` holds `yes`.
7. All of it comes back by itself after a restart.

A member's file is `/etc/etcd/etcd.conf.yml` on its machine (`on a1 nano /etc/etcd/etcd.conf.yml`) and its service is `etcd@a1`. Don't change the network."

The prompt gives no count, no spread, no setting's name and no number for a timing. The answer the checks accept: five members as two, two and one (the Depot's machine among them), heartbeat 60 to 180 ms, election timeout from 1,200 ms up to what still elects inside 15 seconds.

**Checks** (descriptions state end states; each prints a reason that names no part):

| Id | What it does | The cheapest shortcut it refuses |
| --- | --- | --- |
| `one-store` | Asks every machine with a running member for its view (cluster ID, each member's name, address, voter or learner): all views equal, every member started and voting, every member answering; then writes a random key through one member and reads it on each with a stale read | five stores of one member each, which all answer `put`; a member added and never started; learners counted as members |
| `no-more-than-needed` | counts the voting members: 5 | all seven (passes everything else); three (fails 3 as well) |
| `timings-fit` | for each member, the heartbeat and election values **the running process logged at its start** (journal, by the unit's invocation ID) equal the file's, equal each other's across members, and sit inside the rule for 120 ms | editing the files and restarting nothing; defaults; one member tuned |
| `ready-key` | reads the key | |
| `starts-at-boot` | every member's unit is enabled (and the restart trial reruns everything) | `systemctl start` only |
| `scenery` | `netlab intact` | removing the delay to make timings "fit" |
| `survives-a-site` (timeout 150) | for each of the three legs: cuts it at the router, requires a write through a member outside within 15 s by the clock, requires a write on each member inside to fail, restores, waits up to 40 s for every member to be healthy. Restores in an `EXIT` trap | three members at one site; a spread over two sites only; an election timeout so long that a new leader takes more than 15 s; a store that splits and never heals |
| `survives-two-machines` (timeout 90) | unplugs **the leader** and a member at another site, requires a write through the rest within 15 s, restores, requires every member healthy within 40 s | a store of three; the easy pair (two followers) is not the pair tried |

The two checks that cut links (the network base allows it) come last, restore in traps, and leave the store as they found it apart from a higher term.

**Contract, run 2026-12-13:** **CONTRACT HOLDS in 673 s** (twelve containers, a second contract running beside it). Pristine: fails every check but `scenery`, in 2 s. Solution (five members as 2-2-1, heartbeat 100, election 1500): applied in 6 s, passes in 55 s, and again after `docker restart` in 63 s. Each wrong fix fails for its own reason: `all-seven.sh` fails `no-more-than-needed` only; `three-members.sh` (`a1`, `b1`, `c1`) that and `survives-two-machines`; `three-two.sh` (`a1` to `a3`, `b1`, `b2`) `survives-a-site` only; `separate-stores.sh` (each lists only itself) `one-store` and three more; `default-timings.sh` and `timings-not-restarted.sh` (files edited after the start) `timings-fit` only; `slow-election.sh` (150 and 20000: inside the rule, too slow to elect) both survival checks; `not-enabled.sh` `starts-at-boot` only; `no-ready-key.sh` `ready-key` only.

Three faults in my own checks were found by running it: "within 15 seconds" was a count of tries, which let a 20 s election pass (now a clock); the file's election timeout was compared with the running one before I knew etcd rounds it (T17); and a check that unplugged a member left it without its default route (T19).

**Still to add when written:** `two-learners.sh` (three voters, two learners: `one-store` should fail it) and one that removes the router's delay (`scenery`).

### 8.2 Debug: `debug-the-store-that-stalls` (50 minutes), skills `run-a-cluster`, `elections-and-terms`, `quorum-sums`

**Scenery:** the build's three sites with five machines (`a1`, `a2`, `b1`, `b2`, `c1`) and `office` at North. A store of **four** voters, `a1`, `a2`, `b1`, `b2`, bootstrapped at first boot with etcd's defaults. `booking-seed.service` (first boot only) records which store this is in a root-only folder, puts 41 keys of last month's bookings, then applies "last Thursday's change" (heartbeat 20, election 100, a restart). `booking-app@office` (scenery, fifteen lines of shell, sealed by checksum) adds one to `booking/last` every second through the first member on its list that will take it; `/etc/booking/store.conf` lists `a1` alone. `c1` has etcd installed and an empty configuration.

**Prompt (draft; purpose, symptoms, count, rules; never what or where).** "A booking company keeps its bookings in an etcd store on `a1` and `a2` at North and `b1` and `b2` at South. `c1`, at the Depot, was bought for the store and never set up. Sites are 120 ms apart there and back. The booking app runs on `office`, at North, as `booking-app@office`; it records one booking a second in the key `booking/last`, and `on office cat /etc/booking/store.conf` shows its settings. The company reports:

- Since last Thursday almost no booking gets through. `journalctl -u 'etcd@*' -n 30` shows what the members are doing.
- In October the link between North and South was down for ten minutes. Every machine was running, and neither site could take a booking.
- In September `a1` was restarted for patching. The store carried on, and the booking app recorded nothing until `a1` was back.

There are three faults. When you have finished: with any one site cut off the others accept a write within 15 seconds and the cut-off site accepts none; with any two machines down the store accepts a write within 15 seconds; the timings fit these links by etcd's own rule; the app keeps recording bookings whenever the store itself can accept them; everything comes back after a restart. Rules: keep this store and every booking in it (don't start a new one); don't change the app's program or the network."

**The faults:** (1) timings of 20 and 100 ms on a 120 ms round trip: an election storm (fact T8); (2) four voters as two and two: a cut between the sites leaves two of four on each side, and `c1` is the missing third site; (3) the app lists one member. The order matters and the prompt doesn't give it: nothing can be added to a store that can't keep a leader.

**Checks:** the build's `one-store`, `timings-fit`, `starts-at-boot`, `scenery`, `survives-a-site` and `survives-two-machines`, and:

| Id | What it does | The cheapest shortcut it refuses |
| --- | --- | --- |
| `same-store` | the cluster ID equals the one the seed recorded (root-only), and the 41 seeded keys are there | stopping everything, wiping the data directories and bootstrapping a clean store of five, then typing the bookings back |
| `app-keeps-booking` (timeout 200) | the app's program matches its checksum; `booking/last` rises within 20 s; the app's list names exactly the store's members; then with both of North's members unplugged, and then both of South's, the counter must rise again within 20 s each time | listing `a1` and `a2` only (both at the app's own site); one member at each of two sites (fails the list comparison); editing the app; a list naming a machine that isn't a member |

**Contract, run 2026-12-13:** **CONTRACT HOLDS**, in three runs of `contract.py` (core 304 s; the ten wrong fixes in two streams side by side, 563 s and 1,244 s). Pristine: fails `same-store`, `timings-fit`, both survival checks and `app-keeps-booking`. Solution (timings and a restart; `member add` for `c1`, its file with `existing`, enabled; the app's list of five): applied in 35 s, passes in 94 s, and again after `docker restart` in 85 s. Each wrong fix fails for its own reason: `timings-only.sh` (fault 1 only) both survival checks and the app's; `app-left.sh`, `app-two-local.sh` (`a1`, `a2`) and `app-two-sites.sh` (`a1`, `b1`) `app-keeps-booking` only; `c1-learner.sh` (never promoted) `one-store`, both survival checks and the app's; `c1-not-enabled.sh` `starts-at-boot` only; `remove-one.sh` (`b2` taken out to make three) both survival checks and the app's; `fresh-store.sh` `same-store` only; `timings-left.sh` and `timings-not-restarted.sh` (the storm left running; the second edits the files at the end and restarts nothing) every check but `scenery`, since nothing can be added to a store in a storm; each spends four minutes waiting for a leader, which is most of the 1,244 s.

**Found by running it:** the first app check (three cuts, no list comparison) took 142 s and passed a list of one member at each of two sites; a store bootstrapped with 20 and 100 never finished seeding (T8), so it is seeded with the defaults and then given the change; the lost route (T19); and the pristine checks say "no store" while the store is only leaderless, which the writer rewords.

### 8.3 Explain

**Prompt.** "Your team is about to run a payments ledger with one leader and two standbys in two data centres, and plans to let a standby take over when the leader stops answering. Explain to them, in your own words: what goes wrong with that plan and what it costs; what a majority quorum is and why it prevents it, with the sums for three, four and five members and for two sites against three; how a leader is chosen in Raft and what a term is for; what Paxos does differently and what it shares; why a lock taken from such a system can still have two holders, and what stops the damage; and one place each where AWS, Google Cloud and Azure say they rely on this."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `dead-or-cut` | yes | silence can't tell dead from cut off; a standby that decides alone makes two leaders; the cost is two histories |
| `majority` | yes | more than half of a fixed list; two majorities overlap; 3 survives 1, 4 survives 1, 5 survives 2; two sites can't survive the loss of either, three can; the minority refuses writes |
| `raft-outline` | yes | terms; heartbeats and a randomised election timeout; one vote a term, refused to a stale log; committed on a majority; a higher term makes an old leader step down |
| `paxos-outline` | yes | proposers and acceptors; prepare and promise, then accept; numbered proposals; a leader (Multi-Paxos) to avoid duelling proposers; the same overlapping majorities as Raft |
| `lease-and-fencing` | yes | a lock is a lease that runs out; a paused or cut-off holder doesn't know; the resource must refuse the stale holder by a number that only rises (or the old holder must be stopped first) |
| `in-the-clouds` | no | DynamoDB: Multi-Paxos and a leader lease; Spanner: Paxos per split; Cosmos DB: a majority quorum; etcd (Raft) under Kubernetes; ZooKeeper: Zab |
| `limits` | no | no bringing back writes that never reached a majority; timings must fit the links; every write pays a round trip |

## 9. Review pool

Every quick item of section 7 is in the pool under the skill its row names; eight estimates and three typed answers are produced. By skill: quorum-sums 7 items, elections-and-terms 5, split-brain-and-fencing 5, raft-and-paxos 5, consensus-in-products 3 (`typed-zab` review-only), run-a-cluster has `mcq-four-or-three` (which carries both skills), the fill-in, the write and the review lab.

`review_labs: [write-replace-a-member]`. The debug is too long for a refresher (section 11).

## 10. Platform work needed first

**What this topic asks of `lab-base-ds`** (prototype: `prototypes/base/`, `FROM lab-base-net` plus one `RUN` and four files):

| # | What | Version, licence | Size, memory, boot (measured) |
| --- | --- | --- | --- |
| D1 | `etcd-server` and `etcd-client` from Ubuntu 24.04's archive (universe), the package's own service disabled, `/var/lib/etcd/default` removed, an empty `/etc/etcd` on the lab machine | 3.4.30-1ubuntu0.24.04.3, Apache-2.0 (fact E7) | 24.7 and 17.3 MB installed; the prototype base, with Valkey, is 731 MB as Docker reports it against the network base's 659; 28 to 29 MB resident a member; a lab of three 46 MiB, of five 60 MiB, of seven about 75 (estimated); boot 2.2 to 3.3 s, healthy under a second later |
| D2 | **`etcd@.service`** (`prototypes/base/etcd@.service`): `etcd --config-file /etc/etcd/etcd.conf.yml` as user `etcd` through `lab-enter`, **`Type=simple`** (the package's `notify` would hold a boot for a member that can't find a quorum), `Restart=on-failure`. And `netlab` learning `etcd` as a service word, with `/etc/etcd` as its folder | ours | |
| D3 | **`lab-enter` and `netlab`'s `STATE_OF` gain `/var/lib/etcd`** (and `/var/lib/valkey`), so each machine has its own data directory and `on e1 ls /var/lib/etcd` shows it. The prototype patched a copy of `lab-enter` | one line each | |
| D4 | `valkey-server` and `valkey-tools` (already asked for by others) and a **`valkey@.service`** per machine (`prototypes/base/valkey@.service`), configuration in the machine's `/etc/valkey/valkey.conf` owned by `valkey` | 7.2.14+dfsg1-0ubuntu0.1, BSD-3-clause by the project's statement (not re-read) | 13 MB resident a server |
| D5 | **`dslib.sh`** check helpers (`prototypes/base/dslab/dslib.sh`): `etcd_state M` (`leader TERM`, `follower TERM`, `noleader TERM`, `down`), `etcd_leaders M…`, `etcd_all M…`; and from `prototypes/build/lab/lib.sh`, worth moving into the base: `view`, `members`, `healthy`, `wait_healthy`, `timings` (what the running member logged at its start, by the unit's invocation ID) | ours | |
| D5b | **`netlab link M IF up` should put back M's routes from the topology** (T19). Until it does, this topic's checks re-add them in their `restore`, and prompts on routed labs tell the learner to cut at the router (`netlab link wan eth2 down`), which loses nothing | a few lines in `netlab` | |
| D6 | Kernel: `sch_netem` (the `netem` word) and the network base's first row. No clock, no firewall | | |
| D7 | **Not asked for:** `ETCDCTL_ENDPOINTS` in the environment (T15); ZooKeeper (`zookeeperd` 3.9.1 is in the archive but needs a JVM; Zab is taught on paper); Patroni; keepalived | | |

**3.4 or a pinned newer etcd?** The archive's 3.4.30 is no longer supported upstream (fact E7), though Ubuntu patches it. Everything here ran on it. A pinned 3.5 or later (GitHub's releases, by version and sha256, Apache-2.0) would differ where the labs can see it: pre-vote on by default, so no leap in the term when a cut-off member returns (T4), and JSON log lines for the `timings` helper. **Recommendation: 3.4.30 from the archive**, the lesson saying which behaviours are 3.4's. If the base's builder prefers a pin, run `prototypes/` again first.

**Other platform work:**

| # | What | Smallest version |
| --- | --- | --- |
| P1 | Two figures in `web/src/figures`: `quorum-explorer` (to try; sums in `quorum.ts` with tests) and `raft-terms` (a drawing) | the drawing first; the lesson stands without the explorer |
| P2 | Nothing in the validator or the app's item types. `est-write-waits-for` uses a variant's own working (ADR-0024, amended 2026-12-12) | |

No sheet checker is needed: the topic's sums are single answers and estimates carry them. `sheet-check` and `fal-check` are not used.

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes. No person was timed.** The build's solution applies in 6 s and the debug's in 35 s as scripts, so the lab minutes are reading, deciding and typing, estimated at content/README.md's rates; the writer times a first pass by hand.

  Lesson 45 (about 4,200 words, eleven placed questions); the video, to time (15 assumed); 24 quick items 36; `example-cut-the-leader` 30; `fill-three-member-store` 20; `example-two-primaries` 35; `write-replace-a-member` 30; the build 50; the debug 50; explain 20. **About 331.**

  That is over the 300 line; section 12, question 7.
- **CI container time (measured where run).** Build: **673 s** for twelve containers (pristine, solution with the restart trial, nine wrong fixes); one pass of its checks takes 55 to 65 s on a healthy store, because two checks cut links and wait for elections. Debug: **2,111 s** in all for thirteen containers (two of the ten wrong fixes wait four minutes each for a leader that never comes; a pass of its checks is 85 to 95 s). Both are over the brief's five minutes; section 12, question 6 says what to trim. The other four labs were not run: about 2 to 3 minutes each by the size of their checks.

## 12. Open questions, each with a recommendation

1. **Who owns `quorum`?** Topics 56 and 57 are both given "quorums". **Recommendation:** 57 owns the glossary word and majority quorums for agreement; 56 owns `read quorum`, `write quorum` and the N, W, R sums, and says in one sentence that W = R = majority is this topic's case. Neither teaches the other's sums.
2. **Whose incident is GitHub, 21 October 2018?** It is this topic's story and equally topic 56's (unreplicated writes on the old primary). **Recommendation:** it stays here, told as "consensus chose cleanly and could not bring back the writes", and 56 points back to it. (Cloudflare's 2 November 2020 incident is the other candidate, and topic 54 already tells it.)
3. **The lock's limit is shown, not fixed, and no lab proves the fencing skill by doing.** `etcdctl lock` leaves a cut-off holder running (T12); making the old leader stop itself is a program, which this learner can't yet write. A debug fault of that kind (a standby ticket printer started by a ping watcher, to be put under the lock) was designed and dropped untried: it needs scenery that fences its own writes. **Recommendation:** the skill is proved in the explain, five quick items and the second example's checks; `csa.ds.failure` (62) or Module 22 could take the fault.
4. **etcd 3.4 or a pin:** section 10. **Recommendation:** 3.4.30 from the archive.
5. **Timings are proved by rule, and by behaviour only when far too tight.** With a steady delay etcd's defaults are stable to a 400 ms round trip (T6), so defaults on a 120 ms link fail the rule and not the store; 20 and 100 fail visibly (T8) and the debug uses that. **Recommendation:** keep the rule check and quote the rule's source. Jitter and loss that make the defaults flap were not looked for: a check that depends on random loss is flaky.
6. **Contracts over five minutes.** One pass of the build's checks is about a minute, because two checks cut links and wait for elections, and every wrong fix pays it. **Recommendation:** keep every wrong fix that fails for its own reason; drop the ready key and its wrong fix (it proves nothing `one-store` doesn't); fold `survives-two-machines` into `survives-a-site` as a fourth cut. That is about nine minutes for the build, not five. The critic should rule on the limit for store labs with partitions.
7. **About 331 minutes.** **Recommendation:** move `mcq-multi-paxos`, `mcq-safety-liveness` and `mcq-up-to-date` to review-only: about 326. If it must go under 300, the fill-in is the lab to lose (the write and the build both write configurations).
8. **Checkpoint 5** asks nothing of this topic directly. For "find the single point of failure" to be fair the learner should have met one that hides behind redundancy, and this topic supplies two: a store of four across two sites, and a client that lists one member of five. **Recommendation for its designer:** "five replicas across two regions, 3 and 2", "an even number of members" and "a lock used for correctness with no fencing" are fair planted flaws after this topic.
9. **Other overlaps found.** 53's failover, standby and single point of failure are used; 58's logical clocks and 62's two-phase commit get a sentence each. 55 owns linearizability: the lab's refused read and stale read are its ideas on a real store, and its designer may want the same two commands.

## Not verified

- **No lab ran under `tools/labcheck.py`.** The build's and the debug's contracts ran under `prototypes/contract.py`, which does what `labcheck test` does, without its retry.
- **Labs not run as labs:** both worked examples, the fill-in and the write. Their commands were run and captured; their checks and wrong fixes exist only in this brief, and the write's `never-stopped` writer and `e3-is-new` check are untried.
- **Not measured:** anything on a GitHub runner; any learner's minutes; the memory of seven members (estimated from five); jitter or loss on the links; etcd 3.5 or later. T7 was seen once, by hand, and not saved.
- **Estimates** were checked by my own script, not the validator or `make_variant.py`. No multiple-choice item was written in full.
- **Sources not read:** the Zab paper (Junqueira, Reed, Serafini 2011), so the name rests on ZooKeeper's admin guide saying "the ZAB protocol"; the Chubby paper; Kleppmann's book; the SRE book; the licence of etcd's documentation site; Valkey's licence; the videos' lengths (two IDs answered oEmbed as "Distributed Systems 6.2: Raft": confirm which is the lecture).
- **From general knowledge, to look up before writing:** that etcd 3.5 turned pre-vote on by default; that each cloud's managed Kubernetes runs etcd for the customer; what Patroni and Sentinel do.
- **The Raft and Paxos quotations** come from `pdftotext`, which loses symbols (the "≪", the dash in "150–300ms"); check them against the PDFs.
