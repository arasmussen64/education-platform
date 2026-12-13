# Module 5 designers' brief: Distributed systems for architects

Written 2026-12-12 by the coordinator of the Module 5 plan. You are one of several designers, each briefing ONE topic of Module 5 of the Cloud Solutions Architect track of "Switchback", an adaptive learning platform whose learners must prove every topic by building with it. You design; you do not write the topic. Your output is one Markdown writing brief, in the shape the Module 4 designers used, that a writer could build the whole topic from without asking you anything.

The repository's path is in your task message. **You only read it. Never create, change, stage or commit a file inside it, never switch its branch, and never run a command that writes into it** (other agents are working there). Everything you make goes in your own scratch folder, which your task message names.

## 1. Read first (in this order)

1. `CLAUDE.md` (the house rules), then `docs/specs/cloud-solutions-architect.md`: "Levels", "The principal bar", "How competency is proven", "Lab safety and cost", and all of "Module 5: Distributed systems for architects" (every topic's line, so you know your neighbours, and Checkpoint 5).
2. `content/README.md` in full: every kind of item, what the validator demands, lessons' blocks (`<Puzzle>`, `<Story>`, `<Check>`, `<Figure>`, `<Recap>`), estimates and their variants, typed answers, labs.
3. `docs/plans/cloud-module-3/MODULE-3-BRIEF.md` section 3 and `docs/plans/cloud-module-4/MODULE-4-BRIEF.md` sections 3, 4.5 and 8. Those rules stand for Module 5.
4. One whole designer's brief as your template: `docs/plans/cloud-module-4/csa.sec.audit.md` (its twelve sections are your twelve sections). Skim a second for range: `docs/plans/cloud-module-3/csa.net.congestion.md` (a topic that measures things).
5. One finished topic, end to end, so you know what a brief turns into: `content/topics/csa.net.load-balancing/` (lesson, recall, exercises with their Dockerfiles, checks and wrong fixes) and, for estimates with variants, `content/topics/csa.net.cidr/recall/`.
6. The decisions the items rest on, in `docs/decisions/`: 0002 (mastery), 0014 and 0018 with their amendments (labs, the checker, the restart trial), 0024 with all four amendments (estimates, variants, a variant's own working), 0025 (topics in parts), 0026, 0027 (typed answers), 0028, 0031 (lessons inside the app). And `docs/learning-science.md`.
7. `tools/labcheck.py`'s docstring, `content/lab-bases/net/` (its README: machines are network namespaces on one container) and `docs/plans/cloud-module-4/BUILD-NOTES.md`.
8. The latest three entries of `docs/devlog.md` (what changed on 2026-12-07 and 2026-12-12: figures, variants, builds that give less away, two lab checks that could be beaten).

## 2. Who the learner is

Someone who has passed Modules 1 to 4 of this track: Linux and the shell, virtual machines, networking (TCP, DNS, HTTP, TLS, load balancing, BGP), security and identity. **They cannot program.** Python arrives in Module 6. So nothing in Module 5 asks the learner to write or read Python, Go or any other programming language; shell one-liners and reading a config file are fine (Module 1 taught shell scripting). The platform's owner is its first learner, a beginner coder with nine years in IT support and cloud sales. Never assume a strength: explain everything at beginner level, define each term once, in plain words.

The bar is still high. This module is "what separates a senior engineer from an architect": by its end the learner does the arithmetic on a napkin, predicts how a real system fails, and has watched it fail.

## 3. How Module 5 topics are proven (decided; design inside it)

- **Estimates carry the arithmetic.** A typed number within a tolerance (ADR-0024), with two variants wherever the sum allows, and known mistakes each with a working. Module 5 will be the estimate-heaviest module of the track. Use `amounts: made-up` or dated prices as the ADR says.
- **Labs carry the behaviour: real software, really failing, on the learner's machine in Docker.** No simulators written by us where real software exists. Machines are network namespaces on the network base (`FROM lab-base-net`), where `tc netem` can add delay and loss, and a link can be cut. A new shared base, `lab-base-ds`, will be designed after the topic briefs from what you ask of it, so **say exactly what you need installed and running** (section 10 of your brief). Candidates you may assume are possible and should try: PostgreSQL 16 with streaming replication, etcd, Redis or Valkey, NATS (JetStream) or RabbitMQ, HAProxy and nginx (already in the net base), chrony, a load generator (`wrk`, `hey`, `ab`, `vegeta`), `tc netem`, `iptables`/`nftables` to partition. A small "shop" service that the lab's scenery runs (a few dozen lines of Python the learner never reads) is fine as the thing being measured or broken; the learner works on it from outside with real tools.
- **A written artefact can be a proof where the skill is judgement on paper** (an estimate sheet, an availability budget, a failure-mode table): the learner writes a small structured file in a plain lab and a checker script proves its numbers within a tolerance and its internal consistency, as Module 4's threat-model checker (`content/lab-bases/tm/`) does. If your topic wants this, design the file's format and the checker's rules, and prototype the checker.
- **Every topic has all four proofs** (ADR-0002): a build from blank, a debug of unfamiliar work, an explain prompt, and a review pool (two comeback questions per skill, and a review lab where the skill is a doing skill).
- **Nothing costs money and nothing touches a cloud account.** The three clouds appear as what the learner must know and choose between (name each cloud's service for the idea, its documented limits and SLA numbers, read on the day with the URL), never as something to create.
- **Proofs give nothing away** (the 2026-12-07 audit): a build's prompt and its checks' descriptions say what must be true, never the command, flag or formula. Debug prompts give purpose, symptoms, the number of faults and the rules of the fix; never what or where.
- **Attack every check you design.** For each check, write down the cheapest forbidden shortcut that would pass it (restart the service, hard-code the number, open everything, edit the file the check reads) and add the check and the known-wrong fix that refuses it. Two shipped labs were beaten this way; see the devlog of 2026-12-12.

## 4. What your brief must contain

The twelve sections of `csa.sec.audit.md`, with these additions:

- **Section 2** lists every term you define and every term you need that an earlier module or a neighbouring Module 5 topic should own. Section 7 of this file gives a first split; say where you disagree.
- **Section 3:** four to six skills with kebab-case ids. Each skill is taught in the lesson, practised on the ladder, proven, and has two review questions.
- **Section 4, the lesson plan:** the lesson stands on its own text (3,500 to 4,500 words, in parts of about 30 minutes cut at its questions). Give one `<Puzzle>` draft, one real incident for the `<Story>` with its primary source (a provider's post-incident review, a paper, an engineering blog; read it, and say plainly if you could not), five to eight `<Check>` questions, and one or two `<Figure>` ideas (a drawing, or one "to try" with a slider; see `web/src/figures/` for what exists).
- **Section 5, verified facts:** every number, limit, SLA and formula with a URL and "read 2026-12-12". A formula is derived or cited, and worked on one example in exact arithmetic. Where sources disagree (they do on latency numbers), say which you chose and why.
- **Section 6, resources:** each with its licence, read on the page itself. `resources[0]` is brought into the page only if its licence is on the list in `tools/reading_html.py`. Books (Kleppmann, the Google SRE book's licence is CC BY-NC-ND: check what that allows) are read and linked, never excerpted.
- **Sections 7 to 9:** every item named, with its kind, skill, and the idea it tests; for each estimate its givens, working, answer, tolerance, mistakes and two variants (or why not); for each lab its scenery, what the learner does, each check, the shortcut each check refuses, and the known-wrong fixes.
- **Section 10, platform work:** what you need from `lab-base-ds`, by package and version, with its licence, its size on disk, its memory when running, and how long it takes to boot. Anything the app or the validator must learn first.
- **Section 11:** minutes per part and in total (measure, don't guess: time yourself doing each lab from the prompt), CI container time, and image size.
- **Section 12:** open questions, each with your recommendation. Include every overlap you found with a neighbouring topic.
- **A final section, "Not verified":** everything you claim but did not run or read.

## 5. Prototyping rules (Docker is running on this machine)

- **Try every lab mechanic you propose** and mark it **tried** with the date, the Docker version and what you saw, or **not tried** with why. A brief whose labs were not run is half a brief.
- Build your own image in your scratch folder. To build on the network base: `docker build -t lab-base-net <the repository>/content/lab-bases/net` (reading the repository is fine; Docker's cache makes it quick), then `FROM lab-base-net`. Start containers the way `labcheck` does (read `start_container` in `tools/labcheck.py`).
- **Name everything with your topic's short name:** images `m5proto-<short>-…`, containers `m5proto-<short>-…`. Remove every container and image you made before you finish, and nothing else: other designers are running theirs at the same time, and the owner's machine has images that are not yours. Never run `docker system prune`, `docker rm $(docker ps -aq)` or anything else that reaches past your own names.
- Keep it light: other designers share this machine. One or two containers at a time, and stop them when you're not using them.
- Write files with LF line endings (Python's `write_text` writes CRLF on Windows and breaks a script's first line in the container; use `write_bytes` or `newline="\n"`).
- Keep the prototype files in your scratch folder, under `prototypes/`, and cite them by path in the brief.
- Web reading: use your web tools for sources. Record the URL and the date for every fact.

## 6. The house voice, for the text you draft

Plain words, short sentences, British "licence/practise" as the repository's content uses, no em-dash asides, no marketing words. Every prompt, puzzle and check you draft should be ready for a writer to keep.

## 7. The module, and who owns what (first cut; argue with it in your section 12)

| # | Id | Owns | Leaves to |
| --- | --- | --- | --- |
| 50 | `csa.ds.estimation` | powers of ten and two, requests per second from users, storage and bandwidth sums, cost from a price sheet, sanity checks | latency numbers (51), capacity and headroom (64) |
| 51 | `csa.ds.latency` | orders of magnitude, percentiles and tail latency, a latency budget end to end, fan-out and the tail | queueing (52), caching patterns (60) |
| 52 | `csa.ds.concurrency` | concurrency against parallelism, Amdahl's law, threads, async I/O, thread and connection pools, the utilization-against-latency curve | Little's law and headroom (64), backpressure (61) |
| 53 | `csa.ds.availability` | nines and downtime, series and parallel, failover, composite SLAs, which dependency to replace first | RTO and RPO in depth (Module 22), health checks (62) |
| 54 | `csa.ds.fallacies` | the eight fallacies, each with an outage, spotting them in a design | the mechanisms that answer them (55 to 63) |
| 55 | `csa.ds.consistency` | consistency models, CAP, PACELC, choosing per use case | how replicas get that way (56), clocks (58) |
| 56 | `csa.ds.replication` | sync and async, leader-follower, multi-leader, leaderless, quorums, data loss on failover, last-writer-wins and CRDTs | elections (57) |
| 57 | `csa.ds.consensus` | leader election, quorums, split brain, Paxos and Raft in outline, etcd, ZooKeeper, DynamoDB | |
| 58 | `csa.ds.time` | clock skew, NTP, Lamport and vector clocks, TrueTime, "the latest write" | NTP's wire detail (Module 3 and 4 touched chrony) |
| 59 | `csa.ds.partitioning` | partition keys, hash, range, directory, consistent hashing, hot partitions, resharding | |
| 60 | `csa.ds.caching` | cache-aside and the other patterns, TTLs, stampedes | HTTP caching headers (Module 3's `csa.net.http-semantics`) |
| 61 | `csa.ds.messaging` | delivery guarantees, ordering, idempotency keys, deduplication windows, backpressure, dead-letter queues | |
| 62 | `csa.ds.failure` | timeouts, retries with jitter, retry budgets, circuit breakers, bulkheads, load shedding, health checks, two-phase commit and sagas | |
| 63 | `csa.ds.degradation` | degraded modes, fallbacks, feature flags, fail-fast or fail-safe | |
| 64 | `csa.ds.capacity` | Little's law, utilization limits, headroom, planning | |

Checkpoint 5, "the napkin design": estimate load, storage and cost from a brief; design for an availability target with the maths; find a retry storm, a hot partition and a single point of failure in someone else's design. Say in your section 12 what your topic must teach for the checkpoint to be fair.

The track's running scenery is "the shop" (`shop.internal`, an API, a database, an office that monitors it). Use it where it fits; a different small story is fine where it doesn't.

## 8. What you hand back

1. Your brief, as `<topic id>.md` in your scratch folder (aim for 35 to 70 KB: complete, not padded).
2. Your prototypes under `prototypes/` beside it.
3. A final message of under 400 words: the brief's path, the skills, the labs and whether each was tried, what you need from `lab-base-ds`, the three most important open questions, and what you did not verify. The coordinator reads the brief itself, so don't repeat it.

## 9. Added for the second wave (2026-12-12), from what the first five briefs showed

The first five briefs (topics 50 to 54) are in `docs/plans/cloud-module-5/` with a README that lists what they found. Read the README, and in each brief only sections 2, 3, 10 and 12, so you know what your neighbours own, need and asked. These rules are added:

- **70 KB is a limit, not an aim.** The first five ran 85 to 110 KB. Give each recall item one table row (id, kind, skill, the idea, the answer, the mistakes), not a paragraph; give a variant as its numbers and answer only. Spend the words on what a writer cannot work out alone: the labs, the checks and their attacks, the facts and their sources.
- **Do not invent a sheet checker.** Four designers each built one. If your topic wants a written artefact with numbers, write it in the estimation brief's sheet format (its section 7; the prototype `sheet-check` is at the path your task message gives), say what the format lacks for your topic, and try it. A review of a design against planted flaws uses the fallacies brief's `fal-check` the same way.
- **Run whole contracts.** For your build and your debug at least: the pristine container fails, the solution passes, passes again after `docker restart`, and every known-wrong fix fails for its own reason. The estimation prototype's `contract.py` copies what `tools/labcheck.py` does and can be reused. A lab's whole contract should take under five minutes of container time; say what you measured.
- **Read sources as their own text.** The fetch tool hands back a summary written by a model, which is not the page. For every number, limit, date and quotation, fetch the page's raw text (for example `curl -sL <url>` into your scratch folder, then search it) and quote from that. Mark each fact "read as text" or "summary only".
- **Names.** The scenery's host names end in `.internal` (`shop.internal`), as Modules 1 to 4 use. Before you define a term, search `content/topics/*/glossary.yaml` for it: a term has one owner across all content.
- **Asked of the shared base so far** (all from Ubuntu 24.04's archive, so assume they are there): `postgresql-16`, `pgbouncer`, `valkey-server` and `valkey-tools`, `hey`, `httperf`, `gunicorn`, and the network base's HAProxy 2.8 and nginx. Anything from outside Ubuntu's archive is pinned by version and sha256 (Module 4's brief, section 3.3), with its licence.
- **Never search the whole repository from its root** (`web/node_modules` and `.venv` make that take minutes): search a named folder.

## 10. Added for the third wave (2026-12-13), from the second

Read the README of `docs/plans/cloud-module-5/` and, from the briefs already back (the durable copies are in the prototypes folder your task message names, `<topic>/csa.ds.<topic>.md`), sections 2, 3, 10 and 12 of the ones next to yours.

- **CI time is now the module's main cost.** Whole contracts in the second wave took 5 to 16 minutes each. Aim for a build and a debug of under five minutes each, with six to eight known-wrong fixes, each refusing a different shortcut; say which you would drop first.
- **What the shared base will have** (tried by earlier designers): `postgresql-16` with a per-machine `postgres@M.service` that must be `Type=notify` (otherwise boot "finishes" before PostgreSQL answers); per-machine `/var/lib/postgresql` and `/etc/postgresql`; `valkey-server` 7.2 with a per-machine unit, run under `eatmydata` (a rebalance takes 9 minutes without it, 7 seconds with it); `pgbouncer`, `gunicorn`, `hey`, `httperf`; HAProxy 2.8 and nginx from the network base. To cut a routed link use `silent` on both ends, never `down` (it removes routes that `restore` does not bring back).
- **Words already taken:** "network partition" (55) and "partition key" (59); "quorum" (56); SLA and MTTR (a Module 4 topic, `csa.sec.vulnerabilities`). Search `content/topics/*/glossary.yaml` and the briefs before you define anything.
- **Paper proofs:** use the fallacies brief's `fal-check` (as changed by the consistency and partitioning briefs: its words read from a file) for a review against planted flaws, and the estimation brief's sheet for sums. Say what either lacks rather than writing a third checker.
