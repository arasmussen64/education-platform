# Critique of the Module 5 briefs

By the critic, 2026-12-13. Every problem found in the fifteen topic briefs, the base design and the checkpoint design, what was done about it in [MODULE-5-BRIEF.md](MODULE-5-BRIEF.md), what was re-checked, and what was not.

## 0. What this review did and did not cover

Read this before trusting the rest.

- **Read in full:** `lab-base-ds.md` (the base design), `csa.m5.checkpoint.md`, the plan's `README.md` and `DESIGNERS-BRIEF.md`; Module 4's `MODULE-4-BRIEF.md` and `CRITIQUE.md`; ADR-0002 and ADR-0018 with all four amendments; the spec's Module 5 section, module map and "Words used here"; the owner queue's opening, _Open_ list and _Decided for you_ entries back to 2026-11-16; `tools/labcheck.py`'s `test_lab`.
- **Read in part, every brief:** sections 3 (skills), 10 (platform work), 11 (cost and time), 12 (open questions) and "Not verified" in full for all fifteen; section 2's term lists and prerequisites for all fifteen (searched, then read where they claimed or disputed a word); sections 1 and 2 in full for estimation and availability; estimation's section 8 (proofs) in full as the sample of a proof section. **Not read:** any brief's section 4 (lesson plan) beyond estimation's, section 5 (facts) beyond what the fact checks needed, section 6 (resources), section 7 (the practice ladders, item by item) and section 9 (review pools) beyond estimation's. So "as designed" in the plan's section 5 means "not reviewed item by item" for every ladder, every multiple-choice length and every resource's licence; each topic's cold review does that.
- **ADRs 0004, 0012, 0014, 0024 to 0028 and 0031** were not re-read in this session; the plan leans on them as Module 4's plan summarised them and as `content/README.md` states them (its sections on estimates, labs, checkpoints and review pools, read by search).
- **Prototypes:** read where a ruling depended on them: the messaging debug lab (checks, solution, two wrong fixes), Checkpoint 5's Part 2 lab (Dockerfile, checks, reference, solution), the base designer's `contract.py`, the checkpoint designer's `contract.py`. Every other prototype is reported, not seen.
- **Facts re-checked: 40**, at least two a topic, by three helper agents working to the critic's instructions (download the page, turn it to text, find the number; a summarising fetch never counts), and three of them re-read by the critic in the saved pages (section 3). Every SLA, limit and price a checkpoint part uses is real only in the explain (Parts 1 to 3 use made-up prices and availabilities by design); those were all checked.
- **Experiments re-run: two,** in Docker (section 5).

## 1. Problems that changed the design

| # | Problem | Where | What was done |
| --- | --- | --- | --- |
| 1 | **CI time: about 415 minutes of contracts as designed** (about 9 hours in CI), against 11.8 hours for all 296 labs today; one lab alone 35 minutes | all labs | A 180-minute budget with caps (5, 8 for four cluster labs, 3, 1, never 10), met by the `labcheck` change, six wrong fixes a proof, checker cases in `tools/tests/`, 5 s loads, checks that give up in 20 s (plan 9). The `labcheck` change is ADR-0018's fifth amendment, Proposed; without it the budget is 240 |
| 2 | **A wrong fix's refusal is not tied to its check.** Today's contract passes a wrong fix that slips past the check aimed at it if any other check fails | `tools/labcheck.py` (read) | The amendment's item 1: `# fails:` names the check, only it runs, it must fail by its answer, not by time-out |
| 3 | **Running one check alone could pass a wrong fix for the wrong reason** (a check that relied on an earlier check's wait, failing because the service isn't up yet) | the base designer's proposal, not considered there | The amendment's item 3: each named check also runs alone, first, on the solved lab, and must pass. Tried: all five of the messaging debug's checks passed alone (section 5) |
| 4 | **A check whose verdict depends on chance:** two messaging wrong fixes leave a fault on one worker of three, and are refused only if that worker takes a copy | messaging debug | Refused in all twenty of the critic's repeats; still, the amendment's item 4 and plan 3.3 ask checks not to rest on chance, and `resent-order-not-charged` sends until each worker has had a copy |
| 5 | **Checkpoint Part 2's checks leak which part of a finding is wrong.** `flaw-a` printed "a cure does not answer the flaw it is written for" for a review whose word and number were right, so the fifteen cures can be tried one by one; `nothing-extra` repeated it | checkpoint | `design-check --quiet` for the per-flaw checks and `nothing-extra` (plan 6, 4.3). Found by the critic's experiment |
| 6 | **A sound cure in the checkpoint contradicts a topic:** `make-it-soft` was accepted for a session store, but degradation teaches that access fails closed | checkpoint, degradation | Refused; `second-zone` only (plan 6). Its designer had flagged it as unchecked judgement |
| 7 | **The spec's topic list:** a sixteenth topic, `csa.ds.transactions`, proposed | failure | Not added: Module 14's `csa.int.workflows` already teaches sagas; the idea stays in failure with a paper element in its review lab (plan 5, 10.1) |
| 8 | **Module 4 is not a prerequisite of Module 5** (the map: 3 → 4, 3 → 5; the outlines gate both on `csa.m3.checkpoint`), but the designers' brief told every designer the learner "has passed Modules 1 to 4", and several briefs lean on Module 4's words (SLA, MTTR, NTP, time sync, hash) | all, especially availability and time | Plan 2 and 3.4: a Module 5 lesson says any Module 4 word in a sentence; nothing assumes it |
| 9 | **Host names:** the designers' brief said `.internal`; the network base, Modules 3 and 4 and half the briefs say `.test` | designers' brief, caching, consistency, degradation | `.test` everywhere (plan 3.2) |
| 10 | **The network base's changes rerun Modules 3 and 4,** and the base designer ran one Module 3 lab and one identity lab on them | base | Two pull requests, each proven by a full Labs run read before merging, plus three routing labs run locally first, and twenty boots of the time debug for the clock kit (plan 4.1) |
| 11 | **Words claimed twice or already owned:** quorum, SLO, SLA, MTTR, fail open, warm-up (three claimants), in flight, bounded queue, backlog, round trip, response time, load test, distributed system, `synchronous_commit`, partition; and terms already in written topics' glossaries that briefs proposed to define (none did by mistake once searched; caching asked for TTL's clause) | 13 briefs | One owner each (plan 3.4); three one-line changes to written glossaries (plan 3.5) |

## 2. Cross-brief, prerequisite and checker problems

| # | Problem | What was done |
| --- | --- | --- |
| 12 | Failure's write lab is a review in `design-check`'s format, which fallacies teaches; failure didn't list fallacies | Failure gains `csa.ds.fallacies` as a prerequisite (partitioning already asked for it) |
| 13 | Failure's `distributed-transactions` skill had no proof if kept | An element of its write lab's review, an explain line, four items, two review questions; a skill proven by explain and review has precedent (Module 4's audit, replication's `conflicts`) |
| 14 | Consensus's `split-brain-and-fencing` is not proven by doing (a fencing program is code) | Accepted; Checkpoint 5's sound element E12 retrieves it |
| 15 | Concurrency's `amdahl` is not in its build | Accepted as designed (review lab and items) |
| 16 | Seven checkers for paper proofs | Four (`sheet-check`, `design-check`, `av-check`, `clock-check`), as the base designer settled; `conc-check` folded into the sheet (argued, not run: its writer proves it) |
| 17 | `sheet-check` matches an assumption to the reference by dimension alone, so a peak factor and a hit ratio collide | Match by name when two slots share a dimension (plan 4.3); until built, Checkpoint 5's version B gives the hit ratio as a fact |
| 18 | Checkpoint gaps: `cure` lines met first in the checkpoint; a quorum's downtime never composed; a hot share asked as a percentage, the checkpoint asks a multiple; two months (730 hours, 30 days) | Cure lines in failure's and partitioning's write labs; `est-two-zone-quorum-minutes` in consensus; `est-hot-multiple` and one lesson sentence in partitioning; section 3.6's convention (plan 6) |
| 19 | Checkpoint Part 2 maps `flaw-d` (a session store) to `csa.ds.caching/choose-a-pattern` | Dropped: a session store is not a cache |
| 20 | Checkpoint wrong answers are `.rev` and `.est` files; the real `labcheck` runs only `wrong/*.sh` | Each becomes a `.sh` that writes the file, with its `# fails:` line |
| 21 | Consensus's debug had two wrong fixes that wait four minutes for a leader | Checks give up after 20 s (plan 3.3, 5); cap 8 |
| 22 | Consensus has two worked examples; the validator's rule for a second one was not checked | The writer confirms it; fallback named (plan 5) |
| 23 | Latency and availability both offered to carry "before your first Module 5 lab" | The first `lab-base-ds` lab in the walk: latency's worked example (plan 5) |
| 24 | The scenery's access-log format differed between concurrency and capacity | Caller first, as the base designer settled |
| 25 | The capacity brief's autoscaler table (as the checker read the pages): Azure has no default cooldown (PT5M is the page's example) | Plan 5 (capacity) and 6 (the explain's rubric): "set per rule" |
| 26 | Minutes: five topics over 300 (concurrency 314, consensus 331, time 310, failure 325 with 2PC as a topic part, capacity 306) | Trims named per topic; 305, 320, 300, 305, 303. The outlines' 240 and 480 replaced |
| 27 | No Module 5 lab ran under the real `labcheck` or on a runner; no lab was timed by a person | A CI spike with four at once (P5); three contract runs a lab before `ready`; cold reviews time the labs |
| 28 | Several briefs read sources through a summarising fetch (availability's AWS SLA pages, fallacies' incidents, latency's Discord story, concurrency's Kinesis summary) | Listed in the plan's section 11 for the writer to read as text first |
| 29 | flagd (121 MB) in the base or a topic layer | In the base |
| 30 | The plan's README says Checkpoint 5's Part 3 words join failure's, partitioning's and availability's; the checkpoint designer wrote seven words, two of them distractors from latency and time | Accepted: distractors make "accuse everything" fail and train the eye |

## 3. Facts re-checked on 2026-12-13

Each page was downloaded (curl), turned into text, and the figure found in it. Files and quoted lines: `facts/group-A.md`, `group-B.md`, `group-C.md` and the pages under `facts/A`, `B`, `C`. The critic re-read three in the saved pages himself: DynamoDB's "maximum capacity of 3,000 read units per second and 1,000 write units per second" a partition; Cosmos DB's "20 GB storage and 10,000 RU/s per logical partition"; EC2's "more than six minutes of a clockhour".

| Topic | Claim | Result |
| --- | --- | --- |
| estimation | S3 Standard $0.023/0.022/0.021 per GB-month, PUT $0.005 and GET $0.0004 per 1,000 (price feed of 2026-12-10) | confirmed |
| estimation | AWS calculator: 730 hours a month | confirmed |
| latency | Azure's inter-region medians (8, 17, 83/85, 224, 261 ms) | confirmed |
| latency | AWS: zones up to about 100 km apart, single-digit milliseconds | confirmed |
| concurrency | Azure PostgreSQL flexible server `max_connections` (50, 859, 1,718, 3,437, 5,000; 15 reserved) | confirmed (859 is the figure of two sizes) |
| concurrency | Cloud Run concurrency: 80 by default, 80 × vCPUs by gcloud, at most 1,000 | confirmed |
| availability | Azure VMs: 99.99% across zones, 99.95% availability set, 99.9/99.5/95% single VM by disk | confirmed, with a missing clause: not for availability sets on shared disks |
| availability | EC2 99.99% and 99.5%, the six-minute rule, updated 25 May 2022 | confirmed |
| availability | Compute Engine's multi-zone and single-instance tiers | confirmed |
| availability | SRE book: 99.99% is 52.56 minutes a year | confirmed |
| fallacies | Google VPC MTU 1,460 (1,300 to 8,896) | confirmed |
| fallacies | GitHub's 2018 DDoS: 1.35 Tbps, 126.9 Mpps, amplification up to 51,000, Akamai | confirmed |
| consistency | Cosmos DB bounded staleness minimums | confirmed |
| consistency | DynamoDB multi-region strong consistency: exactly three Regions | confirmed |
| replication | Cloud SQL HA: synchronous zonal disks, about sixty seconds | confirmed (the page says it "might differ") |
| replication | PostgreSQL 16 `wal_sender_timeout` 60 s | confirmed |
| consensus | etcd 100 ms heartbeat, 1,000 ms election timeout, 10 × RTT, 50,000 ms ceiling | confirmed |
| consensus | etcd 3.4.30 `raft.go`: randomised election timeout line | confirmed |
| time | Spanner: 30 s poll, 200 µs/s, ε 1 to 7 ms, 4 ms average | confirmed |
| time | CockroachDB: 500 ms max offset, nodes stop at 80%, 250 ms advised | confirmed (the 250 ms advice is for multi-region clusters only) |
| partitioning | DynamoDB 3,000 RCU and 1,000 WCU a partition; 20 KB item = 5 read units | confirmed (re-read by the critic) |
| partitioning | Cosmos DB 20 GB and 10,000 RU/s a logical partition, 50 GB physical | confirmed (re-read by the critic) |
| partitioning | Cosmos DB cross-partition query 2 to 3 RU a physical partition | confirmed (the page writes "RU/s" once) |
| caching | ElastiCache SLA 99.99/99.9/99.5% | confirmed |
| caching | Redis retirement dates 2028-09-30 and 2027-03-31 | confirmed |
| caching | nginx `proxy_cache_lock_timeout` 5 s | confirmed |
| messaging | Service Bus duplicate detection: 10 min default, 20 s to 7 days | confirmed |
| messaging | SQS retention 4 days (1 min to 14 days), 1 MiB message; visibility timeout 30 s (0 to 12 h) | confirmed |
| failure | AWS SDK retries (3 attempts, 50 and 1,000 ms, 20 s cap, 500/14/5 tokens, the 2026 opt-in banner) | confirmed |
| failure | nginx `max_fails` 1, `fail_timeout` 10 s; one-server groups ignore both | confirmed |
| degradation | nginx `inactive` 10 minutes; the 60 s, 60 s and 75 s figures | confirmed |
| degradation | Google incident times | confirmed |
| capacity | AWS static stability: 50% and 66% | confirmed (the URL now redirects to builder.aws.com) |
| capacity, checkpoint | Autoscalers: AWS cooldown 300 s (simple scaling; warm-up not on by default); Azure cooldown set per rule, no default; Google initialization 60 s, scale-in stabilization 10 min | confirmed as stated here; see problem 25 |
| checkpoint | DynamoDB and Cosmos DB partition limits in the explain's rubric | confirmed (above) |

**None wrong; none unreachable.** Three corrections are of omission (Azure's shared-disk clause, Cloud SQL's "might differ", CockroachDB's multi-region qualifier) and one of reading (Azure's cooldown default). The Checkpoint's own numbers were re-worked by the critic: Part 1's reference (125 requests a second, 4.46 servers needed, 3 a zone, 9 in all, 10,200 GB, 25 Mbit/s, $234.60 + $211.00 + $525.60 = $971.20), Part 2's sums (13.0 x, 27 x, 43.2 and 86.4 minutes) and Part 3's availabilities (99.3111% as is, 99.9073% and 487.4 minutes a year with both purchases, 99.8565% for the over-budget pair; the database pair 99.99974%).

## 4. Incidents for the stories

Not re-read by the critic. Each brief's source and whether its designer read it are in the plan's section 5; three were read only through summaries (Discord, Kinesis 2020, AWS's SLA pages) and fallacies' quotations all came through a summarising fetch. A writer who can't read a story's source as text chooses another incident.

## 5. Experiments the critic ran (Docker Desktop 29.10.1, 2026-12-13)

Images and containers were named `m5crit-…`; files are in `critic/experiments/`.

1. **The proposed `labcheck` change on a real Module 5 lab.** The base designer's changed network base and `lab-base-ds` were built from the design's files (as `m5crit-net`, `m5crit-ds`, cached layers), then the messaging debug as `m5crit-msg`. Three runs (`exp1-full.txt`, `exp1-named.txt`, `exp1b-repeat.txt`; the runner `named.py` is the critic's):
   - **Today's contract** (the base designer's `contract.py`): holds in 377 s; the eight wrong fixes 265 s (27 to 34 s each). The pristine run failed three checks, not the four the designer saw: `crash-picked-up` passed once on the broken lab, because which worker takes the order is chance. A pristine run only has to fail one check, so this is noise, not a break.
   - **Named mode:** each of the eight wrong fixes, with only its named check, failed it by its own answer: **58 s for all eight** (2 to 15 s each). The base designer's estimate was 54 s.
   - **Each check alone, first, on the solved lab:** all five passed (3 to 13 s each), so the named mode refuses for the right reasons here.
   - **Repeats:** the two wrong fixes that leave the fault on one worker of three (`shared-file-only`, `key-message`), ten times each in named mode: refused twenty times out of twenty (4 to 7 s each).
2. **Checkpoint 5's Part 2 lab, with three attacks of the critic's.** Built from the design's files as `m5crit-cp3` on the existing `lab-base-tm` image, run with the checkpoint designer's `contract.py` (containers renamed `m5crit-`; `exp2-cp3.txt`). The designer's contract holds as reported: pristine fails, the reference passes before and after `docker restart`, all 22 wrong answers fail for their reason (68 s). The critic's three:
   - **A cure guessed wrong** (the reference with E5's cure `backoff`): refused, but `flaw-a` and `nothing-extra` say "a cure does not answer the flaw it is written for", which tells the learner the word and number are right (problem 5).
   - **A number wrong on the hidden single point** (E7 at 43.2): refused by `flaw-b` and `nothing-extra` with "a sum is not the number the design's figures give", again naming the part.
   - **Every reason replaced by one filler sentence:** **passes every check.** Reasons are not graded; recorded as a known limit (plan 6). The contract counted it as broken only because the critic put it among the wrong answers to see.

Created and removed: images `m5crit-net`, `m5crit-ds`, `m5crit-msg`, `m5crit-cp3`; containers `m5crit-c-full-*`, `m5crit-n-sol`, `m5crit-n-wrong`, `m5crit-cp3-*`. Afterwards no container, image or network whose name begins `m5crit-` exists. Nothing was pruned and no image the critic did not create was changed or removed (`lab-base-tm` was used as a parent only). Leftovers of the designers' work: none found (no `m5proto-`, `m5base-` or `m5cp-` image or container on 2026-12-13).

## 6. Open questions decided

Each is in the plan with its reason. The ones the designers left to the critic: the CI budget and caps (180; 5, 8, 3, 1, 10); the `labcheck` change (yes, an amendment, Proposed); the network base's changes (yes, in two proven steps); the clock kit's home (the network base, after the plumbing); scenery in the base (yes, by the rule); a check that stops scenery (yes, in the amendment); flagd in the base (yes); `ssl = off` and trust for `postgres` (yes); LLVM (keep); etcd 3.4 or a pin (3.4); NATS or RabbitMQ (NATS); one checker or several (four); `.internal` or `.test` (`.test`); the transactions topic (no); the checkpoint's swap (yes); cures in the checkpoint (yes, quiet, and practised first); the count of flaws given (yes, four); one story for three parts (yes); a live checkpoint part (no); a fifth planted flaw (no); every disputed word (plan 3.4); the two months (plan 3.6); the first-lab note (latency); "is a `calc` line, `write-pctl` or a fill-in of SQL programming?" (no, each allowed: plan 3.1); a leaderless lab (no); a real ring (no; slots on the real system, the ring on paper); a factor tolerance (no).

## 7. Still unverified

- **Everything on a GitHub runner,** above all load-based thresholds with four labs at once, libfaketime under chronyd, `eatmydata`, `@ih` matching and elections timed against a round trip.
- **The `labcheck` change as code:** only its behaviour was imitated outside the repository, on one lab.
- **Modules 3 and 4 on the changed network base** beyond the base designer's two labs; Checkpoint 4 Part 2 on the new `chrony@`; the time debug's twenty boots.
- **Ten of fifteen topics' labs on `lab-base-ds`** (the base designer rebased five); most topics' worked examples, fill-ins and writes as labs; every lab's minutes as a person does it.
- **Every practice ladder, review pool, multiple-choice length and resource licence** (section 0); every estimate through the validator and `make_variant.py`.
- **The four checkers in their final form:** `sheet-check` with the name-matching fix, `design-check --quiet`, the `conc-check` fold, the full sheet fuzz.
- **The incidents,** not re-read by the critic.
- **ADRs 0004, 0012, 0014 and 0024 to 0031,** not re-read in this session.
