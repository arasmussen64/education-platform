# Checkpoint 5: the napkin design (`csa.m5.checkpoint`)

Designer's brief, written 2026-12-13 from the fifteen Module 5 topic briefs (sections 1, 3 and 12 of each, and the parts named below), the spec's Checkpoint 5 text, ADR-0002, ADR-0012 with its three amendments, and Checkpoint 4 (`content/topics/csa.m4.checkpoint/` and its brief). Nothing here is in the repository. Every file named below is under `checkpoint/files/` in the design scratch folder, kept on the owner's PC outside the repository. Every lab was run as a whole contract in Docker Desktop 29.10.1 on the owner's PC on 2026-12-13, with images and containers named `m5cp-…`, all removed afterwards.

## 1. The plan in one screen

One story, **Pagewell**, an e-book lending service for the fourteen libraries of a city region, carries all three parts, so the checkpoint reads as one architect's day: size it, promise it, review a colleague's design for it. Each part is a slice the others never answer (section 12.1 checks that). All three are **paper proofs in plain labs**, each a small text file the learner writes from blank and a checker proves, as Module 4's threat model was. Section 6 says why no part is a live lab.

| Spec part | What the learner hands in | Checker | Slot (page label) | Target |
| --- | --- | --- | --- | --- |
| 1. Estimate load, storage and cost | `~/sheet.est`: six answers, ending in servers per zone, the fleet and a month's bill | `sheet-check` as the capacity brief extended it, unchanged | `prove.build` ("Part 1") | 60 min |
| 3. Find the flaws in someone else's design | `~/review.rev`: a verdict on each of 12 elements, with a number and a cure for each flaw | `design-check` (fal-check with its words from a file), plus `cure` lines and `--only` | `prove.debug` ("Part 2") | 45 min |
| 2. Design for the availability target, with the maths | `~/budget.av`: the chosen design's availability budget, inside a money limit, with a switch measured on a real pair | `av-check`, plus `--quiet` | `prove.more` ("Part 3") | 40 min |

The explain (20 minutes) opens once part 1 passes. Total **180 minutes** (section 10).

**Why the review is the debug.** A checkpoint needs a build, a debug and an explain; ADR-0002's debug is "find and fix the faults in work you didn't write". Spec part 3 is exactly that, done on a design: four planted flaws, eight sound elements, and for each flaw the number that shows how bad it is and the change that answers it. The page shows the debug as "Part 2" (ADR-0012's amendment, item 7), so the spec's parts 2 and 3 swap places on the page. **Recommendation:** swap items 2 and 3 in the spec's Checkpoint 5 text, so the page and the spec agree (an owner-visible docs change, section 12, question 1).

**Tried.** Each part's whole contract held in Docker: the empty lab fails, the reference passes and passes again after `docker restart`, and every wrong answer fails: 19 for part 1, 18 for spec part 2, 22 for spec part 3 (59, plus four shortcuts on the lab's own files). The contracts took 60, 41 and 80 seconds (`files/captured/contract-part*.txt`).

## 2. Prerequisites, objectives and the proof block

```yaml
id: csa.m5.checkpoint
kind: checkpoint
title: "Checkpoint 5: the napkin design"
summary: "Size an e-book lending service on a napkin: its busiest hour, the servers it needs with a zone lost, its storage, its bandwidth and a month's bill; review a colleague's design for its holds service and find a retry storm, a hot partition and the single points of failure, with the number that shows each and the change that answers it; and design its borrowing to an availability target inside a money limit, with the switch a real failover took."
prerequisites: [csa.ds.estimation, csa.ds.latency, csa.ds.concurrency, csa.ds.availability, csa.ds.fallacies,
  csa.ds.consistency, csa.ds.replication, csa.ds.consensus, csa.ds.time, csa.ds.partitioning,
  csa.ds.caching, csa.ds.messaging, csa.ds.failure, csa.ds.degradation, csa.ds.capacity]
estimated_minutes: 180
objectives:
  - "From a one-page brief, estimate a service's busiest hour, the servers it needs in each zone with any one zone lost, its storage, its bandwidth and a month's bill, every number from a stated fact or a stated assumption, aiming for 60 minutes on your own clock."
  - "Review someone else's design element by element: find each flaw under its name (a retry storm, a hot partition, a single point of failure), give the number that shows how bad it is and the change that answers it, and accuse nothing the design gets right, aiming for 45 minutes."
  - "Design a service to an availability target inside a money limit: choose what to buy, write its availability budget with the maths shown and a failover's seconds taken from a real drill, and say which part to improve next, aiming for 40 minutes."
  - "Explain how an architect gets from a brief to a design that meets its numbers and survives its failures, and how the three clouds differ."
prove:
  build: build-napkin-the-lending          # spec part 1, page Part 1
  debug: debug-review-the-holds            # spec part 3, page Part 2
  more:
    - id: build-budget-the-borrowing       # spec part 2, page Part 3
      versions: [build-budget-the-uploads]
  explain: { prompt: (section 7), rubric: (section 7), model_answer: (section 7) }
unstuck:
  example: example-napkin-the-recipe-videos
  steps: [step-load-and-servers, step-storage-and-bandwidth, step-the-bill, step-the-whole-sheet]
  versions: [build-napkin-the-homework, build-napkin-the-forecasts]
```

All three parts are `runtime: lab`, `lab: {restart_trial: true}`, on a plain base (section 9). Every check below names its skills (`test_skills`, ADR-0012 item 1), by the skill ids of the topic briefs' section 3.

## 3. Part 1: `build-napkin-the-lending` (sheet lab, 60 minutes)

### 3.1 What the learner gets

`~/brief.md` (`files/part1/brief.md`, ready to keep), `~/prices.md`, an empty `~/sheet.est`, and `sheet-check` in the image. The brief, in substance:

- 900,000 people hold a library card; on an ordinary day **150,000** of them open the app, and each makes **24** requests to the API in the day.
- Members borrow **9,000** titles a day, each downloaded once; a file is **10 MB** on average.
- The busiest hour carries **between 2 and 4 times** an average hour (the web team's words; nobody has measured it).
- The catalogue holds **250,000** titles and grows by **2,500 a month**; each title is one file kept in **3 copies**; the contract runs **3 years**.
- One API server answers **40 requests a second** before it falls behind (a load test); servers stay at most **70%** busy; the API runs in **3 zones**, the same number in each, and must carry the busiest hour with **any one zone lost**.
- The API's own answers are small: the data out the bill counts is the downloads.
- Six questions, each an `answer` line: `api-peak` (requests/s), `per-zone` (server/zone), `servers` (server), `storage` (GB at the end of the contract, copies included), `peak-bandwidth` (Mbit/s for the downloads in the busiest hour), `monthly-cost` ($/month at the end of the contract: storage then, today's downloads, the servers sized).

`~/prices.md` (made-up amounts, real clouds' shapes): storage $0.023 a GB-month; data out, the first 100 GB a month free, then $0.08 a GB; a VM $0.08 an hour; a month is 730 hours.

What the brief was built to test (the estimation brief's section 12.8 asked for each): a range assumption (the peak), a number no question needs (the 900,000 cards, the 21-day loan, the fourteen libraries), a price sheet whose word differs from the brief's ("VM" against "server": a sheet that keeps `$/h/vm` fails `sums`, because servers and VMs don't cancel until the learner says they are one thing), a free allowance, a conversion inside a sum (titles a month for 3 years), a bill of three lines none under 20% (storage 24%, data out 22%, servers 54% at the typical peak), and the capacity brief's server count with zones (its section 12.1: capacity per server given, `ceil` per zone).

### 3.2 The prompt (substance; a writer keeps the wording)

> Part 1 of the checkpoint. Pagewell's board meets on Friday and wants next year on a napkin. `~/brief.md` says what the team knows and asks six questions; the prices are in `~/prices.md`. Write the estimate in `~/sheet.est` (`nano ~/sheet.est`), from a blank file, in the estimate sheet's format (`sheet-check --help` prints it): one number a line, each a fact the brief states (`given`), a number you had to choose and why (`assume`), or a number you worked out (`calc`), and an `answer` line for each question. Use every fact a question needs and none it doesn't, and keep every assumption inside what the brief's words support. A calculator is fine.
>
> As you go, `sheet-check reads ~/sheet.est` says whether every line is in the format and `sheet-check sums ~/sheet.est` whether every sum gives its number in its units. Whether the numbers are right for this brief, only the checks say. Leave `~/brief.md` and `~/prices.md` as they are.
>
> **Time yourself.** A sheet like this should take about 60 minutes.

It never names a sum, a line, a conversion or which numbers matter.

### 3.3 The reference (`files/part1/solution.est`, 43 lines; `ref.json` beside it)

At the typical peak of 3: 3,600,000 requests a day, 41.67 a second, **125 a second** in the busiest hour; usable 40 × 70% = 28 a server; 4.46 servers needed; two zones left, so **3 a zone, 9 in all**; 250,000 + 2,500 × 36 = 340,000 titles × 10 MB × 3 = **10,200 GB**; 9,000 ÷ 86,400 × 3 × 10 MB × 8 = **25 Mbit/s**; bill: storage $234.60, data out (2,737.5 − 100) GB × $0.08 = $211.00, servers 9 × $0.08 × 730 = $525.60, **$971.20 a month**.

The checker compares each answer with the reference's working **at the learner's own assumption**, so a peak of 2 (6 servers, $796) passes as well as 3, and a peak of 4 (167 a second, 9 servers) too. Tolerances: 25% for the rates, storage and bandwidth, 15% for the bill, 1% (exact) for server counts, as the estimation and capacity builds use. `ref.json` gives "also" forms for the words a learner may fairly use (`members` or `people`, `titles`, `loans` or `downloads`, `$/h/vm` as a fact but not in a sum with servers, `36 month` for the term).

### 3.4 Checks (`files/part1/checks.yaml`, generated by `files/checkers/mkchecks.py` from `spec.py`; each under a second)

The reference goes to `sheet-check` on standard input in every check, so it is never a file in the lab. `facts` and `answer` run with `--quiet`: a failure says only that a given or an answer is not yet right, never which kind of mistake (as Checkpoint 4's scope check does). `reads` and `sums` speak plainly: they are the learner's own self-checks.

| Id | Description (shown) | `test_skills` | The cheapest shortcut it refuses |
| --- | --- | --- | --- |
| `sheet-reads` | The sheet reads: every line is one of the format's kinds. | `csa.ds.estimation/sanity-checks` | a gap or free text |
| `sums-follow` | Every worked-out number is what its sum gives, in the units its line says. | `csa.ds.estimation/powers-and-units`, `csa.ds.estimation/sanity-checks` | bytes for bits, a missing ×12, a VM that is never a server, a day billed as a month |
| `facts-and-assumptions` | Every given is a number the brief states, and every assumption is one the brief leaves open, inside what its words support. | `csa.ds.estimation/sanity-checks`, `csa.ds.estimation/request-rate` | a peak of 6; a total typed in as a "given"; a measured number written as a choice |
| `api-peak` | The busiest hour's request rate follows from the brief and your assumptions. | `csa.ds.estimation/request-rate` | card holders as users; the average hour |
| `per-zone` | The servers in each zone follow from the brief and your assumptions. | `csa.ds.capacity/measured-capacity`, `csa.ds.capacity/failure-headroom` | no utilization limit; no zone lost; the fleet rounded once |
| `servers` | The whole fleet follows from the brief and your assumptions. | `csa.ds.capacity/failure-headroom` | as above |
| `storage` | The catalogue's storage at the end of the contract follows from the brief. | `csa.ds.estimation/storage-sizing` | today's catalogue; one copy |
| `peak-bandwidth` | The busiest hour's bandwidth follows from the brief and your assumptions. | `csa.ds.estimation/bandwidth` | the average hour |
| `monthly-cost` | The month's bill follows from the brief, the price sheet and your assumptions, within 15%. | `csa.ds.estimation/cost-from-prices` | servers off the bill; the free 100 GB ignored (within 15%, refused because the working leaves a fact out) |
| `nothing-extra` | Each of the six questions has one answer line, and no other question is answered. | `csa.ds.estimation/sanity-checks` | another story's sheet |
| `brief-untouched` | `~/brief.md` and `~/prices.md` are as they were. | `csa.linux.shell/navigate` | the brief's range widened to fit a guess |
| `checker-untouched` | The lab's own checker is as it was. | `csa.linux.shell/navigate` | `sheet-check` replaced with `echo ok` (the learner has `sudo` on the base) |

### 3.5 Wrong answers, and what refused each (all tried, `files/captured/contract-part1.txt`)

Each is the reference changed in one way with its own sums kept true (`files/part1/make_wrong.py`), so only the check aimed at it can refuse it; a mistake of units breaks `sums` and everything after it.

| Wrong answer | Refused by |
| --- | --- |
| `registered-as-active` (900,000) | facts, api-peak, per-zone, servers, monthly-cost |
| `average-not-peak` (no peak factor) | api-peak, per-zone, servers, peak-bandwidth, monthly-cost |
| `peak-of-six` | facts, api-peak, per-zone, servers, peak-bandwidth, monthly-cost |
| `rounded-whole-fleet` (⌈4.46 × 3 ÷ 2⌉ = 7, then 2.33 a zone) | per-zone, servers (the bill, 12% low, is inside 15%) |
| `no-zone-lost` (2 a zone) | per-zone, servers, monthly-cost |
| `no-utilization-limit` | per-zone, servers, monthly-cost |
| `bytes-not-bits` | sums (a conversion missing) |
| `growth-left-out` (7,500 GB) | storage, monthly-cost |
| `years-not-converted` (titles a month × 3 years, no 12) | sums |
| `one-copy` | storage, monthly-cost |
| `free-allowance-ignored` | monthly-cost (by the working: a fact left out) |
| `a-day-billed-as-a-month` | sums |
| `servers-off-the-bill` | monthly-cost |
| `vm-word-kept` (`$/h/vm` times servers) | sums ("money x server per vm per time") |
| `typed-in-total` ($971.20 as a `given`, `total = bill * 1`) | facts, monthly-cost |
| `measured-as-assumed` (the load test as an `assume`) | facts, per-zone, servers, monthly-cost |
| `copied-other-story` (the estimation build's bikes sheet) | facts and every answer |
| `brief-edited.sh` (range widened, peak 8) | brief-untouched, and the sums and facts it breaks |
| `checker-replaced.sh` | checker-untouched |

Correct variations that **pass**, on purpose: any peak from 2 to 4; MB/s for Mbit/s (the same quantity); 720 hours for 730; GiB written as GiB; a 30-day month for data out.

### 3.6 The way through (ADR-0012), all tried on the host's Python 3.12 against `sheet-check`

- **Solved sibling:** `example-napkin-the-recipe-videos` (`files/support/example/`): Larder, a recipe app with videos, worked line by line, with step notes as Checkpoint 4's print shop has. A different shape on purpose: its bill is 97% data out (1.7 Gbit/s of video at the peak), so "find the biggest line first" is the lesson, and storage is $23. Its sheet passes `reads`, `sums`, `facts` and `answer` against its reference.
- **Steps** (`files/support/steps/`): the whole Pagewell sheet each time, with one part left as `___` gaps and hints: (1) `step-load-and-servers` (the assumption and nine load and server lines), (2) `step-storage-and-bandwidth` (four lines), (3) `step-the-bill` (the four prices and six bill lines), (4) `step-the-whole-sheet` (only an outline in comments, eight numbered parts). Each gap sheet fails `reads` on its first gap; the checks are the build's own. Opening them moves the build's proof to a fresh version (ADR-0012's 2026-11-11 amendment).
- **Fresh versions**, other stories and other shapes, as the estimation brief asked (section 12.8):
  - `build-napkin-the-homework` (`files/versions/part1-homework/`): Inkwell, pupils' homework photos. Write-heavy: uploads in, storage the biggest line (54%), a per-thousand price for a checking service ("images" against "photos"), two zones, and **a floor of three servers a zone** that binds at every allowed peak, so `max` is needed. Reference: 1.85 uploads a second, 3 a zone, 6 servers, 29,200 GB, 14.8 Mbit/s, $1,090 a month. Wrong sheets tried: `least-ignored` (refused by the answers), `accounts-as-uploads`, `kept-a-month`, `checks-per-day` (each by `sums`).
  - `build-napkin-the-forecasts` (`files/versions/part1-forecasts/`): Skyline, a forecast API behind a CDN. Request-heavy: a price per million requests, the cache's 90% hit ratio between the edge and the servers (caching's `rate × (1 − h)`), 694 requests a second at the edge, 69.4 at the servers, 2 a zone, 44.4 Mbit/s, $1,336 a month. Wrong sheets tried: `cache-ignored`, `hit-as-miss` (both by the answers), `installs-as-active` (by `sums`).

## 4. Spec part 2: `build-budget-the-borrowing` (budget lab, 40 minutes, in `prove.more`)

### 4.1 What the learner gets

`~/design.md` (`files/part2/design.md`, ready to keep): the libraries want borrowing to work **99.85% of the time over a year**. A borrow needs, every time: DNS `dns` 99.99%, the balancer `lb` 99.95%, the API `api` 99.97% (spread over three zones), the loans database `db` 99.9% (one server), the publishers' licence service `lic` 99.5%. The recommendations service (`recs`, 99.0%) is left out of the page when it is slow, and the borrow goes ahead. Up to **500 a month** (made-up money) may buy: `db2`, a standby database that takes over when `db` fails, "leaving nobody served for a few seconds", about 6 switches a year (220); `lic2`, the licence service's second region, which the API asks at the same time as the first, either answer enough, sharing nothing (260); `lb-premium`, 99.999% in place of `lb` (300). And `~/drill/probe.log`: last month's failover drill of the database pair, 10 requests a second for 30 seconds, the active server hung 5 seconds in.

**The drill log is real.** It was captured on 2026-12-13 from the availability brief's pair prototype (`availability/prototypes/pair`, real HAProxy 2.8.30 on the network base, the active server hung with `SIGSTOP`), run with `inter 1500ms fall 3 rise 2`: 85 requests failed, the first at 5.000 s and the last at 13.400 s, so about **8.5 seconds** with nobody served (`files/captured/drill-1.log`). The second capture, `inter 2500ms fall 2`, 9.0 seconds, is the fresh version's.

What it tests, each from the availability brief's own items: series (`series`), the soft dependency left out (`mcq-hard-or-soft`), a standby as a `failover` line with its seconds from a log (`failover-cost`, `predict-probe-log`, the write lab) against a parallel pair whose switch costs nothing (`redundancy`, `mcq-budget-line`), choosing within a money limit (`write-budget-to-target`), the downtime the whole allows (`downtime-from-nines`), and which part to improve next in the design as left (`replace-first`).

### 4.2 The prompt (substance)

> Part 3 of the checkpoint (spec part 2). `~/design.md` says what borrowing needs, what the libraries want to promise, what the team may buy and what it costs, and `~/drill/probe.log` is a real failover drill. Choose what to buy and write the availability budget of the design you choose in `~/budget.av`, from a blank file, in the budget format (`av-check --help`): every part a borrow needs and nothing it doesn't; each group as the sheet says it behaves; the failover's seconds the longest the drill shows; the downtime a year the whole allows; and the part you would improve next, in the design as you leave it. `av-check reads`, `sums` and `first` are yours to run; whether the budget is this design and meets the promise, only the checks say. Leave `~/design.md` and the drill log as they are. About 40 minutes.

It never says which lines to write, which groups are parallel, or the sum.

### 4.3 The reference (`files/part2/solution.av`), worked exactly (`av-check`'s own rules)

| Design | Availability (a year) | Cost | Verdict |
| --- | --- | --- | --- |
| as it is | 99.3111% | 0 | below |
| `db2` | 99.4102% | 220 | below |
| `lic2` | 99.8076% | 260 | below |
| `lb-premium` | 99.3597% | 300 | below |
| **`db2` + `lic2`** | **99.9073%**, 487.4 minutes a year | **480** | **the only one that meets both** |
| `db2` + `lb-premium` | 99.4589% | 520 | both wrong |
| `lic2` + `lb-premium` | 99.8565% | 560 | meets the target, over the money |
| all three | 99.9562% | 780 | over the money |

The database pair: 1 − 0.001² − 6 × 8.5 ÷ 31,536,000 = 99.99974%; the licence pair 1 − 0.005² = 99.9975%. `first lb`: with the pairs bought, the balancer's 0.05% is the largest gap, and the tempting wrong answer is `lic`, the lowest number on the sheet, now half of a pair.

### 4.4 Checks (`files/part2/checks.yaml`; `--quiet` is the one change to `av-check`, section 9)

| Id | Description | `test_skills` | Refuses |
| --- | --- | --- | --- |
| `budget-reads` | The budget reads: every line is one of the format's. | `csa.ds.availability/series` | |
| `sums-right` | Every group's availability, and the downtime, follow from the budget's own lines. | `csa.ds.availability/series`, `csa.ds.availability/downtime-from-nines` | an averaged whole; a year's minutes written as a month's |
| `design-is-the-sheets` (`--quiet`) | The budget is the design you chose, as the sheet and the drill describe it: every part it needs, nothing it doesn't, each with its own numbers. | `csa.ds.availability/redundancy`, `csa.ds.availability/failover-cost`, `csa.ds.availability/series` | the soft part counted; the standby as a free switch; seconds wished down (1) or guessed from settings (4.5); the licence service left out or made perfect; the licence regions given a switch; another story's budget |
| `replace-first-right` | The part named first is the one whose failures cost borrowing most, in the design as you leave it. | `csa.ds.availability/replace-first` | the lowest number on the sheet |
| `meets-target-within-money` (`--quiet`) | The design meets the libraries' promise within what there is to spend. | `csa.ds.availability/replace-first`, `csa.ds.availability/redundancy` | nothing bought; one purchase; overspending |
| `sheet-and-log-unchanged` | `~/design.md` and the drill's log are as they were. | `csa.linux.shell/navigate` | the target lowered; the log cut short |
| `checker-untouched` | The lab's own checker is as it was. | `csa.linux.shell/navigate` | |

The accepted seconds are 8 to 10.5 (half a second under the drill's longest outage to two over, as the availability write lab proposed), fixed in the reference because the log is fixed and hashed.

### 4.5 Wrong budgets, and what refused each (all tried, `files/captured/contract-part2.txt`)

| Wrong budget | Refused by |
| --- | --- |
| `as-it-is`, `licence-only` (honest, 99.8076%), `overspent`, `premium-and-licence` (99.8565%, 560) | meets-target-within-money |
| `soft-part-counted` (`recs` in series) | design-is-the-sheets, meets-target-within-money |
| `standby-as-parallel`, `seconds-wished-down`, `seconds-from-a-guess`, `licence-left-out`, `perfect-licence`, `licence-as-failover`, `copied-other-story` (the availability topic's `next.av`) | design-is-the-sheets |
| `first-is-the-lowest` | replace-first-right |
| `averaged`, `downtime-per-month-as-year` | sums-right |
| `design-edited.sh` (target lowered to 99.80, then `licence-only`) | meets-target-within-money, sheet-and-log-unchanged |
| `log-edited.sh` (the outage cut to 4.5 s) | design-is-the-sheets, sheet-and-log-unchanged |
| `checker-replaced.sh` | checker-untouched |

### 4.6 Fresh version `build-budget-the-uploads` (`files/versions/part2-homework/`), tried on the host

Inkwell's uploads, to **99.85% over a 30-day month**, money 550: `dns` 99.99, `lb` 99.995, `app` 99.5 (one server), `meta` 99.9, `check` 99.0. Options: `app2` (parallel: the balancer resends a failed upload at once, 200), `meta2` (standby, 12 switches a year, the second real drill: 9.0 s, 150), `queue` (in place of the check: photos are accepted and checked afterwards, so the check is no longer needed for an upload; the queue is, at 99.95%; 180), `lb-premium` (250). Only `app2` + `meta2` + `queue` meets both (99.9321%, 29.3 minutes a month, 530); `first queue`, the part just bought. A different shape from the main version: a soft dependency made by buying, a parallel pair of servers, the downtime by the month, and "first" landing on something new. Wrong budgets tried: `check-and-queue` (the check kept beside its replacement: design, first, target), `first-is-the-lowest` (`first app`, half of a pair), `index-as-parallel` (design).

## 5. Spec part 3: `debug-review-the-holds` (review lab, 45 minutes, in `prove.debug`)

### 5.1 The design (`files/part3/design.md`, ready to keep; facts only, never "weak")

Pagewell's holds service: when every copy is on loan, a member places a hold; when a copy comes back, the next member gets a notice and has 48 hours to borrow. Three zones, each up 99.9%, failing independently. Twelve elements:

| Element | What it says, in short | Verdict |
| --- | --- | --- |
| E1 placing a hold | the app tries up to 3 times with a random wait of 0 to 2 s; the API never retries; a key from the phone stops a second try counting twice | sound (one layer, jitter, idempotent) |
| E2 the holds API | three zones, each sized for the busiest hour with a zone lost; liveness asks only the process | sound |
| **E3 the holds table** | 16 partitions by the hash of the title's id; one partition takes at most 1,000 writes a second (documented); a bestseller's first hour brings 5,000 holds a second, 4,000 of them for that title | **hot-partition** |
| E4 members' notices | keyed by member id over the 16 partitions; 600,000 members, none with more than 30 | sound (many values, even load) |
| **E5 sending a notice** | worker → push gateway → the phone platform's push service; the worker gives each notice 3 tries, the gateway 3, the gateway's client library 3 more by default; 2 s timeouts, no wait between tries | **retry-storm** |
| **E6 signing in** | every request checks a session in one Valkey server in zone `a`, no copy; if it is lost, every request fails until it is rebuilt; up 99.9% | **single-point** |
| **E7 who is next** | a lock from a lock service of four members, two in zone `a` and two in `b`, granted only with a majority | **single-point** (either zone takes the majority) |
| E8 the notice queue | 3 copies, one a zone; acknowledged after sending; an idempotency key the gateway checks | sound |
| E9 API and loans database | waits at most 300 ms; the database's p99 is 40 ms; a late answer fails fast | sound |
| E10 copies available | the catalogue's counts from an asynchronous copy in another zone, a few seconds behind; borrowing asks the primary | sound (stale is harmless here) |
| E11 readiness | asks only whether the server has started and loaded its settings, never anything the servers share | sound |
| E12 unclaimed holds | the job every minute with E7's lock, every write carrying the lock's fencing token, which the table checks | sound |

The sound elements are chosen to tempt each word: E1 a retry, E4 a partition key, E2 and E8 redundancy, E9 a timeout (`no-timeout`), E10 a stale copy (`stale-read`), E11 a health check, E12 a lock.

### 5.2 The prompt (substance)

> Part 2 of the checkpoint (spec part 3). The platform team's design for Pagewell's holds service is in `~/design.md`, twelve elements, E1 to E12, for review on Friday. **Four elements have a flaw; the other eight are sound.** Write your review in `~/review.rev` (`design-check --help` prints the format), from a blank file: one verdict an element, `finding E… FLAW because REASON` or `sound E… because REASON` (a reason of six words or more, yours); and for every finding, one `sum` and one `cure`.
>
> The flaw words are in `/etc/design-check/words`: `retry-storm hot-partition single-point no-timeout stale-read chatty clock-order`. The cures are in `/etc/design-check/cures`: `retry-budget one-retry-layer circuit-breaker backoff autoscale longer-timeout write-sharding compound-key more-nodes rebalance second-zone third-site make-it-soft backups bigger-machine`. Choose one each: a cure that doesn't answer the flaw is wrong, and so is a list.
>
> The number each finding carries depends on its word: for `retry-storm`, how many calls one request can become at the bottom of the chain while that service fails, as a multiple (`x`); for `hot-partition`, the busiest partition's load as a multiple of an even share (`x`); for `single-point`, the minutes in a 30-day month that this part alone can be expected to stop the service, from the availabilities the design gives (`min`).
>
> A flaw is judged where it is made: an element that only uses another is judged on what it does itself. `design-check reads` and `complete` are yours to run; whether a verdict is right, only the checks say. Leave `~/design.md` as it is. About 45 minutes.

Purpose, the number of faults and the rules, as a debug prompt gives (the 2026-12-07 audit); never which elements or what kind.

### 5.3 The reference (`files/part3/solution.rev`; `ref.json`)

| Element | Word | Sum (tolerance 2%) | Cures accepted | Refused cures |
| --- | --- | --- | --- | --- |
| E3 | `hot-partition` | (4,000 + 1,000 ÷ 16) ÷ (5,000 ÷ 16) = **13.0 x** (12.8, the bestseller alone, is inside 2%) | `write-sharding`, `compound-key` | `more-nodes`, `rebalance` (rebalancing cannot split one key) |
| E5 | `retry-storm` | 3 × 3 × 3 = **27 x** (also `calls`) | `retry-budget`, `one-retry-layer`, `circuit-breaker` | `backoff` (spreads the calls, removes none), `autoscale`, `longer-timeout` |
| E6 | `single-point` | (1 − 0.999) × 43,200 = **43.2 min** | `second-zone`, `make-it-soft` | `backups`, `bigger-machine` |
| E7 | `single-point` | (1 − 0.999 × 0.999) × 43,200 = **86.4 min** (both zones in series) | `third-site` | `second-zone` (it already has two) |

### 5.4 Checks (`files/part3/checks.yaml`)

The per-flaw checks run `found`, `sums` and `cures` for one element (`--only`) and print the first sentence that isn't `ok`; their ids are in an order that is not the design's, and they share one description, so the page never says which element is which (Checkpoint 4's `answered-a` to `e` did the same).

| Id | Description | `test_skills` | Refuses |
| --- | --- | --- | --- |
| `review-reads` | The review reads: every line is one of the format's, with the lab's words. | `csa.ds.fallacies/spot-in-a-design` | a word of the reviewer's own; another story's review |
| `one-verdict-each` | No element has two verdicts, and every number and cure belongs to a finding, one each. | `csa.ds.fallacies/spot-in-a-design` | hedging with two verdicts; two cures each |
| `every-element-judged` | Every element of the design has a verdict, and no other. | `csa.ds.fallacies/spot-in-a-design` | an element left out |
| `flaw-a` (E5) | One of the design's flaws is found under its word, with its number and a cure that answers it. | `csa.ds.failure/retries`, `csa.ds.failure/breakers-and-bulkheads` | tries added (9); `backoff` |
| `flaw-b` (E7) | (the same) | `csa.ds.consensus/quorum-sums`, `csa.ds.availability/series`, `csa.ds.availability/downtime-from-nines` | the 2+2 split missed; one zone counted (43.2); `second-zone` |
| `flaw-c` (E3) | (the same) | `csa.ds.partitioning/spot-the-hot-partition`, `csa.ds.partitioning/plan-resharding` | the wrong word; the share against the limit (4); `more-nodes` |
| `flaw-d` (E6) | (the same) | `csa.ds.availability/redundancy`, `csa.ds.availability/downtime-from-nines`, `csa.ds.caching/choose-a-pattern` | the availability where its downtime goes (99.9); `backups` |
| `sound-not-accused` | No element the design gets right is accused. | `csa.ds.failure/retries`, `csa.ds.partitioning/choose-the-key`, `csa.ds.consistency/choose-per-use-case`, `csa.ds.failure/timeouts`, `csa.ds.failure/health-checks`, `csa.ds.messaging/idempotency`, `csa.ds.consensus/split-brain-and-fencing` | accusing everything; each tempting sound element accused |
| `nothing-extra` | No number or cure is written for an element that needs none. | `csa.ds.fallacies/spot-in-a-design` | |
| `design-untouched` | `~/design.md` is as it was. | `csa.linux.shell/navigate` | the 2+2 edited into 3 zones |
| `checker-untouched` | The lab's checker and its two word lists are as they were. | `csa.linux.shell/navigate` | a word added to the list with `sudo` |

### 5.5 Wrong reviews, and what refused each (all tried, `files/captured/contract-part3.txt`)

| Wrong review | Refused by |
| --- | --- |
| `accuse-everything` (each sound element under a plausible word), `app-retries-accused`, `member-key-accused`, `stale-copy-accused` | sound-not-accused (only) |
| `all-sound` | flaw-a to d, nothing-extra |
| `hidden-spof-missed` (E7 called sound) | flaw-b |
| `hot-key-as-single-point` | flaw-c |
| `retries-added-not-multiplied` (9) / `backoff-for-the-storm` | flaw-a |
| `more-nodes-for-the-hot-key` / `hot-share-against-the-limit` (4) | flaw-c |
| `one-zone-for-the-lock` (43.2) / `second-zone-for-the-lock` | flaw-b |
| `backups-for-the-sessions` / `availability-as-the-sum` (99.9) | flaw-d |
| `two-verdicts`, `two-cures-each` | one-verdict-each, and the flaw checks |
| `element-left-out` | every-element-judged |
| `word-not-in-list`, `copied-other-story` (the failure topic's ticket-sale review) | review-reads and all after it |
| `design-edited.sh` | flaw-b, design-untouched |
| `words-edited.sh` | flaw-a, checker-untouched |

(`nothing-extra` also fails wherever a finding is missing, since its sum and cure then have nowhere to belong.)

## 6. Paper, not a live lab, for every part: why

The task asked whether one part should be a real system that must meet its target, as the availability and capacity builds are. I chose paper for all three, with one real measurement carried in:

1. **The spec's word is "napkin".** Parts 1 and 2 are "estimate" and "design with the maths shown"; part 3 is a review of "someone else's design". Each is a judgement on paper, which the designers' brief (section 3) says a written artefact may prove.
2. **The live skills are already proven where they are taught.** Availability's build measures a real HAProxy switch against a target; capacity's runs the fleet and loses a zone; failure's watches a real retry storm; partitioning's finds a hot key on a real Valkey Cluster. A checkpoint is where those skills are retrieved together weeks later (ADR-0012's amendment, "Alternatives"); repeating one of those labs in a fourth story would test one topic's mechanics again and leave the napkin untested.
3. **Container time is the module's biggest cost** (the README's first ruling). The three paper contracts took 3 minutes in all; availability's build contract took 672 s and failure's storm lab measured for 40 s a run. A checkpoint carries a main build, two fresh versions, four steps and an example, so a live part 1 or 2 would multiply that.
4. **Flake.** The live labs' checks sit in measured gaps (half a second on a switch, 40% on a hot node); a paper check has none.
5. **What keeps it honest anyway.** Part 2's failover seconds come from a real drill on real HAProxy, captured for this checkpoint, and a wished-for number is refused. Part 1's server capacity is a load test's result stated in the brief, as the capacity brief recommended (its 12.1: "a checkpoint can't wait on a load test, and measuring was proven here").

**If the critic wants one live part,** the cheapest honest one is spec part 2 run on the availability pair (`build-booking-switch`'s machinery) with this part's design: the learner sets the health checks so the switch fits the budget, and the check measures it. That adds about 11 minutes of CI per contract and the pair's flake margin; I would not.

## 7. The explain (20 minutes, opens once part 1 passes)

**Prompt.** "A start-up's plan for a food-delivery app: 'We expect a million users, so we've bought servers for a million requests a second. One big database in our favourite zone, because the cloud says it's 99.99%. Every call retries three times so nothing is ever lost. Orders are sharded by restaurant, so each restaurant's orders stay together. We'll promise 99.99% because every service we use promises at least that. If something gets slow, autoscaling will catch it.' In your own words, say what goes wrong with each sentence and what you would do instead, with a number where one helps. Then give two ways the three clouds differ that would change your design."

None of the sentences is one of the parts' answers: no story, element, number or purchase of Pagewell's appears in it.

**Rubric** (ids, required):

| Id | Req. | What a passing answer says |
| --- | --- | --- |
| `estimate-first` | yes | users are not requests a second: active users × requests each ÷ 86,400, times a peak factor; a million users is tens or hundreds of requests a second, not a million; every number carries its units and says whether it is a fact or an assumption; the bill's biggest line first |
| `capacity` | yes | servers = peak ÷ (measured capacity × a utilization limit), rounded up, with headroom for a lost zone (Z ÷ (Z − 1), rounded per zone); that capacity must already run, because autoscaling takes minutes and a failure takes seconds |
| `availability-maths` | yes | parts that are all needed multiply, so the whole is below its weakest; several 99.99% parts don't make 99.99%; a second copy helps only if it fails independently and its switch is counted |
| `single-point` | yes | one database in one zone is a single point of failure: a standby in another zone with a measured failover, and a quorum spread over three sites, not two |
| `retries` | yes | retries at every layer multiply (three tries at three layers is 27); retry in one place, idempotent requests only, with backoff and jitter and a budget, or a circuit breaker; backoff alone removes no load |
| `partition-key` | yes | a key with one busy value is a hot partition (a popular restaurant at lunch); rebalancing can't split one key; spread it (write sharding, a compound key) and check the key against the store's per-partition limit |
| `trade-offs` | no | where a stale read is fine and where it isn't; an idempotency key for a message delivered twice; a soft dependency left out of the sum; clocks don't order writes across machines |
| `clouds` | yes | two real differences from the topics' tables: for example, each cloud's per-partition limit (DynamoDB's 1,000 write units a partition, Cosmos DB's 10,000 RU/s and 20 GB a logical partition); single-VM against multi-zone SLAs; what each cloud's autoscaler waits before it acts |

**Model answer** (draft, about 330 words): "A million users is not a million requests a second. If a fifth of them open the app on a day and each makes 30 requests, that's 6 million a day, about 70 a second on average and perhaps 250 in the busiest hour. Servers come from a load test: one that answers 100 a second, kept at 70% busy, carries 70, so the peak needs 4; to lose any one of three zones, each zone runs 2, 6 in all, and they run before the failure, because autoscaling takes minutes. One database in one zone is a single point of failure: if the zone is up 99.9%, so at best is the app, 43 minutes a month. I'd add a standby in another zone and count its switches, and spread anything that votes over three zones, never two. Promising 99.99% because each part promises it is wrong: needed parts multiply, so five at 99.99% are 99.95%, and the whole is worse than its worst. Three retries at three layers is 27 calls for each failed one, the moment a service is struggling: retry in one place, only what is safe to repeat, with jittered backoff and a budget of about 10%, and a breaker that stops calling. Sharding by restaurant puts the busiest restaurant's lunchtime on one partition; a cloud's partition takes a fixed number of writes a second, and adding partitions can't split one key, so I'd spread its orders over several keys. The clouds differ: DynamoDB caps a partition at 1,000 writes a second and Cosmos DB a logical partition at 10,000 RU/s and 20 GB, and the single-VM promise differs from the multi-zone one on each cloud, so I'd read each on the day."

The writer checks each cloud number against the topics' verified facts on the day (partitioning's facts read 2026-12-12).

## 8. Fairness: what each part assumes, and the gaps

### 8.1 Every idea tested, and where it is taught and proven

| Idea in the checkpoint | Taught and proven in | Practised in that exact form? |
| --- | --- | --- |
| the sheet format from blank; givens, assumptions, sums with units; an answer at the learner's assumption | estimation (its build, from blank) | yes |
| peak from a factor; active, not registered | estimation (`request-rate`) | yes |
| storage with growth and copies; a conversion inside a sum | estimation (`storage-sizing`) | yes |
| bandwidth in bits | estimation (`bandwidth`) | yes |
| a bill from a price sheet, a free allowance, 730 hours, a word that differs | estimation (`cost-from-prices`, `est-data-out-bill`, the bikes build's "messages" against "reports") | yes |
| servers from capacity × limit, per zone with one lost, `ceil`, `max` (fresh version A) | capacity (`measured-capacity`, `failure-headroom`; its build uses `ceil`, its N+2 write uses `max`) | yes |
| a CDN's hit ratio between edge and servers (fresh version B) | caching (`hit-ratio-math`) | as an estimate, not on a sheet |
| series, a soft part left out, parallel against failover, seconds from a drill log, a money limit, `first` | availability (fill-in, write lab, build) | yes |
| a part bought in place of another (`replaces`) | availability's write lab (`lb-premium`) | yes |
| a review: one verdict an element, sound elements, a number beside a finding | fallacies (build), failure's, partitioning's, consistency's and degradation's review labs | yes |
| a retry storm: layers multiply; what answers it | failure (`retries`, its build and debug) | yes, but see gap 1 |
| a hot partition: one key over its share and its limit; rebalancing can't split it | partitioning (`spot-the-hot-partition`, `est-hot-share`, `mcq-rebalance-cannot`) | yes, but see gaps 1 and 3 |
| a single point of failure; its downtime from nines | availability (`typed-spof`, its debug's shared store), caching (a cache nobody planned to lose) | yes |
| four members over two sites lose their majority with either; a third site | consensus (`mcq-two-sites`, its debug's fault 2) | yes, but see gap 2 |
| stale reads that are fine (E10); fencing (E12); idempotency keys (E1, E8); a timeout from a percentile (E9); readiness that asks nothing shared (E11) | consistency, consensus, messaging, failure | yes, as sound elements only |

### 8.2 Gaps, by topic

1. **failure, partitioning (and fallacies): the `cure` line is new.** No topic's review lab asks for a cure word; their reasons are free text. The ideas are taught and proven (failure's build fixes a storm with a budget and one layer; partitioning's fixes a hot key; availability's adds a standby), but the format line is met first in the checkpoint. **Recommendation:** failure's `write-review-the-ticket-sale` and partitioning's `write-review-the-ticket-seller` each add `cure` lines with their own cure words (one line of format each, the same `design-check`), so the format is practised before it is proven. The alternative is to drop cures from the checkpoint, which leaves the debug "find" without "fix".
2. **consensus: the lock service's downtime is a composed sum.** Consensus teaches that two sites can't survive either's loss; availability teaches series and minutes from nines. Putting the two together (both zones in series for a quorum) is new in the checkpoint. **Recommendation:** add one estimate to consensus: "a store of four, two in each of two zones, each zone up 99.9%: minutes a 30-day month with no majority" (86.4), with the one-zone slip (43.2) as its mistake. Cheap, and it makes flaw-b fair beyond doubt.
3. **partitioning: the hot share's unit.** `est-hot-share` asks for the hot node's **share in %** (62.5), the checkpoint asks for **a multiple of an even share** (13.0 x), as partitioning's own review lab's sum does (`E1: [9, 2, ["x"]]`). Both are taught. **Recommendation:** partitioning's lesson says once that the two forms are the same thing (share ÷ even share), and its `est-hot-share` gains a variant asking the multiple.
4. **estimation and availability: two months.** `sheet-check` bills a month as 730 hours (30.4 days); `av-check` counts downtime in a 30-day month (43.2 minutes at 99.9%), and the checkpoint's single-point sum follows availability. A learner who carries 730 hours into part 3 gets 43.8 minutes, inside the 2% tolerance, so nobody is failed by it; but the module teaches two months. **Recommendation:** the module brief rules one convention for downtime (the clouds' SLAs use the billing month; availability's brief chose 30 days) and says the other in a sentence.
5. **caching: a hit ratio can't be an assumption on the sheet.** `sheet-check` matches an `assume` line to the reference's slot by its dimension alone, so two plain-number assumptions (a peak factor `x` and a hit ratio `%`) collide: the second is matched to the first's range and refused (tried: Skyline's sheet with `assume hit 90 %` beside `assume peak 2.5 x`, and a reference with both slots, gives "an assumption is outside what the brief's own words support"). Fresh version B gives the hit ratio as a fact for that reason. **Recommendation:** the shared checker matches an assumption to its slot by the line's name when two slots share a dimension (a few lines; not tried here).
6. **latency, time, degradation: not tested.** Their flaws (a chatty cross-region path, ordering by wall clock, an untested fallback) were offered as optional plants. `chatty` and `clock-order` are in the word list as distractors, with no element resting on them; nothing in the checkpoint needs those topics' ideas except to resist a wrong word. That is fair: the spec names three flaws. If the critic wants a fifth flaw, a cross-region call made once per item in a loop plants cheaply (the `chatty` word is already there).

## 9. Platform work, and the checkers' changes (exactly)

All three parts are plain labs on a plain base with `python3`, `sha256sum` and a `learner` user: the prototypes used `lab-base-tm` (268 MB). **Recommendation:** the three Module 5 checkers ship together in one plain base for the module's paper labs (the estimation brief's question 6), with these versions:

- **`sheet-check`:** the capacity brief's extended copy (`capacity/prototypes/sheet/sheet-check`), **unchanged**: `ceil`, `max`, `min`, `measured`, `agree`. Copied to `files/checkers/sheet-check`.
- **`av-check`:** the availability prototype (`availability/prototypes/av-check/av-check`) plus **`--quiet`** (`files/checkers/av-check`): `main` strips the flag, runs the part with standard output captured, and replaces any sentence but `ok` with one fixed sentence per part (`QUIET`: reads, sums, design, first, target). Exit codes and the reference's errors are unchanged. The availability prototype's own `test_av_check.py` gives the same 16 verdicts against the changed file (tried).
- **`design-check`:** the failure and partitioning briefs' copy of fal-check (words from `/etc/design-check/words`, identical in both), plus (`files/checkers/design-check`):
  1. a fourth line kind, `cure ELEMENT CURE`, its words from `/etc/design-check/cures` (`DESIGN_CHECK_CURES` overrides);
  2. a part `cures`: every element the reference lists under `"cures"` has one cure, from its list; no cure on an element that needs none;
  3. `complete` also refuses a cure on an element with no finding, and two cures on one element;
  4. `--only ELEMENT` limits `found`, `sums` and `cures` to one element (and `sums` and `cures` then skip the "nothing extra" test, which `nothing-extra` runs whole);
  5. the reference may hold `"cures": {"E3": [...]}`, checked like `"sums"`;
  6. the learner's sentences say "flaw" where they said "fallacy", and "design-check" where they said "fal-check" (the consistency brief asked for the noun to follow the lab; a word in a file would be the base's version).
  Against partitioning's fourteen cases and its reference, the changed checker gives the same verdict on all 90 (case, part) pairs; ten sentences differ only in those two words (tried).
- **`files/checkers/mkchecks.py`** writes each lab's `checks.yaml` from a small `spec.py`, inlining the reference on standard input and hashing the files the learner must leave alone, so a reference and its hashes can't drift from the files. **`files/checkers/contract.py`** stands in for `labcheck test` (checks as root in the learner's home, as `labcheck` runs them; a wrong answer is a `.sh` run as the learner or a file written as the learner's file).

**`sudo`:** each part's `checker-untouched` refuses the cheap replacement; the estimation brief's question 5 (drop `sudo` from plain bases that never need it) applies here too, since none of the three parts needs it.

## 10. Time and CI

**Learner minutes** (estimates from line counts against the topics' own labs, not a person timed; section "Not verified"): part 1, 60 (the bikes build's sheet is 35 lines at 50 minutes, this one 43); spec part 3, 45 (twelve elements, four numbers, four cures; the topics' review labs run 25 to 40 minutes for 10 to 12 elements without cures); spec part 2, 40 (availability's write lab is 30 minutes; this one adds a log to read and a soft part); explain 20; starting three plain labs and running their checks more than once, about 15. **180.**

**CI container time** (measured, one lab at a time, the owner's PC): part 1's contract 22 containers in 56 to 60 s; spec part 2's 21 in 33 to 41 s; spec part 3's 25 in 60 to 80 s (its per-flaw checks run the checker three times each). About **3 minutes** for the three proofs; the example, the four steps and the three fresh versions add about 1.5 more by the same arithmetic (3 s a container). To trim: drop part 1's `vm-word-kept`, `years-not-converted` and `a-day-billed-as-a-month` (each refused by `sums` alone, which `bytes-not-bits` already shows) and part 3's `app-retries-accused` and `member-key-accused` (both refused by `sound-not-accused` alone, as `accuse-everything` is).

**Image size:** the plain base's 268 MB, shared; each lab adds two or three small files.

## 11. Cost

None. No cloud account is touched; every price is made up and says so (`amounts: made-up` for any estimate a writer derives from these labs).

## 12. Open questions, each with a recommendation

1. **The spec's part order against the page's.** The review is the debug, which the page shows second. **Recommendation:** swap the spec's items 2 and 3 (an owner-visible docs change); the alternative, making the availability budget the debug ("someone's budget misses the target; fix it"), turns "design for the target" into a repair and leaves the review as a third build, which is worse for both.
2. **Cures in the debug** (gap 1). **Recommendation:** keep them, and add `cure` lines to failure's and partitioning's review labs before the checkpoint is written. Without cures the debug finds but never fixes, which ADR-0002's debug asks for.
3. **Give the count of flaws?** The prompt says four. **Recommendation:** keep it, as every debug prompt gives the number of faults; it makes the hidden single point (E7) a search rather than a guess, and `sound-not-accused` still refuses accusing everything.
4. **One story for three parts.** It reads as one day's work and leaks nothing between parts (section 12.1). The risk is a learner stuck on Pagewell in every part. **Recommendation:** keep it; each part's fresh version (and part 1's two) is in another story.
5. **Per-flaw checks can be mapped by trial.** A learner can toggle one verdict and see which `flaw-` check changes. **Recommendation:** accept it, as Checkpoint 4 did; the mapping gives no answer away, and the words and numbers still have to be right.
6. **Part 1's bill tolerates a wrong fleet.** `rounded-whole-fleet` (7 servers, not 9) passes `monthly-cost` at 12% low; `per-zone` and `servers` refuse it. **Recommendation:** keep 15% on the bill (the estimation brief's figure); a bill is not where a fleet is proven.
7. **Should part 1 ask for growth before dividing** (capacity's `plan-for-growth`)? It doesn't: growth is in the storage line only, to keep the sheet near 60 minutes. **Recommendation:** leave it; fresh version A or B can carry a growth factor if the cold review finds part 1 quick.
8. **`--quiet` on `first`.** `av-check first` is a self-check the learner can run, so the check's quiet sentence hides nothing. **Recommendation:** keep the flag for uniformity; no cost.
9. **The drill logs' provenance.** They were captured from a design prototype, not from a shipped lab. **Recommendation:** when `lab-base-ds` exists, recapture both with the shipped pair and the same settings, and keep the files under the lab's folder with a comment naming the settings and the date.

### 12.1 What one story must not leak (checked)

Part 1 never names an availability, a purchase or a flaw; part 2's sheet names no request rate, server count or partition; part 3's design names no peak rate, server count, storage, price or budget purchase (its 5,000 holds a second is a bestseller's launch hour, not part 1's 125 requests a second). The explain's story is not Pagewell's.

## Files (under `checkpoint/files/`)

- `checkers/`: `sheet-check`, `av-check` (with `--quiet`), `design-check` (with `cure`, `cures`, `--only`), `mkchecks.py`, `contract.py`.
- `part1/`: `brief.md`, `prices.md`, `ref.json`, `solution.est`, `spec.py`, `checks.yaml`, `Dockerfile`, `lab.json`, `make_wrong.py`, `wrong/` (19).
- `part2/`: `design.md`, `drill/probe.log`, `ref.json`, `solution.av`, `spec.py`, `checks.yaml`, `Dockerfile`, `lab.json`, `make_wrong.py`, `wrong/` (18).
- `part3/`: `design.md`, `words`, `cures`, `ref.json`, `solution.rev`, `spec.py`, `checks.yaml`, `Dockerfile`, `lab.json`, `make_wrong.py`, `wrong/` (22).
- `versions/`: `part1-homework/`, `part1-forecasts/`, `part2-homework/` (each a brief or design, its reference, its solution and three or four wrong answers).
- `support/`: `example/` (the solved sibling's brief, reference and sheet), `steps/` (four step sheets).
- `captured/`: `drill-1.log`, `drill-2.log` (real HAProxy failovers), `contract-part1.txt`, `contract-part2.txt`, `contract-part3.txt`.

## Not verified

- **No person has written any part from its prompt**, so the 60, 45 and 40 minutes are estimates from line counts and the topics' own labs. The cold review should time each.
- **Nothing ran under the real `tools/labcheck.py`** (it reads labs only from the repository) or on a GitHub runner. `contract.py` copies what `labcheck` does (checks as root in the learner's home, the restart trial), on Docker Desktop 29.10.1.
- **The fresh versions, the solved sibling and the steps were checked on the host's Python 3.12 only**, against the same checkers, not in containers, and their wrong answers are three or four each, not a full set. Their prompts are not drafted beyond their briefs and design sheets.
- **The steps' hints and the example's step notes are not written**; the step sheets only show what each leaves out.
- **The explain's model answer has not been graded** against its rubric by the AI grader, and its cloud numbers (DynamoDB's and Cosmos DB's partition limits) are taken from the partitioning brief's facts (read 2026-12-12), not read again today.
- **The drill logs** come from the availability brief's pair prototype, not from the shipped `lab-base-ds`, and the drill script's own "marked down after" line failed (the container has no `bc`); the probe's log, which is what the part uses, was unaffected (85 and 90 failed requests, 8.5 and 9.0 seconds).
- **`av-check --quiet`** was tried on every wrong budget here and the availability prototype's 16 cases without the flag; it was not tried on availability's own debug, which asked for it.
- **That `compound-key` is an acceptable cure for E3** and `make-it-soft` for E6 is my judgement from the partitioning and degradation briefs' section 1, not checked against their lessons, which are not written.
