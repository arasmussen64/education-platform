# Plan: Cloud Solutions Architect, Module 5

The writing plan for Module 5, "Distributed systems for architects" (fifteen topics and Checkpoint 5), being made the way Modules [3](../cloud-module-3/README.md) and [4](../cloud-module-4/README.md) were: a designer briefs each topic without sight of the others' work, then the shared lab base and the checkpoint are designed from those briefs, and a critic checks them against each other and the house rules and writes one plan.

**Built, 2026-12-15:** every topic and Checkpoint 5 are written, cold-reviewed and `ready` (the devlog's entries of 2026-12-14 and 15 say what each wave found). This folder is now the record of how they were planned.

**Start with [MODULE-5-BRIEF.md](MODULE-5-BRIEF.md).** It decides; the designers' briefs hold the detail. Where they disagree, the plan wins, and it says so. Then read [CRITIQUE.md](CRITIQUE.md), whose first section says what the critic read and didn't.

| File | What it is | State |
| --- | --- | --- |
| [DESIGNERS-BRIEF.md](DESIGNERS-BRIEF.md) | What every designer was told: who the learner is, how Module 5 topics are proven, what a brief must contain, the rules for prototypes, and a first cut of which topic owns what | Written 2026-12-12 |
| [csa.ds.estimation.md](csa.ds.estimation.md) | Topic 50. An estimate sheet the learner fills in, and a checker that proves its sums follow from each other | Back |
| [csa.ds.latency.md](csa.ds.latency.md) | Topic 51. Real distances made with delay on the network base; percentiles, round trips, fan-out, a budget | Back |
| [csa.ds.concurrency.md](csa.ds.concurrency.md) | Topic 52. Workers and pools set on real servers; the queueing curve measured against its formula | Back |
| [csa.ds.availability.md](csa.ds.availability.md) | Topic 53. The sums as estimates, a failover measured on a real pair, an availability budget | Back |
| [csa.ds.fallacies.md](csa.ds.fallacies.md) | Topic 54. Each fallacy made to bite on a real network, an outage for each, a design to review | Back |
| [csa.ds.consistency.md](csa.ds.consistency.md) | Topic 55. A PostgreSQL primary and a far standby; each model's anomaly seen, PACELC's price measured | Back |
| [csa.ds.replication.md](csa.ds.replication.md) | Topic 56. Standbys built from blank; acknowledged writes lost on an asynchronous failover, counted | Back |
| [csa.ds.consensus.md](csa.ds.consensus.md) | Topic 57. A real etcd cluster across three sites: elections, a minority refusing writes, split brain and fencing | Back |
| [csa.ds.time.md](csa.ds.time.md) | Topic 58. Machines with their own clocks (an offset under real chrony); last-writer-wins losing a write; clocks stamped by hand | Back |
| [csa.ds.partitioning.md](csa.ds.partitioning.md) | Topic 59. A four-node Valkey Cluster: a hot key, hash tags, slot moves; PostgreSQL's own partitions | Back |
| [csa.ds.caching.md](csa.ds.caching.md) | Topic 60. Cache-aside on Valkey before PostgreSQL, and nginx's cache; a stampede seen and stopped | Back |
| [csa.ds.messaging.md](csa.ds.messaging.md) | Topic 61. NATS JetStream: redelivery, a deduplication window, idempotency keys, a poison message, a backlog | Back |
| [csa.ds.failure.md](csa.ds.failure.md) | Topic 62. A retry storm on a chain of services, measured under seven configurations; health checks; two-phase commit | Back |
| [csa.ds.degradation.md](csa.ds.degradation.md) | Topic 63. Parts taken away while the shop keeps selling; flagd kill switches; a fallback never tested | Back |
| [csa.ds.capacity.md](csa.ds.capacity.md) | Topic 64. One server's capacity measured, a plan sheet with headroom, the fleet run and a zone lost; Little's law against a real count | Back |
| [lab-base-ds.md](lab-base-ds.md) | The shared base designed from the fifteen briefs, built and tried: `lab-base-ds` for labs that run software, `lab-base-paper` for the paper proofs, changes to the network base, and a CI budget | Back 2026-12-13 |
| [csa.m5.checkpoint.md](csa.m5.checkpoint.md) | Checkpoint 5, "the napkin design": an estimate sheet, a design review and an availability budget for one story, each run as a whole contract | Back 2026-12-13 |
| [MODULE-5-BRIEF.md](MODULE-5-BRIEF.md) | **The plan.** The critic's rulings on everything below, the topic order and minutes, the rules every item follows, the bases in their final form, each topic's changes, Checkpoint 5, the CI budget, the writing waves and what to look up again | 2026-12-13 |
| [CRITIQUE.md](CRITIQUE.md) | What the critic read and didn't, every problem found and what was done, 40 facts re-checked as page text, two experiments rerun | 2026-12-13 |
| [CI-SPIKE.md](CI-SPIKE.md) | Step P5: five of the heaviest labs run four times on GitHub's runners, four at once. Their times, boots, memory and disk, each measured value's distance from its threshold, and which thresholds and caps change | 2026-12-13 |

## What was decided before the briefs

Three things, by the coordinator, under the owner's rule (the best learning experience, then memory retention, then free). They are in the designers' brief, section 3:

- **Nothing in Module 5 asks the learner to program.** Python arrives in Module 6 of this track.
- **Estimates carry the arithmetic, and labs on real software carry the behaviour:** real servers, really failing, in containers on the learner's machine, built on the network base.
- **A written artefact can be a proof** where the skill is judgement on paper: the learner writes a small structured file and a checker proves its numbers, as Module 4's threat-model checker does.

## What the fifteen briefs found, for the critic (each item is ruled on in the plan)

**What held.** Every topic's build and debug, but two, ran as a whole contract by hand in Docker: the untouched lab fails, the solution passes and passes again after a restart, and every known-wrong fix fails for its own reason. Real software showed each idea failing as the textbooks say, and sometimes not as they say: a cache lock alone still let 60 requests through at every expiry; a retry storm from one 10-second stutter never recovered without a budget, a limit or a breaker; asynchronous failovers lost 14 to 18 acknowledged orders against a prediction of 15; PostgreSQL's last-writer-wins left two servers disagreeing for good rather than losing a write.

**What must be ruled on:**

- **CI time is the module's biggest cost.** Whole contracts took 5 to 16 minutes each, one debug 35 minutes (consensus, waiting for elections). Each brief names trims; the critic sets a budget for the module and for labs with a real cluster in them.
- **Paper proofs: one checker or several.** Topics built `sheet-check`, `budget-check`, `conc-check`, `av-check`, `clock-check`, `fal-check` and `design-check`. The capacity brief extended the sheet with `ceil`, `max`, `min` and a `measured` line, and the estimation build's 42 test sheets gave the same verdicts. The review checker was reused, with its words read from a file, by four topics.
- **A new topic proposed:** `csa.ds.transactions` (two-phase commit and sagas, out of failure, which runs about 325 minutes with them). The spec's topic list changes only by an owner-visible decision.
- **Words with two claimants:** quorum (56 or 57), fail open (`csa.net.load-balancing` already defines it narrowly), `synchronous_commit` (55 or 56), SLA, MTTR and SLO (a Module 4 topic owns two), and "partition" (network partition in 55, partition key in 59).
- **Software from outside Ubuntu's archive,** each pinned by version and sha256: the `nats` command-line tool (messaging) and flagd (degradation). Everything else asked of the base is in the archive: PostgreSQL 16 (with pglogical), Valkey 7.2 under `eatmydata`, etcd 3.4, NATS server, PgBouncer, gunicorn, `hey`, `httperf`, chrony and libfaketime.
- **Base fixes found:** `netlab link M IF up` doesn't restore a machine's default route; a PostgreSQL unit must be `Type=notify`; a data folder seeded in the image must be copied at first boot; this brief's `chrony@` unit and the identity base's share a name.
- **Checks that change the lab for a moment** (messaging stops the workers for a few seconds) against the rule that checks only ask.
- **Overlaps with later modules:** caching with `csa.data.cache` and `csa.app.caching`, availability with `csa.cloud.slas`, messaging with Module 14.
- **Checkpoint 5:** part 1 ends in a server count on the extended sheet; part 3 is one design review whose flaw words join failure's (the retry storm), partitioning's (the hot partition) and availability's (the single point of failure), with sound elements so accusing everything fails.

**What nobody did.** No lab ran under the real `tools/labcheck.py` (it reads labs only from the repository) or on a GitHub runner, and no lab was timed by a person working from its prompt. Estimates were worked by the designers' own scripts, not the validator. The coordinator has read every designer's report, and no brief in full.

**The prototypes are not in the repository** (about 1,600 files: checkers, lab images' files, captured output, sources as text). They were made in the design session's scratch folder and kept on the owner's PC; a base's builder or a topic's writer asks for them, and what a brief calls "tried" is run again when the real lab is built.
