# Writing brief: `csa.ds.availability` (topic 53), Availability math

Design only; nothing here is in the repository. Sources were read on 2026-12-12 and each fact carries its URL. Lab mechanics marked **tried** ran on 2026-12-12 in Docker Desktop (engine 29.10.1, kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in privileged systemd containers `FROM lab-base-net` started as `labcheck` starts them (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`), or in a plain container `FROM lab-base-tm`. Every container and image made (`m5proto-avail-*`) was removed afterwards. Prototype files are beside this brief under `prototypes/`:

| Path | What |
| --- | --- |
| `prototypes/pair/` | the redundant pair behind HAProxy: `Dockerfile`, `topology`, `machines/lb/haproxy/haproxy.cfg`, `shop-app` (a copy of `csa.net.load-balancing`'s `shop-web`), `avprobe` (the probe), `experiment.sh` (the measurements) |
| `prototypes/av-check/` | `av-check`, the budget checker (Python 3.12, standard library), its two reference budgets, a reference, `test_av_check.py` (16 cases) and the plain lab's `Dockerfile` |
| `prototypes/build/` | the build lab's contract by hand: `avlab.sh` (check helpers), `checks.sh` (the nine checks), `solution.sh`, `wrong/*.sh` (seven), `contract.sh` (pristine, solution, restart, wrong fixes) |
| `prototypes/estimates.py`, `prototypes/budgets.py` | every estimate in this brief worked out in exact fractions, three sets of numbers each; the budget labs' numbers |
| `prototypes/captured/` | real output: `pair-experiments-1.txt`, `pair-experiments-2.txt`, `build-contract-1.txt`, `estimates.txt`, `budgets.txt`, and two whole probe logs of a hung active server (`probe-hung-inter2-fall3.log`: 106 failed; `probe-hung-inter1-fall2.log`: 31 failed) |

## 1. What the learner will be able to do

1. Turn an availability into allowed downtime and back, for a day, a 30-day month and a year, in their head for the common nines; and work out a measured availability from minutes of outage or from counted requests.
2. Tell an **SLA** (a contract that pays a credit) from an **SLO** (a team's own target) from **measured availability**, read what an SLA counts as downtime, and say what each of the three clouds promises for a single VM, VMs across zones, a load balancer, object storage, a managed database and DNS.
3. Work out the availability of parts **in series** (every one needed): the composite SLA of five dependent services, a chain of twenty, and what each part must reach for the whole to meet a target.
4. Work out the availability of parts **in parallel** (any one is enough), say what that sum assumes (independent failures, a switch that costs nothing and never fails), and correct it when the assumption is false: a shared zone, a shared balancer, two of three needed.
5. Put the **failover** into the number: failures a year times the seconds each switch leaves nobody served (detect, switch, reconnect); predict those seconds from a balancer's health-check settings, measure them on a real pair, and say why a hung server costs more than a dead one.
6. Say **which part to replace first** and prove it with numbers: the part whose failures cost the whole the most, what replacing it or doubling it gains, and what each minute gained costs. Write the whole argument as an **availability budget** a checker can prove.

**The six-month core**, which the review pool is built around:

- Three nines is 43 minutes a month and under 9 hours a year. Each extra nine divides by ten: 99.99% is 4.3 minutes a month, 52.6 minutes a year; 99.999% is 26 seconds a month, 5.3 minutes a year.
- In series, multiply the availabilities; on a napkin, add the gaps. Five services at 99.99, 99.95, 99.9, 99.9 and 99.5 make 99.24%, worse than the worst of them.
- In parallel, multiply the gaps: two at 99% make 99.99%, **if** they fail independently and something switches between them for free. What they share (a zone, a balancer, a deploy, a bug) is in series with the pair.
- A failover is not free: switches a year × seconds a switch. The seconds are detection plus the switch plus clients finding their way back, and detection is the balancer's `fall × (inter + timeout)` for a server that hangs.
- An SLA is a price list for failure, not a forecast: it says what counts (whole minutes with **everything** failing, or an error rate over five minutes or an hour) and pays a credit of 10% to 100% of that service's bill, if you claim it.
- Replace first the part whose gap is the biggest share of the total. Doubling a part helps only as far as the thing in front of the pair allows.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.estimation]` (topic 50). The module's order then reaches this topic after latency and concurrency, but nothing here needs either. Through Checkpoint 4 and Module 3's chain the learner has `csa.net.load-balancing`, which this topic's labs stand on.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.net.load-balancing` | HAProxy from an empty file: `server … check`, `option httpchk GET /livez`, `inter`, `fall`, `rise`, `timeout check`, the sums "out after about `fall × inter` for a refused server, `fall × (inter + timeout)` for a hung one", reading `show stat` through the socket, `reload` against `restart`, **N+1**, **fail open**, **health check**, **hysteresis** (its glossary). Its lesson never uses `backup`, `option redispatch` or `retries` (searched 2026-12-12): **this topic introduces all three**, in the worked example. |
| `csa.net.layers` | the network labs' machines, `on MACHINE`, `name@machine` services. |
| `csa.net.dns` | TTLs, for one sentence on DNS failover (clients keep the old answer for the TTL). |
| `csa.linux.services`, `csa.linux.shell` | `systemctl`, `journalctl`, signals (`SIGSTOP` and `SIGCONT` were met in `csa.linux.processes`; the worked example says again what they do), `awk` and `grep -c` over a log. |
| `csa.ds.estimation` (topic 50) | percentages as fractions, minutes in a day (1,440), a month (43,200) and a year (525,600), seconds in a year (31,536,000, "about 31.5 million"). **This topic needs topic 50 to own those four numbers.** If it doesn't, the lesson's first table carries them. |

**Terms this topic defines itself** (its `glossary.yaml`): availability; nines; downtime budget (not "error budget", which is topic 162's); hard dependency and soft dependency; in series; in parallel; composite availability (alias: composite SLA); redundancy; failover; active-passive; active-active; standby; single point of failure (alias: SPOF); independent failures; correlated failure (alias: common-mode failure); failure domain; MTBF (alias: mean time between failures); mean time to recover; SLO (alias: service-level objective); service credit; availability budget.

**Terms it needs that another topic owns, and where the first cut is wrong:**

| Term | Owner | Note |
| --- | --- | --- |
| SLA | `csa.sec.vulnerabilities`' glossary already has it ("a promised level of service"), so this topic can't define it again. | The lesson explains the availability kind in its own words and the glossary adds **service credit** and **SLO** only. |
| MTTR | `csa.sec.vulnerabilities` has `MTTR` with the alias "mean time to remediate". | Here the glossary term is the phrase **mean time to recover**, with no `MTTR` alias; the lesson says once that the letters are shared. |
| SLI, error budget, burn rate | `csa.ops.slos` (topic 162, Module 15) | One sentence each, no glossary entry. |
| What an SLA's fine print excludes, claiming a credit, per-service SLA reading | `csa.cloud.slas` (topic 96, Module 8), whose line also says "compute the composite SLA of dependent services" | **Overlap.** Recommendation in section 12: this topic owns the sum, topic 96 owns the reading and practises the sum on real architectures. |
| RTO, RPO, recovery strategies (pilot light, warm standby) | `csa.rel.dr` (Module 22) | One sentence: RTO is the promise, a failover's seconds are what you measured. |
| health check, liveness, deep check, fail open | `csa.net.load-balancing` (taught), `csa.ds.failure` (topic 62, designs them) | Used, never re-taught. |
| region, availability zone | Module 8 (no glossary entry exists yet; `csa.net.ipsec`'s lesson explains a zone in a bracket) | One sentence each here; this topic's glossary takes **failure domain** only. |
| retry, timeout, retry storm | `csa.ds.failure` (62) | The worked example shows one retry setting (`option redispatch`) turning a dead server's cost to zero, and says topic 62 owns when retries hurt. |
| quorum, split brain, data lost in a failover | `csa.ds.consensus` (57), `csa.ds.replication` (56) | The lesson says a database's switch also risks data and points there; "two of three" appears here only as a capacity sum. |
| utilization, headroom | `csa.ds.capacity` (64) | "Two of three must carry the load" is given as a fact of the question. |

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `downtime-from-nines` | Availability as up time over total time; nines; allowed downtime in a day, a 30-day month and a year, and the reverse; measured availability from minutes of outage and from counted requests; a downtime budget spent and left. **A calculation skill: five estimates.** |
| `read-an-sla` | SLA, SLO and measured availability; what an SLA counts as downtime (all requests failing for a whole minute, or an error rate over five minutes or an hour); credits and their limits; the three clouds' numbers for six core services and how single-instance and multi-zone promises differ. |
| `series` | Hard dependencies multiply; adding the gaps as the napkin method; five services; a chain of N; a share of the budget for each part; soft dependencies leave the sum. **A calculation skill: five estimates.** |
| `redundancy` | Any-one-is-enough: multiply the gaps; independence and what breaks it (a shared zone, balancer, deploy); the switch in series; two of three; a cloud's zones as failure domains. **A calculation skill: five estimates.** |
| `failover-cost` | MTBF and time to recover; switches a year × seconds a switch; detection from health-check settings; hung against dead; active-passive against active-active; measuring a switch with a probe and reading its log; whole outages against half outages. **A calculation skill: five estimates, and a doing skill (the pair labs).** |
| `replace-first` | The part whose failures cost the whole most; what a better part or a second copy gains; cost per minute gained; writing an availability budget that a checker proves. **A calculation skill: four estimates, and a doing skill (the budget labs).** |

Six skills. Each is practised before a proof asks for it (section 7.9) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in three parts of about 30 minutes, cut at the questions. The lesson stands on its own text. `resources[0]` (section 6) is a 1,140-word section of Google Cloud's reliability guide, CC BY 4.0, copied into the page after the lesson as a second voice on series and redundancy. The learner may use a calculator; the lesson says so once (ADR-0024).

**`<Puzzle>` (draft, 46 words; the answer 76):**

> question="To take an order, an online shop needs five services, all working. Four are up at least 99.9% of the time and one 99.5%. Is the shop up 99.5% of the time, more, or less? And how many hours a month may it be down?"
>
> Less. The services mostly fail at different times, so their downtimes add up. With promises of 99.99%, 99.95%, 99.9%, 99.9% and 99.5%, the gaps are 0.01 + 0.05 + 0.1 + 0.1 + 0.5 = 0.76%, so the shop is up about 99.24% of the time: around five and a half hours down in a 30-day month, while every provider keeps its promise.

(Exact: 99.2415%, 327.7 minutes; `prototypes/captured/estimates.txt`, `est-five-services`.)

### Part 1: Nines, and what a promise is worth

1. **Availability is a fraction of time.** Up time over total time. Picture a shop's opening hours: a shop that is shut one day in a hundred is "99% open". The **nines** are shorthand: 99.9% is "three nines". The table every architect knows by heart, with a 30-day month (43,200 minutes) and a 365-day year (525,600 minutes) as the convention every item uses:

   | Availability | A day | A 30-day month | A year |
   | --- | --- | --- | --- |
   | 99% | 14.4 min | 7.2 h | 3.65 days |
   | 99.5% | 7.2 min | 3.6 h | 1.83 days |
   | 99.9% | 1.44 min | 43.2 min | 8.76 h |
   | 99.95% | 43.2 s | 21.6 min | 4.38 h |
   | 99.99% | 8.64 s | 4.32 min | 52.56 min |
   | 99.999% | 0.86 s | 25.9 s | 5.26 min |

   The habit to build: one more nine divides the downtime by ten, and 99.9% a month is 43 minutes. Everything else is found from those two. `<Check item="est-minutes-in-a-month" />`
2. **Two ways to measure it.** By the clock: minutes down over minutes in the month. By the count: requests answered over requests sent, which is how a probe and most SLAs for storage measure. They disagree, and the lab shows it: when one of two servers in rotation hangs, half the requests fail for 11 seconds, so by the clock the service was "never down" and by the count it lost 55 requests of 300 (measured, section 5 fact L6). An availability number means nothing until you know which of the two it is and over what period. `<Check item="est-probe-availability" />`
3. **SLA, SLO, measured.** Three numbers people mix up. **Measured availability** is what happened. An **SLO** is the target a team sets itself, usually stricter than anything it promises. An **SLA** is a contract: below the stated percentage, the provider owes a **service credit**, a discount on that service's next bill (10%, 25 or 30%, then 50 or 100%), and usually only if you ask within a deadline. The picture: an SLA is a late-delivery refund policy, not a delivery time. A provider can miss it; a credit of 10% of one service's bill does not pay for your lost afternoon. So an SLA percentage is the number to *start* the arithmetic with, because nothing better is published, and never the forecast. One sentence each, pointing ahead: an SLI is the measurement an SLO is checked against, and an error budget is the downtime an SLO leaves (Module 15).
4. **What counts as "down" (where the clouds differ).** The table of section 5 (facts C1 to C18), cut to one row a service and one column a cloud, then the three ways "downtime" is defined, each with its consequence:
   - **Whole minutes with everything failing.** A minute counts only if *all* connection attempts fail for the whole minute (AWS RDS, Azure SQL Database, Azure Load Balancer, Google Compute Engine, Cloud SQL, Cloud DNS). An outage of 50 seconds, or a minute in which one request in ten gets through, costs the provider nothing. The lab's 11-second failover would not count once.
   - **An error rate, averaged.** Storage is measured by the share of requests that fail, per five minutes (S3, Cloud Storage) or per hour (Azure Storage), averaged over the month. Azure counts a request as failed when it takes too long; AWS and Google count server errors.
   - **Only for the redundant shape.** The high numbers are for the redundant deployment only: AWS's 99.99% for EC2 needs instances in two or more zones and counts a minute only when *all* of them are unreachable; a single instance gets 99.5% (AWS), 99.9% (Google; Azure with premium disks). Cloud SQL has no SLA at all for a single-zone instance.

   `<Check item="mcq-what-counts-as-down" />`

### Part 2: Series, parallel, and what each assumes

5. **In series: every part is needed, so multiply.** A **hard dependency** is a part without which the request fails. If the web tier is up 99.95% of the time and the database 99.9%, and they fail independently, both are up 0.9995 × 0.999 = 99.85% of the time. The picture: a string of fairy lights wired the old way, where one dead bulb darkens the string. Two results to keep: the whole is always worse than its worst part, and the napkin method is to **add the gaps** (0.05 + 0.1 = 0.15, so 99.85%), which is right to within a hair whenever the gaps are small (the hair is the product of the gaps, the time both are down at once, counted twice). The five-service shop of the puzzle, worked both ways. A chain of twenty services at 99.9% each is 98.02%: microservices in a row spend nines fast. A **soft dependency** (the recommendations panel) is one the page can do without, and it leaves the sum; making a hard dependency soft is the cheapest nine there is (topic 63). `<Check item="est-two-in-series" />`
6. **`<Story>`: Amazon S3 in Northern Virginia, 28 February 2017** (source below; placed here, after series).
7. **In parallel: any one is enough, so multiply the gaps.** Two servers at 99%, either able to do the work: both are down 0.01 × 0.01 = 0.0001 of the time, so the pair is up 99.99%. The picture: a car with a spare wheel. Three assumptions hide in that sum, and the rest of the part is about each:
   - **The failures are independent.** True for two disks dying of age; false for two servers in one rack, one zone, one deploy pipeline or one bug. Whatever both copies share is a **single point of failure** in series with the pair: two 99.9% servers in a zone that is up 99.5% make 0.995 × 0.999999 = 99.4999%, not 99.9999%. A **correlated failure** takes out both at once; a **failure domain** is the set of things one event can take out. This is why the clouds sell zones: separate buildings, power and cooling, so two zones are close to independent. Google's own guide says the same and caps the claim: two 99.9% resources are "theoretically" 99.9999%, but expect no more than the location's design target, 99.9% in one zone, 99.99% across zones, 99.999% across regions (fact G1).
   - **Something switches between them, and it is in series.** The balancer in front of the pair has its own availability: 0.9999 × 0.999999 = 99.9899%. A pair is never better than what chooses between its halves.
   - **Switching is instant.** It never is; Part 3.

   `<Check item="est-two-in-parallel" />` `<Check item="mcq-what-the-pair-shares" />`
8. **Needing more than one.** If three servers each carry half the load, two must be up. The chance that at least two of three are up is 3a²(1 − a) + a³: at 99% each, 99.9702%, a hundred times worse than "any one of three" (99.9999%). Redundancy counts only the copies you can lose (`csa.net.load-balancing`'s N+1).

### Part 3: Failover, and what to fix first

9. **Availability from failures and repairs.** If a part runs on average for a time between failures (**MTBF**) and takes a **mean time to recover**, its availability is MTBF ÷ (MTBF + recovery): 720 hours and 2 hours give 99.72%. Two levers follow: fail less often, or recover faster. For most systems the second is far cheaper, and it is what a standby buys.
10. **A failover has a price: switches × seconds.** An **active-passive** pair has one server working and a **standby** that takes over. Each takeover leaves nobody served for a while: the time to **detect** the failure, the time to **switch** (promote a database, move an address), and the time for clients to **reconnect** (a DNS TTL, a connection pool). In a year that is switches × seconds, taken straight off the pair's availability:

    pair = 1 − (both down at once) − switches a year × seconds a switch ÷ 31,536,000

    Six switches of 90 seconds cost 9 minutes a year: more than the whole budget of five nines, and seventeen times the "both down" term for two 99.9% servers (half a minute a year). For a redundant pair, **the switch is usually the number**. The formula's assumptions, said plainly: failures are independent, the standby is healthy when needed (nobody finds out until the day), and the two small terms are added, which is exact enough while both are small.
11. **Where the seconds come from, on a real balancer.** HAProxy checks a server every `inter`, waits `timeout check` for each answer, and gives up after `fall` failures in a row. A server that **hangs** (accepts the connection, never answers) is out after up to `fall × (inter + timeout)`; one that is **dead** (refuses) after about `fall × inter`. Measured in this topic's lab (facts L1 to L7): with `inter 2s fall 3` a hung active server left the office unserved for 11.0 seconds; with `inter 1s fall 2` and `timeout check 1s`, 3.0 to 3.4 seconds; a stopped one, 5.0 seconds. At one switch a day, that is 67 minutes a year against 18. Why not `fall 1` and a tenth of a second? Because a server that fails one check in four is then switched away every few seconds (measured: it flapped), and for a database every switch risks data (topic 56). Two more results from the same lab: an **active-active** pair with a hung server has no outage by the clock and fails half its requests for those 11 seconds; and with a dead server and `option redispatch`, HAProxy quietly retried every refused request on the other server and the office saw **no failures at all**. The same redundancy cost 110 requests, 55, or none, depending on how the failure looked and how the switch was built. `<Check item="est-switch-minutes" />`
12. **Which to replace first.** In a series, each part's gap is its share of the downtime: the 99.5% payment provider is 0.5 of the shop's 0.76, two thirds of all of it, so nothing else is worth touching first. Replacing it with a 99.95% one lifts the shop from 99.24% to 99.69%; upgrading DNS from 99.99% to 99.999% would give back a fiftieth as much. Three ways to improve a part, in the order to try them: make it a soft dependency, buy a better one, add a second and pay for the switch. Then the money: price ÷ minutes gained. The general test, which the budget checker applies: the part to fix first is the one that would lift the whole the most if it never failed; a part inside a redundant group rarely is, however low its own number. `<Check item="est-biggest-share" />`
13. **The availability budget.** The format of section 7.1 in six lines, with one worked example: the puzzle's shop written as a budget and `av-check sums` saying `ok`. "A budget is the napkin, kept": each line is a part or a group, each group carries the number you worked out, and anyone can check it.

**`<Story>` (draft facts; the writer reads the source again and writes at most 200 words):**

- `title="Amazon S3 in Northern Virginia, 2017"`, `source="https://aws.amazon.com/message/41926/"`, `sourceTitle` as the page's own title (the fetch gave the content, not the title tag; the writer copies it from the page), `license="linked, not copied"`.
- **Read on 2026-12-12** (AWS's own summary). At 9:37 AM PST on 28 February 2017 an engineer following a playbook to debug S3's billing system ran a command to remove a few servers, and "one of the inputs to the command was entered incorrectly and a larger set of servers was removed than intended". Those servers also supported S3's index subsystem (the location of every object, needed for every GET, LIST, PUT and DELETE) and its placement subsystem (needed for PUT). Both had to restart fully, which had not been done in the larger regions for years and took longer than expected. Reads began to work at 12:26 PM and fully by 1:18 PM; writes by 1:54 PM. Other AWS services in the region that needed S3 failed with it (the S3 console, new EC2 instance launches, EBS volumes restored from snapshots, Lambda). AWS could not update its own Service Health Dashboard until 11:37 AM, because the dashboard's admin console depended on S3. Fixes: the tool removes capacity more slowly and refuses to go below a minimum; the index subsystem is being split into cells; the dashboard console runs across regions.
- **In this topic's terms:** 257 minutes (worked out, not in the source). S3's SLA credits below 99.9% a month, about 40 minutes in February, so one morning spent six months of that allowance; and everything with a hard dependency on S3 in that region, the status page included, was in series behind it and went down for the same hours whatever its own number said.

**`<Check>` items placed (eight):** `est-minutes-in-a-month`, `est-probe-availability`, `mcq-what-counts-as-down`, `est-two-in-series`, `est-two-in-parallel`, `mcq-what-the-pair-shares`, `est-switch-minutes`, `est-biggest-share`.

**`<Figure>` ideas (both new; `web/src/figures` has nothing on availability, read 2026-12-12):**

1. `series-and-parallel` (a drawing), after idea 7. Left: three boxes in a row (99.95, 99.9, 99.99) with "all needed: multiply → 99.84%". Right: two boxes one above the other (99% and 99%) behind a small box (the balancer, 99.99%) with "either will do: multiply the gaps → 99.99%, then × the balancer". Alt (draft): "Two drawings. Three boxes in a row joined by one line, labelled all needed, 99.95% times 99.9% times 99.99% is 99.84%. Then one small box, a balancer, feeding two boxes stacked one above the other, labelled either will do, both down 0.01 times 0.01 of the time, 99.99% together, times the balancer's 99.99%."
2. `downtime-explorer` ("to try"), after idea 10. Sliders: one server's availability (99 to 99.99), switches a year (0 to 365), seconds a switch (0 to 120); shows three bars of minutes down a year: one server alone, a pair with a free switch, the pair as set. Its sums go in `web/src/figures/availability.ts` with tests, as `growth.ts` and `subnet.ts` do, and it opens on the lesson's numbers (99.9, 6 switches, 90 s). The point a learner finds by dragging: past a few switches a year, the third bar is all switch.

**Recap (bullets, draft):** the six-month core of section 1, plus "say which measurement and which period before you quote a number" and "a standby nobody has tested is a parallel sum on paper only".

## 5. Verified facts

All read or measured on 2026-12-12. An SLA page is a contract that changes without notice: section 12 lists the day-of-writing re-reads.

### 5.1 Formulas, each derived or cited, each worked once in exact arithmetic

| # | Formula | Where it comes from | Worked example (exact) |
| --- | --- | --- | --- |
| F1 | availability = time available for use ÷ total time; or successful requests ÷ valid requests | AWS, Reliability Pillar, "Availability": "Availability is the percentage of time that a workload is available for use"; requests form "often measured for one-minute or five-minute periods". https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/availability.html | 45 minutes down in a 30-day month: 1 − 45 ÷ 43,200 = 99.8958%. 34 of 600 requests failed: 566 ÷ 600 = 94.33%. |
| F2 | allowed downtime = (1 − A) × period | F1 rearranged. Checked against two published tables: AWS's (99.9% "8 hours 45 minutes" a year, 99.99% "52 minutes", 99.999% "5 minutes"; same page) and Microsoft's (99.9%: 43.20 minutes a month, 8.76 hours a year; 99.99%: 4.32 minutes, 52.56 minutes; 99.999%: 25.90 seconds, 5.26 minutes). https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics | 99.95% over 30 days: 0.0005 × 43,200 = 21.6 minutes. 99.9% over 365 days: 0.001 × 8,760 = 8.76 hours. |
| F3 | series: A = a₁ × a₂ × … × aₙ | Derived: if the parts fail independently, the chance all are up at a moment is the product of each one's chance. Cited: AWS, same page, "the invoking system's availability is the product of the dependent systems' availabilities … 99.99% × 99.99% × 99.99% = 99.97%"; Google, "tier1_availability * tier2_availability * tierN_availability … approximately 99.7% (0.999 x 0.999 x 0.999)". https://docs.cloud.google.com/architecture/infra-reliability-guide/building-blocks | 99.99 × 99.95 × 99.9 × 99.9 × 99.5 = 99.241524%. AWS's example exactly: 99.970003%. |
| F4 | series on a napkin: gap ≈ sum of the gaps | Derived: 1 − (1 − g₁)(1 − g₂) = g₁ + g₂ − g₁g₂; the error is the product of the gaps, always in the safe direction (the sum overstates downtime). | Gaps 0.01 + 0.05 + 0.1 + 0.1 + 0.5 = 0.76, so 99.24%: off by 0.0015 points. For twenty parts at 99.9%: the sum says 98.0%, the product 98.0189%. |
| F5 | parallel, any one enough: A = 1 − (1 − a₁)(1 − a₂)… | Derived: the group is down only when every member is down; independent chances multiply. Cited: AWS, same page, "100% minus the product of the component failure rates … 99.9999% = 100% − (0.1%×0.1%)"; Google: "the probability that both resources fail at the same time is 0.0001% (0.1% x 0.1%) … a *theoretical* availability of 99.9999%". | 99% and 99%: 1 − 0.01 × 0.01 = 99.99%. 99.9% and 99%: 99.999%. |
| F6 | at least two of three up: A = 3a²(1 − a) + a³ | Derived: exactly two up (three ways to choose the one that is down) plus all three up. Not cited; plain probability. | a = 0.99: 3 × 0.9801 × 0.01 + 0.970299 = 99.9702%. |
| F7 | A = MTBF ÷ (MTBF + time to recover) | Cited: AWS, same page, the formula as an image and "if the MTBF is 150 days and the MTTR is 1 hour, the availability estimate is 99.97%". | 150 days is 3,600 hours: 3,600 ÷ 3,601 = 99.9722%. 720 h and 2 h: 720 ÷ 722 = 99.7230%. |
| F8 | active-passive pair: A = 1 − (1 − a)(1 − b) − N × s ÷ 31,536,000, with N switches a year of s seconds each | **Derived here, not cited.** Over a year the pair is unavailable (i) when both are down, F5, and (ii) for s seconds at each of N switches. Both are small, so they are added (F4's argument: the overlap is their product). It assumes the standby is healthy at every switch. | a = b = 99.9%, N = 6, s = 90: 1 − 0.000001 − 540 ÷ 31,536,000 = 99.998188%. N = 365, s = 4: 99.995270%. |
| F9 | HAProxy takes a hung server out after at most `fall × (inter + timeout check)`, a refused one after about `fall × inter` | `csa.net.load-balancing`'s facts (HAProxy 2.8 configuration manual, read 2026-11-12 by that topic; the net base's README repeats it as measured) and this topic's own measurements, facts L1 to L4. https://docs.haproxy.org/2.8/configuration.html | `inter 2s fall 3`, no `timeout check` (so each check waits `inter`): 3 × (2 + 2) = 12 s at most; measured 11.0 to 11.9. `inter 1s fall 2`, `timeout check 1s`: 4 s at most; measured 3.0 to 3.6. |
| F10 | the part to replace first: the one whose being perfect would raise the whole the most | **This course's own definition,** chosen because it is computable for any tree of series and parallel groups, and in a plain series it reduces to "the lowest number". `av-check first` implements it. | The shop: making `pay` (99.5%) perfect lifts 99.2415% to 99.7402%; making `dns` perfect lifts it by 0.0099. |

**Where sources disagree.** (a) AWS's table says 99.9% is "8 hours 45 minutes" a year and 99.95% "4 hours 22 minutes"; exact arithmetic gives 8 h 45.6 min and 4 h 22.8 min, and Microsoft's table says 8.76 and 4.38 hours. Items use exact arithmetic on a **365-day year and a 30-day month**, state both in the prompt, and take a tolerance wide enough for a 365.25-day year (0.07%). (b) AWS rounds 99.99%³ to 99.97%; the exact value is 99.970003. Items never sit on such an edge: every mistake clears the tolerance (section 7).

### 5.2 The three clouds' published SLAs, read on their own pages on 2026-12-12

"Credit below" is the percentage under which the first service credit is owed.

| # | Service | Credit below | What counts as down (the page's words, shortened) | Page and its own date |
| --- | --- | --- | --- | --- |
| C1 | **AWS EC2**, instances in two or more zones of a region | 99.99% | a minute counts when "all of your running instances deployed in two or more AZs in the same AWS region" have no external connectivity at the same time | https://aws.amazon.com/compute/sla/ (updated May 25, 2022) |
| C2 | AWS EC2, a single instance | 99.5% | "your Single EC2 Instance has no external connectivity"; no charge for an instance unavailable "more than six minutes of a clockhour" | same |
| C3 | **AWS Elastic Load Balancing** | 99.99% enabled in two or more zones; 99.9% in one | the balancer "has at least one Healthy Target", "has no external connectivity and all attempts to connect … are unsuccessful"; by the minute | https://aws.amazon.com/elasticloadbalancing/sla/ (updated November 25, 2026) |
| C4 | **Amazon S3** Standard | 99.9% (99.0% for Standard-IA, One Zone-IA, Intelligent-Tiering, Glacier Instant Retrieval) | an error rate: server errors (`InternalError`, `ServiceUnavailable`) ÷ requests "during the applicable 5-minute interval"; the month's figure is 100% minus the average of those; an interval with no requests counts as 0% errors | https://aws.amazon.com/s3/sla/ (updated November 28, 2023) |
| C5 | **Amazon RDS** | 99.95% Multi-AZ; 99.5% single instance | "all connection requests to the applicable running" instance "fail during a 1 minute interval" | https://aws.amazon.com/rds/sla/ (updated January 22, 2024) |
| C6 | **Amazon Route 53**, a hosted zone | 100% | a minute counts when "all four virtual name servers assigned to the Hosted Zone fail to respond to all DNS queries"; excluded if you weren't using all four; the API and console aren't covered | https://aws.amazon.com/route53/sla/ (updated April 16, 2025) |
| C7 | **Azure Virtual Machines**, two or more across two or more availability zones | 99.99% | minutes with "no Virtual Machine Connectivity in the region" | *Service Level Agreement for Microsoft Online Services*, December 1, 2026, section "Virtual Machines"; the document is a download from https://www.microsoft.com/licensing/docs/view/Service-Level-Agreements-SLA-for-Online-Services |
| C8 | Azure VMs, two or more in an availability set | 99.95% | minutes with no connectivity | same |
| C9 | Azure VM, a single instance | 99.9% with Premium SSD, Premium SSD v2 or Ultra disks for every disk; 99.5% with Standard SSD; 95% with Standard HDD | minutes in which the VM had no connectivity; "the lowest SLA of all the disks on the Virtual Machine will apply" | same |
| C10 | **Azure Load Balancer** (Standard) | 99.99% | a minute counts "if all Healthy Virtual Machines have no Connectivity through the Load Balanced Endpoint"; needs two or more healthy VMs; SNAT port exhaustion excluded; "No SLA is provided for Basic Load Balancer" | same, "Azure Load Balancer" |
| C11 | **Azure Storage**, hot tier | 99.9% for reads and writes; 99.99% for reads from RA-GRS and RA-GZRS accounts, if you retry against the secondary region | an error rate per **one hour**, averaged over the month; a transaction fails when it isn't "completed within the Maximum Processing Time" (2 seconds for most single operations, 2 seconds per MB for blob reads and writes) | same, "Storage Accounts" |
| C12 | **Azure SQL Database** | 99.995% zone redundant (General Purpose, Business Critical, Premium, Hyperscale); 99.99% otherwise | a minute counts "if all continuous attempts by Customer to establish a connection to the Database within the minute fail" | same, "Azure SQL Database" |
| C13 | **Azure DNS**, a zone | 100% | a minute counts if no response arrives "within two seconds to a valid DNS Request", asked of "all name servers associated with the DNS Zone", retrying "for at least 60 consecutive seconds" | same, "Azure DNS" |
| C14 | **Google Compute Engine**, instances in two or more zones of a region | 99.99% (Premium network tier; 99.9% Standard tier) | "loss of external connectivity or persistent disk access for … all applicable running instances"; a downtime period is "one or more consecutive minutes"; "intermittent Downtime for a period of less than one minute will not count" | https://cloud.google.com/compute/sla (last modified October 14, 2026) |
| C15 | Google Compute Engine, a single instance | 99.9% (99.95% memory-optimised family) | the same, for that instance | same |
| C16 | **Google Cloud Load Balancing** | 99.99% (Premium tier; 99.9% Standard) | "loss of external connectivity (via the external IP addresses associated with load balancing forwarding rules with all Healthy Backend Instances) due to the failure of Google's systems" | same page (the load-balancing SLA address serves the Compute Engine SLA) |
| C17 | **Google Cloud Storage**, Standard class | 99.95% multi-region or dual-region; 99.9% regional; 99.0% for Nearline, Coldline and Archive in one region | "100%, minus the average of Error Rates measured over each five minute period"; an error is a response "with an HTTP Status in the 500 range"; repeated requests count only if they back off (1 second, doubling to 32) | https://cloud.google.com/storage/sla (last modified October 14, 2026) |
| C18 | **Google Cloud SQL** | 99.99% Enterprise Plus with high availability; 99.95% Enterprise with high availability; **none** for a single-zone or shared-core instance | "all Valid Requests to a Cloud SQL Instance with high availability fail" for "one consecutive minute"; scheduled maintenance doesn't count for Enterprise edition | https://cloud.google.com/sql/sla (last modified September 10, 2025) |
| C19 | **Google Cloud DNS** | 100% | "Inability to serve responses from all of the Authoritative Name Servers" for "60 consecutive seconds" | https://cloud.google.com/dns/sla (last modified January 9, 2020) |

**Credits** (same pages). AWS: 10%, then 25% (S3, RDS) or 30% (EC2, ELB), then 100% below 95%; Route 53's steps are 10% below 100%, 25% below 99.99% and 100% below 99.95%. Azure: 10%, 25% below 99%, and 100% below 95% for VMs and SQL Database (the load balancer's table stops at 25% below 99.9%; storage's at 25% below 99%; Azure DNS pays 10% below 100%, 25% below 99.99% and 100% below 99.5%). Google: 10%, 25%, then 100% for Compute Engine and load balancing below 95% (single instance: 10% from 95%, 25% from 90%, 100% below 90%), 50% at most for Cloud Storage, Cloud DNS and Cloud SQL Enterprise. Google's pages say the customer "must notify Google technical support within thirty days" or forfeit the credit; a credit is applied to a future bill.

**How the definitions differ, in three lines for the lesson** (idea 4): (1) *by the minute, all-or-nothing*: compute, load balancers, databases and DNS on all three count only whole minutes in which everything fails, so short and partial outages are free to the provider; (2) *by error rate*: storage is averaged per 5 minutes (AWS, Google) or per hour (Azure), and Azure alone counts slowness as failure; (3) *by shape*: the 99.99% numbers exist only for the redundant deployment, and what "redundant" must mean is in the definition (two zones for EC2, Azure VMs and Compute Engine; two healthy targets for Azure's balancer; high availability switched on for Cloud SQL).

**One oddity recorded, not used.** Google's Compute Engine SLA has a separate table for "Cloud Regions - Stockholm" (99.95% for instances in multiple zones and for load balancing), and its Cloud Storage SLA has Stockholm rows too. Read on the page on the day; no item uses it.

**G1.** Google's design targets by location: "99.9% if the resources are in a single Google Cloud zone, 99.99% for a multi-zone deployment, and 99.999% if the redundant resources are distributed across multiple regions"; "when any tier of the stack is unavailable, the entire stack becomes unavailable"; and the stack-depth examples (two tiers 99.8%, about 86 minutes a month; four tiers 99.6%, about 173 minutes). https://docs.cloud.google.com/architecture/infra-reliability-guide/building-blocks (last reviewed 2026-09-23).

**M1.** Microsoft's composite example: "99.95% × 99.99999% = ~99.95%"; a worked design with four components adjusted to 99.98%, 99.95%, 99.80% and 99.99%, composite "99.72%" (exact: 99.7202%); the definitions "An SLA is a formal contract between an organization and its customers … Organizations use SLOs to evaluate whether the potential downtime is within the tolerable limits"; and the warning "SLAs don't guarantee an offering as a whole". https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics (updated 2026-08-21).

**S1.** Google SRE book, chapter 3: "a system with an availability target of 99.99% can be down for up to 52.56 minutes in a year"; "a user on a 99% reliable smartphone cannot tell the difference between 99.99% and 99.999% service reliability!"; footer "Copyright © 2017 Google, Inc. Published by O'Reilly Media, Inc. Licensed under CC BY-NC-ND 4.0". https://sre.google/sre-book/embracing-risk/

**A1.** AWS, "Availability and Beyond", "Measuring availability": request success rate "is meaningful in short time intervals, like one-minute or five-minute windows"; the two-API example (1,000,000 requests at 99.9% and 100 at 50%: 99.895% summed, 74.95% averaged); "27 five-minute periods of downtime … 135 minutes … an annual availability of 99.97%"; a slow answer past the client's timeout is a failure to the client. https://docs.aws.amazon.com/whitepapers/latest/availability-and-beyond-improving-resilience/measuring-availability.html

### 5.3 Measured in the prototype (HAProxy 2.8 on `lab-base-net`, 2026-12-12)

The pair: `office` → `lb` (HAProxy, 10.0.9.1) → `app1` and `app2` (the load-balancing topic's server program, `/livez` checks). The probe, `avprobe`, sends 10 requests a second from the office for 30 seconds, each on a new connection with one second to answer; the fault lands at second 5. `defaults` has `timeout connect 2s`, `timeout server 30s`. Raw output: `prototypes/captured/pair-experiments-1.txt` and `-2.txt`.

| # | Shape, fault, settings | Runs | app1 marked DOWN after | Requests failed of 300 | Longest time nobody was served |
| --- | --- | --- | --- | --- | --- |
| L1 | `app2` is `backup`; app1 **hung** (`SIGSTOP`); `inter 2s fall 3` | 3, and a fourth while capturing the log (106 failed, 10.6 s) | 11.1 s, 11.1 s (the first run's reading failed) | 110, 110, 110 | 11.0 s |
| L2 | same; `inter 1s fall 2`, `timeout check 1s` | 7 (and an eighth while capturing the log: 31 failed, 3.1 s) | 3.0 to 3.6 s | 30, 32, 30, 30, 30, 34, 30 | 3.0 to 3.4 s |
| L3 | same; `inter 500ms fall 2`, `timeout check 500ms` | 1 | 1.7 s | 16 | 1.6 s |
| L4 | `backup`; app1 **stopped** (refuses); `inter 2s fall 3` | 1 | 5.2 s | 50 | 5.0 s (with `inter 1s fall 2`: 11 failed of 200, 1.1 s, one run) |
| L5 | as L4 with `option redispatch` | 1 | 5.1 s | 50 | 5.0 s (a backup isn't tried while the active is still marked up) |
| L6 | **both in rotation**; app1 hung; `inter 2s fall 3` | 1 | 11.1 s | 55 | 0.1 s (every other request) |
| L7 | both in rotation; app1 stopped | 1 | 5.1 s | 25 | 0.1 s |
| L8 | as L7 with `option redispatch` | 1 | 5.2 s | **0** | 0 |
| L9 | `backup`; app1 fails one check in four at once (the server's `hiccup` switch); `fall 1` | 1 (12 s) | DOWN, back UP, DOWN again every few seconds | 0 | 0 (app2 answered while app1 was out) |
| L10 | as L9 with `fall 2` | 1 (12 s) | never (`UP 1/2` at most) | 0 | 0 |

The build's own check measured the same switch from a random moment in the check interval: 10.2 to 11.9 s in six runs with `inter 2s fall 3` (bound 12), and with the reference settings a value its limit accepted in every run (3.3 s the one time it was printed; bound 4). `prototypes/captured/build-contract-1.txt`.

A refused request showed as "no answer in time" to the probe, not as an error page: HAProxy retries a refused connection (`retries` defaults to 3, a second apart) before it answers 503, and the probe gave each request one second. The lesson says so, because a learner who runs `curl` by hand sees the 503 arrive after about three seconds.

## 6. Resources

| # | Title | URL | Type | Licence | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Building blocks of reliability in Google Cloud", the section **"Aggregate infrastructure availability"** (from that heading to "Location scopes": Google Cloud SLAs, Resource redundancy, Stack depth, Summary of design considerations) | https://docs.cloud.google.com/architecture/infra-reliability-guide/building-blocks | reading | **CC BY 4.0**, the page's footer: "Except as otherwise noted, the content of this page is licensed under the Creative Commons Attribution 4.0 License". On `tools/reading_html.py`'s list, so it is **copied into the page** (`use: embed`) | 9 (about 1,140 words, counted from the page's text) | series, redundancy | 2026-12-12 |
| 1 | "Availability" (AWS Well-Architected, Reliability Pillar). Optional. Adds: the nines table with kinds of application, hard and soft dependencies, MTBF | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/availability.html | reading | © Amazon Web Services. Linked, not copied. The page carries a banner: "This whitepaper is for historical reference only and will be deprecated" | 8 | series, redundancy, downtime-from-nines | 2026-12-12 |
| 2 | "Architecture strategies for defining reliability targets" (Azure Well-Architected). Optional. Adds: SLA against SLO, and a composite SLO worked for a real design, with numbers marked down for what an SLA doesn't cover | https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics | reading | Microsoft Learn. **Licence not confirmed on the page** (the fetch showed no footer; the repository's LICENSE address answered 404). Linked | 12 | read-an-sla, series | 2026-12-12 |
| 3 | "Embracing Risk", *Site Reliability Engineering*, chapter 3. Optional. Adds: why 100% is the wrong target, time-based against request-based availability | https://sre.google/sre-book/embracing-risk/ | reading | CC BY-NC-ND 4.0 (footer). **No derivatives: linked, never copied or excerpted** | 15 | downtime-from-nines, read-an-sla | 2026-12-12 |
| 4 | "Measuring availability" (AWS, *Availability and Beyond*). Optional. Adds: client-side against server-side measurement, canaries, why a sum can hide a failing API | https://docs.aws.amazon.com/whitepapers/latest/availability-and-beyond-improving-resilience/measuring-availability.html | reading | © Amazon Web Services. Linked | 8 | failover-cost | 2026-12-12 |
| 5 | The SLAs themselves, as reference: AWS (EC2, ELB, S3, RDS, Route 53), Microsoft's consolidated document, Google (Compute Engine, Cloud Storage, Cloud SQL, Cloud DNS) | the addresses in section 5.2 | reference | each provider's legal terms. Linked | 0 (reference) | read-an-sla | 2026-12-12 |
| 6 | The story's source: AWS's summary of the S3 disruption of 28 February 2017 | https://aws.amazon.com/message/41926/ | reading | © Amazon Web Services. `linked, not copied` | 5 | series | 2026-12-12 |
| 7 | "The Calculus of Service Availability" (Treynor, Dahlin, Rau, Beyer; ACM Queue, 2017). Optional. **Not read:** queue.acm.org answered 403 and a browser check, and the copy on sre.google answered 404 | https://queue.acm.org/detail.cfm?id=3096459 | reading | © ACM (not confirmed). Linked | 20 | replace-first | not read |

Every page but the main one is `optional: true` and left out of `estimated_minutes`. No video is assigned: none was opened and watched.

To copy the main reading: `python -m uv run python tools/import_reading.py csa.ds.availability 0 --name aggregate-availability --from "Aggregate infrastructure availability" --to "Location scopes"`. The importer has no `SITES` line for `docs.cloud.google.com` (read `tools/import_reading.py` on 2026-12-12: none of its sites is Google's), so the writer adds one, or tries `--select article` as Module 4's writers did for OWASP. The section has one diagram, which the copy loses: the lesson's `series-and-parallel` figure stands in. Its table of SLAs (Compute Engine VM 99.9%, Cloud SQL Enterprise HA 99.95%, AlloyDB HA 99.99%, Spanner multi-region 99.999%) agrees with facts C15 and C18.

## 7. Practice ladder

Two kinds of lab. **Pair labs** are systemd labs on `lab-base-ds` (section 10), with `lab: { init: systemd, restart_trial: true }`: four machines, `office`, `lb` (HAProxy), `app1`, `app2`. **Budget labs** are plain labs on a small plain base that holds `av-check`. Every multiple-choice item follows content/README.md's length rules; the brief gives the scenario, the right answer and the distractor ideas, and the writer writes each choice in full and measures before anything else.

Every estimate below was worked out in exact fractions for three sets of numbers (`prototypes/estimates.py`; output in `prototypes/captured/estimates.txt`, with five sets changed afterwards and recomputed at the end of that file). **Every estimate has two variants, and none needs a working of its own** (ADR-0024's fourth amendment isn't used): each working is written over the givens. Conventions said in every prompt that needs them: a month is 30 days, a year 365 days. Percentages are givens as the prompt writes them (99.95 for "99.95%"). No knife edges: each mistake clears the tolerance, and the napkin method (adding the gaps) lands inside it wherever the lesson teaches it as good enough.

### 7.1 The budget format (taught in lesson idea 13 and the worked example; `av-check --help` prints it)

One fact a line, words separated by spaces, `#` starts a comment, and **a line can only use names that lines above it define** (the threat-model format's rule, for the same reason).

| Line | Shape | Meaning and rule |
| --- | --- | --- |
| `part` | `part NAME PERCENT` | One part and its availability, from the design sheet. |
| `series` | `series NAME PERCENT A B …` | A group that needs every member. `PERCENT` is what the learner worked out. |
| `parallel` | `parallel NAME PERCENT A B …` | Any one member is enough, they fail independently, switching costs nothing. |
| `failover` | `failover NAME PERCENT A B N SECONDS` | A serves, B stands by; N switches a year, each leaving nobody served for SECONDS (F8). |
| `whole` | `whole NAME` | The group that is the whole service. Once. |
| `downtime` | `downtime MINUTES month` or `… year` | What the whole's availability allows in a 30-day month or a 365-day year. |
| `first` | `first NAME` | The part to replace first. Once. |

A name may stand in **one** group only: `av-check reads` refuses a part used twice with "One thing stands in one place: what two groups both need goes in series with them, once". That is the shared-dependency lesson made into grammar. A line with `___` is refused ("this line still has a gap"), which the fill-in relies on.

**`av-check PART BUDGET [REF | -]`** prints `ok` or one sentence and exits 0 (status 2: the lab's reference is wrong). **Tried:** `prototypes/av-check/av-check`, 250 lines, Python 3.12 standard library, exact fractions; `test_av_check.py` passes 16 of 16 on Windows Python 3.12 and inside the plain container on Ubuntu 24.04's Python 3.12.3 (one run 0.08 s; the container holds 1.3 MiB).

| Part | Reference | What it decides | Tolerance |
| --- | --- | --- | --- |
| `reads` | no | Every line is one of the format's; names defined before use; nothing used twice. The only part that names a line for a design reason. | |
| `sums` | no | Each group's `PERCENT` is what its rule gives from its members' **exact** values (the checker's own, so a learner's rounding doesn't pile up); the downtime follows from the whole. Names the line: it is about the file's arithmetic. | 0.001 percentage points; downtime 1% or 0.05 minutes |
| `design` | yes | The parts are the design's (or the catalogue's), with its numbers; nothing the service needs is left out; only things the design calls stand-ins share a `parallel` or `failover` group; a pair the design says needs switching isn't written `parallel`; a `failover`'s switches a year are the design's and its seconds lie in the reference's range. | exact |
| `first` | no | The part named gains the whole the most if made perfect (F10); ties accepted. | exact |
| `target` | yes | The whole meets the target, and what was bought from the catalogue fits the money. | exact |

A learner can run `reads`, `sums` and `first` themselves; `design` and `target` without a reference say "only the lab's checks hold the design's answers for this part". Failure sentences never name a part, a group or a right value, except `sums`, which names a line. The reference is JSON on standard input from `checks.yaml`, never a file in the lab (`parts`, `catalogue` with `percent`, `cost` and `replaces`, `alternatives`, `switch` with `pair`, `per_year` and a `seconds` range, `target`, `money`): `prototypes/av-check/ref.json`.

### 7.2 `example-measure-a-switch` (worked example, pair lab), skills `failover-cost`, `replace-first`

Scenery: the pair as seeded, `app2` a `backup`, `default-server inter 2s fall 3 rise 2`, no `timeout check`. Labelled steps:

1. **See the pair.** `netlab show`; `on lb cat /etc/haproxy/haproxy.cfg` and the one new word, `backup`: HAProxy sends a backup server traffic only when no other server in the backend is up. `on office curl -s -D - -o /dev/null http://10.0.9.1/` shows `x-served-by: app1`; `echo "show stat" | on lb socat stdio /run/haproxy/admin.sock | cut -d, -f1,2,18` shows both `UP`.
2. **A quiet half minute.** `on office avprobe http://10.0.9.1/ 30`: 10 requests a second, each given a second. `sent 300  ok 300  failed 0`.
3. **Hang the active server while the probe runs.** `on office avprobe -o ~/example/slow.log http://10.0.9.1/ 30 & sleep 5; sudo systemctl kill -s SIGSTOP shop-app@app1; wait`. `SIGSTOP` freezes the program; the kernel still accepts connections for it, so it looks alive and never answers: hung. The probe ends `sent 300  ok 190  failed 110  longest outage 11.0 s` (fact L1).
4. **Read the log.** `awk '$2 != 200' ~/example/slow.log | head -n 3` (time, status, milliseconds; `000` is no answer in time); `grep -c '  000  ' ~/example/slow.log`. That half minute was 190 ÷ 300 = 63% available. Predict it from the settings: 3 × (2 + 2) = 12 seconds at most.
5. **Wake it.** `sudo systemctl kill -s SIGCONT shop-app@app1`, and watch `show stat`: back after `rise` good checks, and the probe shows no failure on the way back.
6. **Make the switch cheaper, and predict first.** `on lb nano /etc/haproxy/haproxy.cfg`: `default-server inter 1s fall 2 rise 2` and `timeout check 1s`. 2 × (1 + 1) = 4 seconds at most. `on lb haproxy -c -f /etc/haproxy/haproxy.cfg`, `sudo systemctl reload haproxy@lb`, step 3 again into `~/example/fast.log`: `failed 30  longest outage 3.0 s` (L2; any run lands between 3 and 4).
7. **A dead server instead of a hung one.** `sudo systemctl stop shop-app@app1` under the probe, then `start`. Shorter, because a refusal comes back at once and each check doesn't wait out its timeout; then one sentence on `option redispatch` (lesson idea 11's zero).
8. **Write it down.** At one deploy a day, 365 switches of 4 seconds: `nano ~/example/budget.av` with four `part` lines, `failover apps 99.9953 app1 app2 365 4`, `series`, `whole`, `downtime`, `first`, and `av-check sums ~/example/budget.av` says `ok`. Use the bound (4), not the luckiest run (3.0): the next switch may land just after a good check.

Checks (end states): `balancer-runs-its-file`; `switch-is-cheaper` (the check hangs app1 under its own probe: nobody unserved for more than 5 s, and app2 answers); `logs-kept` (`slow.log`'s longest run of failures is over 8 s and `fast.log`'s under 5 s, 250 lines or more each); `budget-adds-up` (`av-check sums`, and its failover seconds are at least what the check just measured, less half a second); `both-servers-back` (neither left stopped or frozen: process state not `T`, both `UP`); `scenery-intact`. Wrong fixes: `left-frozen.sh`, `not-reloaded.sh` (file edited, HAProxy still on the old settings), `budget-switch-free.sh` (a `parallel` line for the pair). About 35 minutes; contract about 5 minutes (three switch measurements of about 20 s in each of five containers). **Tried:** every command in steps 1 to 6 and 8, by script (`experiment.sh`, the build's `solution.sh`). Step 7 with the faster settings ran once: 11 requests of 200 failed, 1.1 s. **Not tried:** this lab's own `checks.yaml` and wrong fixes.

### 7.3 Recall: nines and downtime (`downtime-from-nines`)

| Id | Type | Prompt, in short (givens) | Working | Answer, tolerance | Mistakes (value: why) | Variants b; c |
| --- | --- | --- | --- | --- | --- | --- |
| `est-minutes-in-a-month` | estimate | A provider promises 99.95% a month. Minutes of downtime that allows in a 30-day month? (sla 99.95, days 30) | `(100 - sla) / 100 * days * 24 * 60` | **21.6** minutes, 2% | 262.8: a year's allowance; 0.36: hours, not minutes; 2160: 0.05 taken as a fraction, not a percentage | 99.9%, 30 days → 43.2; 99.99%, a 31-day month → 4.46 |
| `est-hours-in-a-year` | estimate | An internal tool's target is 99.9% a year (365 days). Hours of downtime allowed? (sla 99.9) | `(100 - sla) / 100 * 365 * 24` | **8.76** hours, 2% | 0.72: a 30-day month; 525.6: minutes | 99.5 → 43.8; 99.95 → 4.38 |
| `est-measured-month` | estimate | Last month (30 days) the API was down three times: 12, 25 and 8 minutes. Measured availability? (first 12, second 25, third 8, days 30) | `100 - (first + second + third) / (days * 24 * 60) * 100` | **99.896**%, absolute 0.005 | 99.993: counted three outages as three minutes; 93.75: divided by the hours in the month; 99.942: the longest outage only | 40, 6, 19 → 99.850; 3, 90, 15 in a 31-day month → 99.758 |
| `est-budget-left` | estimate | The team's SLO is 99.9% over a 30-day month; 31 minutes of downtime are already spent. Minutes left? (slo 99.9, days 30, used 31) | `(100 - slo) / 100 * days * 24 * 60 - used` | **12.2** minutes, absolute 0.1 | 43.2: the whole budget, nothing taken off; 494.6: a year's budget | 99.95, 9 used → 12.6; 99.5, 150 used → 66 |
| `est-probe-availability` | estimate | A probe sent 600 requests in a minute and 34 got no answer. Availability over that minute, by the count? (sent 600, failed 34) | `(sent - failed) / sent * 100` | **94.33**%, absolute 0.05 | 5.67: the share that failed | 1200, 110 → 90.83; 300, 30 → 90.0 |
| `mcq-clock-or-count` | mcq | One of two servers in rotation hangs for 11 seconds; the other answers. Which measurement shows it? Right: the share of requests that failed. Distractors: minutes of total outage (none: something always answered); the balancer's own up time; the SLA's monthly figure (a whole-minute, all-fail rule sees nothing). | | | | |
| `typed-nines-per-nine` | typed (text) | "Each extra nine divides the allowed downtime by what number?" Answers: `"10"`, `ten`. Mistakes: `"9"` ("a nine is a digit; the downtime falls tenfold"), `"100"`. | | | | |

### 7.4 Recall: reading an SLA (`read-an-sla`)

| Id | Type | Scenario and right answer |
| --- | --- | --- |
| `mcq-sla-slo-measured` | mcq | Three numbers for one service: 99.9% in the contract, 99.95% on the team's wall, 99.97% last month. Which is which? Right: SLA, SLO, measured. Distractors: the other orders a half-learner would pick (SLO in the contract; the SLA as last month's result). |
| `mcq-what-counts-as-down` | mcq | A managed database's SLA counts a minute as down when all connection attempts fail for the whole minute (C5, C12, C18). In one month it had forty outages of 45 seconds each. What does the provider owe? Right: nothing: no whole minute failed. Distractors: a 10% credit, since 30 minutes is under 99.95%; a credit for 30 minutes of the bill; a 100% credit for repeated failure. |
| `mcq-credit-is-not-insurance` | mcq | A shop lost a day's sales to a 5-hour outage of a storage service it pays $300 a month for. What does the SLA give it? Right: a credit of a share of that service's bill, if claimed in time. Distractors: the lost sales, up to the bill; nothing, since storage has no SLA; a refund of every service that depended on it. (`amounts: made-up` isn't a field of an mcq; the writer keeps the money out of the choices.) |
| `mcq-single-or-zones-aws` | mcq | Which EC2 deployment does AWS's 99.99% cover (C1)? Right: instances running in two or more zones of a region, all unreachable at once. Distractors: any single instance; any instance with a replacement on standby in the same zone; any Auto Scaling group. |
| `mcq-no-sla-single-zone` | mcq | A Cloud SQL instance without high availability: what uptime does Google's SLA promise (C18)? Right: none. Distractors: 99.5%; 99.9%; 99.95% less maintenance. |
| `mcq-storage-error-rate` | mcq | How do S3's and Cloud Storage's SLAs measure a month (C4, C17)? Right: the share of requests that got a server error, per five minutes, averaged. Distractors: minutes with every request failing; hours with any request failing; the count of objects lost. |
| `mcq-azure-disk-decides` | mcq | A single Azure VM with a Standard HDD data disk and a Premium SSD system disk: which SLA applies (C9)? Right: the lowest of its disks', 95%. Distractors: 99.9%, the system disk's; 99.5%, the average; none for a single VM. |
| `typed-service-credit` | typed (text) | "What does a cloud provider owe you when it misses an SLA? Two words." Answers: `service credit`, `credit`, `service credits`, `financial credit` (Google's words). Mistakes: `refund` ("not money back: a discount on a later bill"), `compensation`. |
| `est-single-or-zones` | estimate | AWS credits a single EC2 instance below 99.5% and instances across two zones below 99.99% (read 2026-12-12). In a 30-day month, how many more minutes of downtime does the single-instance promise allow? (single 99.5, zones 99.99). Working `(100 - single) / 100 * 30 * 24 * 60 - (100 - zones) / 100 * 30 * 24 * 60`. **211.68**, 1%. Mistakes 216: the single instance's allowance, nothing taken off; 50: the ratio of the gaps. Variants: Google's single instance 99.9 against zones 99.99 → 38.88; Azure's single VM on Standard SSD 99.5 against an availability set 99.95 → 194.4. Each variant's prompt names its cloud and the date. |
| `est-credit` | estimate | (`amounts: made-up`) A service's bill is $2,000 a month. Its SLA pays 10% below 99.9% and 25% below 99.0%. It was down 50 minutes in a 30-day month. The credit? (bill 2000, tier 10, down 50; the prompt's 99.9 and 99.0 and 25 are in the prompt too). Working `bill * tier / 100`. **200**, exact. Mistakes 500: the 25% tier, which starts below 99.0% (432 minutes); 2.31: the bill for the minutes lost. Variants: $800, 120 minutes → 80; $5,000, 300 minutes → 500. All three sets stay in the first tier, so the one working serves. |

### 7.5 Recall: series (`series`)

| Id | Type | Prompt, in short (givens) | Working | Answer, tolerance | Mistakes | Variants b; c |
| --- | --- | --- | --- | --- | --- | --- |
| `est-two-in-series` | estimate | A page needs the web tier (99.95%) and the database (99.9%). Its availability? | `web * db / 100` | **99.85**%, absolute 0.01 | 99.9: the weaker part alone; 99.925: the average; 99.99995: the sum for two that can stand in for each other | 99.9, 99.5 → 99.40; 99.5, 99.0 → 98.505 |
| `est-five-services` | estimate | Five services, all needed: 99.99, 99.95, 99.9, 99.9, 99.5. The composite? (dns, lb, app, db, pay) | `dns * lb * app * db * pay / 100 ** 4` | **99.24**%, absolute 0.01 | 99.5: the weakest; 99.848: the average | 99.99, 99.99, 99.5, 99.95, 99.0 → 98.44; 99.95, 99.99, 99.9, 99.5, 99.5 → 98.84 |
| `est-chain` | estimate | A request passes through 20 services in a row, each up 99.9% of the time. The request's availability? (each 99.9, hops 20) | `(each / 100) ** hops * 100` | **98.02**%, absolute 0.05 (adding the gaps, 98.0, is inside) | 99.9: one service's own number; 99.995: the gap divided by 20 | 99.95, 10 hops → 99.50; 99.99, 30 hops → 99.70 |
| `est-series-downtime` | estimate | Three services in series, 99.9, 99.95 and 99.99. Minutes down in a 30-day month? | `(1 - a * b * c / 100 ** 3) * days * 24 * 60` | **69.1** minutes, 2% | 43.2: the weakest alone; 23.04: the average gap | 99.5, 99.9, 99.9 → 301.9; 99.95, 99.95, 99.99 → 47.5 |
| `est-share-each` | estimate | A service must reach 99.9% and has four parts in series, each given an equal share of the downtime. What must each reach? (target 99.9, parts 4) | `100 - (100 - target) / parts` | **99.975**%, absolute 0.001 | 99.9: the target itself; 99.6: the gap multiplied | 99.95, 5 → 99.99; 99.99, 2 → 99.995 |
| `mcq-hard-or-soft` | mcq | The checkout calls payments, stock, and a "people also bought" panel. Which leaves the availability sum? Right: the panel, if the page is built to show without it. Distractors: stock, since it is read-only; payments, since it has its own SLA; none, every call counts. |
| `typed-napkin-series` | typed (text) | "On a napkin, what do you do with the parts' gaps (the 0.1 of 99.9%) to get a chain's gap? One word." Answers: `add`, `sum`, `add them`. Mistake: `multiply` ("that is for parts that can stand in for each other"). |

### 7.6 Recall: redundancy (`redundancy`)

| Id | Type | Prompt, in short (givens) | Working | Answer, tolerance | Mistakes | Variants b; c |
| --- | --- | --- | --- | --- | --- | --- |
| `est-two-in-parallel` | estimate | Two servers, each up 99% of the time, failing independently; either can do all the work and switching is free. The pair? (a 99, b 99) | `100 - (100 - a) * (100 - b) / 100` | **99.99**%, absolute 0.001 | 98.01: multiplied as if both were needed; 99: no gain; 98: the gaps added | 95, 95 → 99.75; 99.9, 99 → 99.999 |
| `est-three-zones` | estimate | A service runs in three zones, each up 99.5% of the time and independent; one zone is enough. Seconds a year with all three down? (zone 99.5) | `((100 - zone) / 100) ** 3 * 365 * 24 * 3600` | **3.94** seconds, 5% | 788.4: two zones; 157680: one zone | 99 → 31.5; 98 → 252.3 |
| `est-pair-behind-balancer` | estimate | Two 99.9% servers, either enough, behind one balancer that is up 99.99%. The whole? (lb 99.99, server 99.9) | `lb / 100 * (100 - (100 - server) ** 2 / 100)` | **99.9899**%, absolute 0.001 | 99.9999: the balancer left out; 99.7901: all three multiplied | 99.95, 99 → 99.94; 99.9, 99.5 → 99.8975 |
| `est-two-of-three` | estimate | Three servers, each up 99%, independent; two must be up to carry the load. Availability? (each 99) | `(3 * (each / 100) ** 2 * (1 - each / 100) + (each / 100) ** 3) * 100` | **99.9702**%, absolute 0.001 | 99.9999: any one of three; 97.0299: all three needed | 95 → 99.275; 99.5 → 99.9925 |
| `est-same-zone` | estimate | Two 99.9% servers, either enough, both in one zone that is up 99.5% of the time. The pair, as users see it? (zone 99.5, server 99.9) | `zone / 100 * (100 - (100 - server) ** 2 / 100)` | **99.4999**%, absolute 0.001 | 99.9999: the zone ignored; 99.9964: the zone counted as if each server had its own | 99.9, 99 → 99.89; 99, 99.9 → 98.9999 |
| `mcq-what-the-pair-shares` | mcq | Two app servers "for redundancy", same rack, same deploy job, one database. Which sum describes them? Right: the pair's parallel sum, in series with everything they share. Distractors: the parallel sum alone; a series of the two servers; whichever server is weaker. |
| `mcq-switch-in-series` | mcq | A pair of 99.99% databases behind a 99.9% proxy that chooses between them. About what can clients expect? Right: about 99.9%, the proxy's. Distractors: about 99.999999%; about 99.99%; about 99.89%, all three multiplied. |
| `mcq-independent-enough` | mcq | Which pair is closest to failing independently? Right: two servers in different zones of a region, deployed an hour apart. Distractors: two containers on one host; two VMs in one zone on different hosts; two servers in two zones updated by one push at the same minute. |
| `typed-spof` | typed (text) | "Name the kind of part whose failure alone stops the whole service, however much else is doubled." Answers: `single point of failure`, `SPOF`, `a single point of failure`. |

### 7.7 `fill-ticket-shop-budget` (fill-in, budget lab), skills `series`, `downtime-from-nines`, `replace-first`

`~/design.md`: a ticket shop as it is: DNS 99.99%, a balancer 99.99%, one app server 99.9%, one database 99.95%, a payment provider 99.5%, every one needed for a sale. `~/budget.av` is `prototypes/av-check/now.av` with three gaps: the series' percentage, the downtime's minutes, the name after `first`. The prompt gives the format table, says `av-check reads` and `av-check sums` are the learner's to run, and that a calculator is fine.

Reference answers: `series shop 99.3309 …`, `downtime 289.0 month`, `first pay`. Checks, one a part: `budget-reads`, `sums-right`, `parts-are-the-designs` (`design` with the reference), `replace-first-right`, `design-unchanged` (`sha256sum -c`). Wrong fixes, each tried in `test_av_check.py`: `weakest-as-whole.sh` (99.5), `averaged.sh` (99.866), `a-year-in-a-month.sh` (3516.6), `rounded-too-early.sh` (downtime from 99.3: 302.4), `first-is-the-famous-one.sh` (`first db`), `gap-left.sh`. About 15 minutes. Contract about 1 minute (plain containers; `lab-base-tm`'s eleven took 47 to 76 s).

### 7.8 Recall: failover (`failover-cost`)

| Id | Type | Prompt, in short (givens) | Working | Answer, tolerance | Mistakes | Variants b; c |
| --- | --- | --- | --- | --- | --- | --- |
| `est-mtbf` | estimate | A server fails on average once every 30 days (720 hours of running) and takes 2 hours to put right. Its availability? (days 30, between 720, repair 2) | `between / (between + repair) * 100` | **99.72**%, absolute 0.01 | 0.28: the share of time down; 93.75: days and hours mixed, 30 ÷ 32 | 10 days, 240 h, 1 h → 99.585; 90 days, 2160 h, 12 h → 99.4475 |
| `est-switch-minutes` | estimate | A database pair switches 12 times a year. Each time: 30 s to notice, 45 s to promote the standby, 15 s for clients to reconnect. Minutes a year with nobody served? | `switches * (detect + promote + reconnect) / 60` | **18** minutes, exact | 12: detection left out; 1.5: one switch; 1080: seconds | 6 × (10 + 20 + 30) → 6; 24 × (60 + 30 + 30) → 48 |
| `est-pair-with-switch` | estimate | Two 99.9% servers, one active, one standing by; 6 switches a year (365 days) of 90 seconds each. The pair's availability? (server 99.9, switches 6, seconds 90) | `100 - (100 - server) ** 2 / 100 - switches * seconds / (365 * 24 * 3600) * 100` | **99.9982**%, absolute 0.0005 | 99.9999: the switch taken as free; 99.9: one server's number; 99.8972: the seconds counted as minutes | 99.9, 50, 120 → 99.9809; 99.5, 12, 300 → 99.9861 |
| `est-hung-active-minutes` | estimate | HAProxy checks the active server every 2 s, waits 2 s for each answer and takes it out after 3 failures in a row. The server hangs once a day. At the worst, minutes a year (365 days) with nobody served? (inter 2, wait 2, fall 3, switches 365) | `fall * (inter + wait) * switches / 60` | **73** minutes, 2% | 36.5: the sum for a server that refuses; 24.33: one check, not three; 0.2: one switch | 5, 5, 3, 100 → 50; 1, 1, 3, 365 → 36.5 |
| `est-half-outage` | estimate | Two servers share the traffic. One hung, and a probe sending 10 requests a second counted 55 failures before the balancer took it out. How many seconds' worth of requests were lost? (failed 55, rate 10) | `failed / rate` | **5.5** seconds, absolute 0.05 | 11: how long the server was out; the other one answered half; 55: requests, not seconds | 120 at 20 a second → 6; 45 at 5 → 9 |
| `predict-probe-log` | predict_shell | `probe.log`: the lines from second 4 to second 9 of a real `avprobe` log, `prototypes/captured/probe-hung-inter1-fall2.log` (captured 2026-12-12, named so), the outage in the middle. `awk '$2 != 200 {n++; if (!first) first = $1; last = $1} END {print n, first, last}' probe.log`. Prints the count and the first and last failed second: `31 5.000 8.000` on the whole file in Git Bash (tried). Pin the cut file's output in Git Bash and with Ubuntu's mawk. |
| `mcq-hung-or-dead` | mcq | With the same health-check settings, which failure of the active server costs more, and why? Right: a hang, because each check waits its whole timeout before it counts as failed. Distractors: a crash, because the port must be closed first; the same, `fall` decides both; a crash, because clients keep their connections. |
| `mcq-why-not-fall-one` | mcq | Why not `fall 1` with a 100 ms interval? Right: one slow answer then switches servers, and a server that hiccups flaps in and out. Distractors: HAProxy refuses `fall 1`; checks that often overload the server; the standby can't start that fast. |
| `mcq-untested-standby` | mcq | A standby database has never been switched to. What is the pair's availability on paper worth? Right: the active server's alone, until a drill shows the switch works. Distractors: the parallel sum; the parallel sum less the switch time; half way between. |
| `typed-backup-keyword` | typed (text) | "In HAProxy, which word on a `server` line makes it a standby that gets traffic only when the others are down?" (the prompt shows no keyword). Answers: `backup`. Mistakes: `standby`, `disabled` ("that takes the server out altogether"). |

### 7.9 Recall: what to fix first (`replace-first`)

| Id | Type | Prompt, in short (givens) | Working | Answer, tolerance | Mistakes | Variants b; c |
| --- | --- | --- | --- | --- | --- | --- |
| `est-biggest-share` | estimate | Five services in series: 99.99, 99.95, 99.9, 99.9 and a payment provider at 99.5. What share of the expected downtime is the payment provider's? (dns, lb, app, db, pay) | `(100 - pay) / ((100 - dns) + (100 - lb) + (100 - app) + (100 - db) + (100 - pay)) * 100` | **65.8**%, absolute 1 | 20: an equal fifth; 0.5: its own gap | second set → 63.7; third (two parts at 99.5) → 43.1 |
| `est-after-replacing` | estimate | The same five; the 99.5% provider is replaced by one at 99.95%. The new composite? (…, pay 99.5, better 99.95) | `dns * lb * app * db * better / 100 ** 4` | **99.69**%, absolute 0.01 | 99.24: nothing changed; 99.95: the new part's own number | → 99.33; → 99.29 |
| `est-times-more` | estimate | Replacing the weakest part lifts it from 99.5% to 99.95%. Upgrading the best lifts it from 99.99% to 99.999%. How many times more downtime does the first give back? (weakest 99.5, better 99.95, best 99.99, premium 99.999) | `(better - weakest) / (premium - best)` | **50**, 2% | 0.02: upside down | 99.0→99.9 against 99.95→99.99 → 22.5; 99.5→99.9 against 99.99→99.995 → 80 |
| `est-cost-per-minute` | estimate | (`amounts: made-up`) A better payment provider costs $400 a month more and lifts that part from 99.5% to 99.95%. Dollars for each minute of downtime it removes in a 30-day month? (price 400, now 99.5, better 99.95) | `price / ((better - now) / 100 * 30 * 24 * 60)` | **2.06** USD, 5% | 888.89: dollars per percentage point; 18.52: divided by the minutes still left | $150, 99.9→99.99 → 3.86; $900, 99.0→99.9 → 2.31 |
| `mcq-first-with-a-pair` | mcq | A design: DNS 99.99%, one balancer 99.95%, two 99.5% app servers that stand in for each other, a 99.99% database. Which part first? Right: the balancer. Distractors: an app server, the lowest number; DNS, everything needs it; the database, it holds the data. |
| `mcq-three-ways` | mcq | Payments (99.5%) decide the shop's availability. Cheapest change to try first? Right: take the order and charge the card a minute later, so a payments outage no longer stops a sale (a soft dependency). Distractors: a second provider with a switch; a provider with a better SLA; a second region for the shop. |
| `mcq-budget-line` | mcq | A database and its standby take 30 seconds to switch. Which budget line describes them? Right: a `failover` line with the switches a year and 30. Distractors: a `parallel` line; a `series` line; two `part` lines and nothing else. |

### 7.10 `write-budget-to-target` (write, budget lab), skills `replace-first`, `redundancy`, `failover-cost`

**Prompt, in short.** The ticket shop a year on (`~/design.md`): the fill-in's five parts, except that the database now has a standby, `db2`, and switches to it about 4 times a year. Last month's failover drill left a probe log, `~/drill/probe.log` (a real `avprobe` log: 10 requests a second; the lab's seconds stand for themselves). The shop must reach **99.9%**. The team may spend 400 a month (made-up money) from a list: a second payment provider `pay2` (99.5%, 150; the checkout can use either), a second app server `app2` (99.9%, 200; stateless, behind the balancer, which retries on the other at once), a premium balancer `lb-premium` (99.999%, 400, in place of `lb`). Write `~/budget.av` from a blank file for the design you choose, with the switch's seconds taken from the drill. The prompt gives the format table and says what `av-check` will check alone; it never says which lines the answer has.

**Worked out** (`prototypes/budgets.py`, output in `prototypes/captured/budgets.txt`): as it is, 99.3805%; `pay2` alone 99.8774%; `pay2` and `lb-premium` 99.8863%, and 550; `app2` alone 99.4798%; **`pay2` and `app2`: 99.9772%, 350**, the only design inside both limits. The database pair with 4 switches of 11 seconds is 99.99984%.

**Checks:** `budget-reads`; `sums-right`; `design-is-the-sheets` (the `design` part; the check works out the drill's longest outage from the log itself, after `sha256sum -c` on it, and accepts seconds from 0.5 below to 2 above); `replace-first-right`; `meets-the-target-within-the-money`; `sheet-and-log-unchanged`. **Wrong fixes** (the first five are `test_av_check.py`'s cases with this lab's numbers): `standby-as-parallel.sh`, `seconds-wished-down.sh` (1 second), `dns-and-pay-in-parallel.sh`, `overspent.sh` (all three bought), `dependency-left-out.sh`, `pay2-only.sh` (honest, and below the target), `perfect-part.sh`. About 30 minutes; contract about 1.5 minutes. **Tried:** the checker and those cases. **Not tried:** this lab's own files, and a check that reads the range from the log (the build's check does the same thing with a live measurement, tried).

### 7.11 Ladder order for `topic.yaml`

`est-minutes-in-a-month`\*, `est-hours-in-a-year`, `est-probe-availability`\*, `mcq-clock-or-count`, `mcq-sla-slo-measured`, `mcq-what-counts-as-down`\*, `mcq-single-or-zones-aws`, `typed-service-credit`, `est-single-or-zones`, `est-two-in-series`\*, `est-five-services`, `est-chain`, `typed-napkin-series`, `mcq-hard-or-soft`, `est-two-in-parallel`\*, `mcq-what-the-pair-shares`\*, `est-pair-behind-balancer`, `est-same-zone`, `typed-spof`, `fill-ticket-shop-budget`, `example-measure-a-switch`, `est-switch-minutes`\*, `est-hung-active-minutes`, `est-pair-with-switch`, `mcq-hung-or-dead`, `typed-backup-keyword`, `predict-probe-log`, `est-biggest-share`\*, `est-after-replacing`, `mcq-first-with-a-pair`, `mcq-budget-line`, `write-budget-to-target`. (\* placed in the lesson with `<Check>`.) That is 29 quick items (about 44 minutes), a fill-in, a worked example and a write. The fill-in comes before the worked example on purpose: the budget format is met on paper first, and the pair lab then adds the `failover` line.

Review-only: `est-measured-month`, `est-budget-left`, `typed-nines-per-nine`, `mcq-credit-is-not-insurance`, `mcq-no-sla-single-zone`, `mcq-storage-error-rate`, `mcq-azure-disk-decides`, `est-credit`, `est-series-downtime`, `est-share-each`, `est-three-zones`, `est-two-of-three`, `mcq-switch-in-series`, `mcq-independent-enough`, `est-mtbf`, `est-half-outage`, `mcq-why-not-fall-one`, `mcq-untested-standby`, `est-times-more`, `est-cost-per-minute`, `mcq-three-ways`.

Counts: 26 estimates (78 sets of numbers), 18 multiple choice (9 on the ladder, 9 review-only), 4 typed, 1 predict.

**Practised before proven:**

| Skill | Practised in | What the proofs then ask |
| --- | --- | --- |
| downtime-from-nines | three ladder estimates, the fill-in's downtime gap | the build's and the write's `downtime` line |
| read-an-sla | five ladder items | the explain only (no lab pretends to be a provider) |
| series | five ladder items, the fill-in | every budget's `series` line |
| redundancy | five ladder items, the write's `parallel` group | the debug's budget; the explain |
| failover-cost | the worked example (hang, measure, predict, tune), six ladder items, the write's drill log | the build's tuned and measured switch; the debug's drill |
| replace-first | four ladder items, the fill-in's `first`, the write | the build's `first` with a pair in the tree (practised by `mcq-first-with-a-pair` and the write) |

The build needs `backup` (worked example step 1), `timeout check` and the hung-server sum (`csa.net.load-balancing`, retrieved in the worked example's steps 4 and 6 and `est-hung-active-minutes`), and working backwards from a target to the seconds a switch may cost: **the writer adds that to the worked example's step 8** ("how many seconds could a switch cost before 99.97% is missed?"), since no ladder item asks it and the build depends on it.

## 8. Proofs

### 8.1 Build: `build-booking-switch` (pair lab, 50 minutes), skills `failover-cost`, `replace-first`, `series`, `downtime-from-nines`

**Story** (not the practice labs' shop). A clinic's booking service. `~/design.md` gives facts only: the balancer is up 99.99% of the time, each of the two booking servers 99.9%, the managed database (not in the lab) 99.99%; all three tiers are needed for a booking. The licence lets one server take bookings at a time, so `app2` stands by. The team deploys once a day, and each deploy hangs the active server until the standby takes over: 365 switches a year. The clinic's contract says **99.97% a year**.

**Prompt, in short.** The machines are the worked example's (`office`, `lb` with `haproxy@lb`, `app1`, `app2`); all the work is lb's `/etc/haproxy/haproxy.cfg` and `~/budget.av`. Make all of this true:

1. The service meets the contract's 99.97%, by your own budget, with the switch as it really behaves.
2. `app2` takes no bookings while `app1` is healthy, and takes them all when it isn't.
3. One failed health check never causes a switch.
4. HAProxy runs its file as it is now, at every boot.
5. `~/budget.av` describes the service as you leave it. For the switch, write the longest it can take with your settings, not the quickest you saw.

It lists the commands of the worked example by what they do (the probe, hanging and waking a server, the reload, `av-check reads|sums|first`) and says three checks hang or disturb `app1` and put it back. **It never gives** the formula, the settings, the seconds the target leaves (8.5), or which budget lines to write.

**The arithmetic the learner must do** (exact; `prototypes/budgets.py` and `prototypes/build/solution.sh`): the target leaves the pair 0.9997 ÷ 0.9999² = 99.989997%, so 365 × s ÷ 31,536,000 ≤ 0.000099 and **s is at most 8.55 seconds** (8.555; the check allows 8.5). The seeded settings (`inter 2s fall 3`: 12 s at the worst) give 99.9660%. The reference (`inter 1s fall 2`, `timeout check 1s`: 4 s) gives 99.9753%, 129.97 minutes a year. `first` is the balancer or the database (a tie; either passes), and **not** `app1`, the lowest number on the sheet.

**Checks** (ids as the prototype's; descriptions state end states and never a setting):

| Id | What it does | The cheapest shortcut it refuses |
| --- | --- | --- |
| `balancer-runs-its-file` | `haproxy -c` accepts the file; `haproxy@lb` enabled and active | a file never loaded is caught by the measurements below (`not-reloaded.sh`) |
| `standby-stands-by` | 20 requests from the office are all answered by app1, and **the servers' own counts agree**: app1's count of requests rose by 20 and app2's by none | both servers in rotation (`both-active.sh`); the roles swapped; HAProxy answering by itself with a made-up header (`http-request return`), which no server's count would show |
| `one-bad-check-forgiven` | switches on app1's `hiccup` (one check in four fails at once) for 9 s; app1 is never marked down | `fall 1` (`fall-one.sh`) |
| `switch-soon-enough` (`timeout: 60`) | hangs app1 at a random moment under the check's own probe; app2 must be answering before app1 is woken, and nobody may go unserved for more than 8.5 s (worked out from the design; never printed) | slow checks left alone; a TCP-only check, which never sees a hung server; a file edited and not reloaded |
| `budget-switch-is-real` (`timeout: 60`) | measures the switch again and runs `av-check design` with a reference whose `seconds` range starts half a second under what it just measured | a wished-for number (`lucky-number.sh`); the pair written `parallel` (`pair-left-out.sh`); a part made perfect; a dependency left out |
| `budget-sums` | `av-check sums` | a total copied from somewhere else: it must follow from this file's own lines |
| `budget-first` | `av-check first` | the lowest number on the sheet (`first-is-the-lowest.sh`) |
| `budget-meets-target` | `av-check target` with the design's 99.97 | an honest budget for a slow switch (`honest-but-slow.sh`) |
| `scenery-intact` | `netlab intact`: the topology, the servers' program, the probe and `av-check` | a patched probe or server |

**Tried** (`prototypes/build/contract.sh`, 2026-12-12; `prototypes/captured/build-contract-1.txt`): the pristine lab fails five checks (the switch took 11.9 s and 10.4 s); the solution passes all nine and passes again after `docker restart`; each of seven wrong fixes fails, and fails only checks aimed at it:

| Wrong fix | Fails |
| --- | --- |
| `fall-one.sh` | `one-bad-check-forgiven` |
| `both-active.sh` | `standby-stands-by`, `budget-switch-is-real` |
| `lucky-number.sh` (settings untouched, "1 second" in the budget) | `switch-soon-enough`, `budget-switch-is-real` |
| `honest-but-slow.sh` (settings untouched, an honest 12 s) | `switch-soon-enough`, `budget-meets-target` |
| `not-reloaded.sh` | `switch-soon-enough`, `budget-switch-is-real` |
| `pair-left-out.sh` (right settings, the pair written `parallel`) | `budget-switch-is-real` |
| `first-is-the-lowest.sh` | `budget-first` |

**What the prototype does not have, and the writer adds:** (a) the servers' own request counts (`shop-app` counts health checks today; a count of ordinary requests in the machine's `/run/shop/served` is a few lines), which `standby-stands-by` needs to refuse a made-up answer. HAProxy's own per-server session counter (`show stat`, field 8) rose as expected in a trial (477 and 144 after a switch), but it is HAProxy's word, so the servers' count is the evidence. (b) Wrong fixes for those shortcuts: `answers-made-up.sh`, `roles-swapped.sh`, `tcp-check-only.sh`, `started-by-hand.sh` (HAProxy running a file it wasn't enabled with). (c) The prototype's `running_is_saved` is a stub; the load-balancing topic's helper of that name (`lbcheck.sh`) is the one to use.

**Flake risk, measured.** The switch, measured by the check from a random moment in the check interval, took 3.0 to 3.6 s in eight prototype runs with the reference settings, and the three contract runs that held a stated 4 s against a fresh measurement accepted it, so none of those exceeded 4.5 s. The bound is 4.0 s plus the probe's tenth of a second. On a loaded runner a check can run late: **widen the half second to one second** if the first CI runs show a refusal, and keep the reference's stated seconds at the bound.

**CI time.** One run of the nine checks took 85 to 90 s (the two measurements 22 to 25 s each, the hiccup watch 14 s); the contract of ten containers took **672 s**. To halve it: probe for 12 s where the prototype probes for 20, and watch the hiccup for 6 s. A lab's check limits add up to 330 s of the 600 allowed.

### 8.2 Debug: `debug-four-nines-on-paper` (pair lab, 45 minutes), skills `failover-cost`, `redundancy`, `replace-first`

Unfamiliar work: somebody else's balancer and somebody else's budget.

**Prompt** (purpose, symptoms, count, rules; never what or where). A courier's parcel-tracking page runs on the pair you know: `lb`, `app1` active, `app2` standing by. The page also needs the parcel store, which both servers read (not in the lab; `~/design.md` gives its number and the rest of the sheet: the parts, 120 switches a year, a contract of 99.93% a year). The engineer who built it left `~/budget.av`, which says 99.99%. Last Tuesday the active server hung, and the page was down for several minutes until someone restarted it by hand. To repeat the drill: `on office avprobe http://10.0.9.1/ 60` in one terminal, `sudo systemctl kill -s SIGSTOP shop-app@app1` to hang the server and `SIGCONT` to wake it. There are **five faults**, in the running system, in the budget, or both. Fixing one can change what you see. Rules: `app2` stays a standby; one failed health check must never cause a switch; the budget must describe the system as you leave it and the sheet as it is, with nothing left out to make the number; the switch's seconds must be real; don't change the servers' program or the sheet.

**The faults** (seeded at build):

1. `shop-app@app2` is disabled and not running: it didn't come back at the last reboot.
2. app2's `server` line has no `check`, so HAProxy shows it as `no check` and believes it: nobody saw fault 1.
3. `default-server inter 10s fall 3`: a hung server keeps its traffic for up to a minute.
4. The budget writes the pair as `parallel`: a free switch.
5. The budget has no line for the parcel store, which both servers need: the single point of failure.

**Numbers for the writer to finalise with `av-check`:** balancer 99.99, servers 99.9 each, store 99.95. With the store in series the ceiling is 99.94%, so 99.93% leaves the pair 99.98999%: at 120 switches a year, about 26 seconds a switch. The seeded settings allow 60; `inter 2s fall 3` (12) or faster passes.

**Checks** (descriptions state end states; `av-check` runs with a `--quiet` flag, to be added, that replaces each sentence with one fixed sentence a part, as `tm-check --quiet` does, so a failure never says which kind of fault is left):

| Id | End state | Fails on |
| --- | --- | --- |
| `standby-would-be-missed` | the check stops app2 for a moment: HAProxy marks it down within 15 s; then starts it and waits | fault 2 |
| `standby-starts-at-boot` | `shop-app@app2` is enabled and running | fault 1 fixed with `start` alone |
| `drill-passes` (`timeout: 90`) | app1 hung under the check's probe: app2's own count rises, and nobody goes unserved longer than the contract leaves | faults 1, 2, 3 |
| `one-bad-check-forgiven`, `standby-stands-by` | as in the build | `fall 1`; both in rotation |
| `budget-is-this-system` (`timeout: 60`) | `av-check design`, the seconds no lower than a switch just took | faults 4 and 5; wished seconds |
| `budget-sums`, `budget-first`, `budget-meets-target` | as in the build | a total kept from the old budget |
| `scenery-intact`, `sheet-unchanged` | | editing the program or the sheet |

**Wrong fixes:** `standby-started-not-enabled.sh`, `standby-still-unchecked.sh`, `slow-checks-left.sh`, `fall-one.sh`, `both-active.sh`, `budget-untouched.sh`, `store-left-out.sh` (faults 1 to 4 only), `pair-still-parallel.sh`, `seconds-wished-down.sh`, `store-made-perfect.sh` (the store added at 100%), and one "four of five" per fault.

**Tried** (2026-12-12, in the pair prototype): with app2 stopped and its line unchecked, `show stat` says `no check` for it while app1 is `UP`; app1 hung, HAProxy marked it down and sent everything to the dead standby: the probe lost 151 of 200 requests, the whole rest of the run, and `curl` by hand got `503` after 3.0 s. **Not tried:** this lab's seed, prompt and contract; `inter 10s fall 3` (the sum says up to 60 s; nothing but the wait differs from L1); `av-check --quiet`.

### 8.3 Explain

**Prompt.** "A product owner shows you a design: one load balancer, two app servers, a managed database with a standby, a payment provider, all in one cloud region. Each line of the sheet says 99.9% or better, and the owner wants to promise customers 99.95%. Explain, in your own words: how you would work out what the design can really be expected to do, and what you would need to know that the sheet doesn't say; why two servers are not simply 'twice as safe', and what a switch between them costs; the difference between the providers' SLAs, a target of your own, and what you measure; and what you would change first, and why that and not something else. Say one way the three clouds' promises differ."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `series-multiplies` | yes | parts that are all needed multiply (or their gaps add), so the whole is worse than its worst part; several 99.9% parts can't make 99.95% |
| `parallel-and-its-assumptions` | yes | stand-ins multiply their gaps only if they fail independently; what they share (zone, balancer, deploy, database) is in series with them |
| `the-switch-costs` | yes | a failover leaves nobody served while it is detected and made; switches a year times seconds comes off the number; detection depends on health-check settings, and hair-trigger checks cause false switches; an untested standby may not work |
| `sla-is-not-a-forecast` | yes | an SLA is a contract with a credit, defined narrowly (whole minutes, all requests failing, or an error rate), not what will happen; an SLO is one's own target; measured availability is what happened, by the clock or by the count |
| `what-first` | yes | the part with the biggest share of the downtime (or the one whose perfection gains most), not the lowest number inside a redundant group; making a dependency soft, a better part, or a second copy, with the cost |
| `clouds-differ` | no | for example: a single VM is credited below 99.5% on AWS and 99.9% on Google (and on Azure only with premium disks); Azure's storage SLA counts slow requests and averages by the hour, AWS's and Google's count server errors per five minutes; Cloud SQL has no SLA for a single-zone instance |

## 9. Review pool

Two or more per skill, mostly produced answers; every estimate comes back with one of three sets of numbers.

- downtime-from-nines: `est-minutes-in-a-month`, `est-hours-in-a-year`, `est-measured-month` (review-only), `est-budget-left` (review-only), `typed-nines-per-nine` (review-only).
- read-an-sla: `mcq-what-counts-as-down`, `est-single-or-zones`, `est-credit` (review-only), `mcq-no-sla-single-zone` (review-only), `mcq-storage-error-rate` (review-only), `mcq-azure-disk-decides` (review-only), `mcq-credit-is-not-insurance` (review-only).
- series: `est-five-services`, `est-chain`, `est-series-downtime` (review-only), `est-share-each` (review-only).
- redundancy: `est-pair-behind-balancer`, `est-same-zone`, `est-three-zones` (review-only), `est-two-of-three` (review-only), `mcq-switch-in-series` (review-only), `mcq-independent-enough` (review-only).
- failover-cost: `est-switch-minutes`, `est-hung-active-minutes`, `est-mtbf` (review-only), `est-half-outage` (review-only), `predict-probe-log`, `mcq-why-not-fall-one` (review-only), `mcq-untested-standby` (review-only).
- replace-first: `est-biggest-share`, `est-after-replacing`, `est-times-more` (review-only), `est-cost-per-minute` (review-only), `mcq-three-ways` (review-only).

**`review_labs: [fill-ticket-shop-budget, write-budget-to-target]`.** The fill-in is a 10-minute refresher of the format and the series sum; the write is the doing skill whole (choose, write, prove), at about 25 minutes on a second meeting. If the app wants review labs under 15 minutes, the writer cuts a **`review-budget-one-pair`** from the write: the same sheet with the purchase already chosen, leaving the `failover` line (from the drill log), the totals and `first` to write. The pair labs are not review labs: each costs a boot and three measured switches.

## 10. Platform work needed first

**What this topic asks of `lab-base-ds`.** Nothing from outside Ubuntu's archive, and no package the network base lacks.

| # | What | Version, licence | Size, memory, boot (measured 2026-12-12) |
| --- | --- | --- | --- |
| D1 | Everything `lab-base-net` has: machines as namespaces, `on`, `name@machine` units, `netlab intact`, HAProxy, socat, curl, Python for the checks | HAProxy 2.8.30-0ubuntu0.24.04.2, socat 1.8.0.0-4ubuntu0.1, curl 8.5.0-2ubuntu10.16, Python 3.12.3 (`dpkg-query` in the prototype). HAProxy is GPL-2.0-or-later by its own statement (not re-read today; it is already in the base) | the pair lab's image is 659 MB as Docker reports it, the network base's own size; our files add under 100 KB |
| D2 | **`avprobe`** in `/usr/local/bin` (`prototypes/pair/avprobe`, 75 lines, Python standard library): N requests a second for S seconds, each on a new connection with a timeout; a log of one line a request (seconds, status, milliseconds); a one-line count with the longest outage. Sealed scenery: the checks run the same file | ours | 4 KB |
| D3 | **`shop-app`** and `shop-app@.service` (`prototypes/pair/`): the load-balancing topic's `shop-web` (157 lines) with `/livez`, the `hiccup` switch and an `X-Served-By` header, **plus a count of ordinary requests** in the machine's `/run/shop/served` (to add). If another Module 5 topic brings a richer "shop" service, this topic needs only those four things of it | ours | 8 KB; a four-machine lab held 105 MiB just after boot and 175 MiB after several probe runs |
| D4 | **`av-check`** in `/usr/local/bin` (`prototypes/av-check/av-check`, 250 lines) and the check helpers `avlab.sh` (`prototypes/build/avlab.sh`: `switch_cost`, `state_of`, `both_up`, `served_by`) | ours | 12 KB; one run 0.08 s |
| D5 | Boot | | `systemctl is-system-running` said `running` after 2.3, 2.9 and 3.1 s; the pair answered the office after 2.7, 3.4 and 3.6 s |
| D6 | Kernel needs | nothing beyond the network base's first row (veth, bridges, namespaces). This topic uses no `tc netem`, no firewall and no clock | |

A convenience, not a need: if `netlab` learned `shop-app` as a service word (`run app1 shop-app`), the labs' Dockerfiles would lose a `systemctl enable` line.

**Other platform work, in the order it blocks:**

| # | What | Smallest version |
| --- | --- | --- |
| P1 | A plain base for the budget labs, `content/lab-bases/av/` (`lab-base-av`): Module 3's plain first `RUN`, byte for byte, and `av-check`; as `lab-base-tm` is built. **Tried** as `FROM lab-base-tm` plus the file: 268 MB, all but 12 KB the shared layer; a container holds 1.3 MiB | one `Dockerfile`, a README with the format table |
| P2 | `av-check` into the repository with its tests (`tools/tests/test_av_check.py` from `prototypes/av-check/test_av_check.py`'s 16 cases, plus: every sentence, no sentence naming a part, every line cut short at every word never crashing a part, as `test_tm_check.py` does). Formatted for Python 3.12 (`--target-version py312`). If the pair base carries a copy, a test keeps the two files identical, as `ca-whatif`'s are | the prototype, plus `--quiet` for the debug and the checkpoint |
| P3 | Two figures in `web/src/figures`: `series-and-parallel` (a drawing) and `downtime-explorer` (sliders; sums in `availability.ts` with tests) | the drawing first; the lesson stands without the second |
| P4 | A `SITES` line for `docs.cloud.google.com` in `tools/import_reading.py`, or `--select` on the command line, to copy the main reading | one line |
| P5 | Nothing in the validator or the app's item types. Estimates with `absolute` tolerances down to 0.001 already exist in content (searched: one at 0.001, one at 0.005, thirteen at 0.01); this topic's finest is 0.0005 (`est-pair-with-switch`). **Not run through the validator:** see "Not verified" | |

No ADR is needed: a written artefact checked by a script in a plain lab is ADR-0018 as the threat-model base used it; shared bases are its third amendment.

## 11. Cost and time

- **Money:** none. No cloud account is touched. The three clouds appear as numbers and definitions to know.
- **Learner minutes.** What was measured is the machine's share: a probe run is 30 s; the reference solution applies in under 5 s; one pass of the build's checks takes about 90 s. **No person was timed**: I ran every step as scripts, so the figures below are the commands' time plus reading, sums and typing at the rates content/README.md gives (130 words a minute, a minute and a half an item), and the writer times a first pass by hand.

  | Part | Minutes |
  | --- | --- |
  | Lesson part 1 (ideas 1 to 4, about 1,400 words, three placed questions) | 15 |
  | Lesson part 2 (ideas 5 to 8 and the story, about 1,500 words, three placed questions) | 16 |
  | Lesson part 3 (ideas 9 to 13, about 1,300 words, two placed questions) | 13 |
  | The copied reading (1,140 words) | 9 |
  | 29 quick items on the ladder (eight of them in the lesson) | 44 |
  | `fill-ticket-shop-budget` | 15 |
  | `example-measure-a-switch` (six probe runs of 30 s, two edits, one budget) | 35 |
  | `write-budget-to-target` | 30 |
  | `build-booking-switch` | 50 |
  | `debug-four-nines-on-paper` | 45 |
  | Explain | 20 |
  | **Total** | **292** |

- **CI container time.** Build: **672 s measured** for ten containers (pristine, solution with the restart trial, seven wrong fixes), about 6 minutes after the trims of section 8.1, about 8 with the four wrong fixes still to add. Worked example: about 5 minutes (not run). Debug: about 10 minutes with fourteen wrong fixes (not run; trim the "four of five" set to two if the shard is tight). Fill-in and write: about 1 and 1.5 minutes (plain containers; not run as labs). **About 25 minutes** for the topic.
- **Image size.** Pair labs: the base's 659 MB, shared, plus kilobytes each. Budget labs: 268 MB, all shared with every plain lab.

## 12. Open questions, each with a recommendation

1. **Overlap with `csa.cloud.slas` (topic 96, Module 8),** whose line says "read an SLA's fine print … compute the composite SLA of dependent services". **Recommendation:** this topic owns every sum and teaches just enough reading to know an SLA is not a forecast (what counts as down, credits, the redundant shape); topic 96 owns the reading in depth (exclusions, claiming, per-service traps) and practises the composite on real three-cloud architectures as retrieval, with new numbers. Its spec line can stay.
2. **Glossary collisions.** `SLA` and `MTTR` already belong to `csa.sec.vulnerabilities` (MTTR as "mean time to remediate"). **Recommendation:** leave them; this topic defines `service credit`, `SLO`, `MTBF` and the phrase `mean time to recover`. `SLO` here pre-empts `csa.ops.slos` (topic 162), which then owns SLI, error budget and burn rate; if the coordinator would sooner keep `SLO` for topic 162, this lesson can carry it in a sentence without a glossary entry.
3. **Two things in this brief are the course's own, not a cited standard:** the failover formula F8 (two small terms added) and the definition of "replace first" F10 (the part whose perfection gains most). **Recommendation:** keep both and have the lesson say "this is how this course's budget counts it". F8 is the standard first-order sum; F10 was chosen because a checker can compute it for any tree and it agrees with "the lowest number" in a plain series.
4. **Whose incident is S3, 2017?** It is the cleanest public example of a shared hard dependency, and `csa.ds.fallacies` (topic 54) may want it too. **Recommendation:** it stays here (it is the series sum made visible, status page and all); topic 54 has eight fallacies to find outages for and loses nothing.
5. **The pair is stateless.** A real database failover also risks data and takes a promote; that is `csa.ds.replication`'s (56) and `csa.ds.consensus`'s (57). **Recommendation:** keep this topic's pair stateless so the only number is time, say so in the lesson, and let topic 56's PostgreSQL lab end by writing its measured promote time into a `failover` line and running `av-check sums`: one format across the module.
6. **Other overlaps found.** `csa.ds.failure` (62) owns retries and health-check design: this topic shows one retry setting (`option redispatch`) as a measured zero and stops. `csa.ds.capacity` (64) owns headroom: "two of three must be up" appears here only as a sum. `csa.ds.degradation` (63) owns soft dependencies as a design tool: here they are one paragraph and one question, "leave the sum". `csa.ds.estimation` (50) should own minutes in a month and seconds in a year (section 2).
7. **Checkpoint 5, part 2** ("design for the availability target, with the math shown") rests on this topic. For it to be fair, this topic must have taught, and has: the budget format and `av-check`'s three self-checks; working back from a target to what a switch may cost (the worked example's added step, section 7.11); a `failover` line from a measurement; `first` when a pair is in the tree; a design with a purchase list and a money limit (the write). **Recommendation for the checkpoint's designer:** part 2 is a budget lab in a third story with its own reference (the checker is general; a right budget for another story fails `design` at once), `av-check --quiet`, and at most one measured pair if the checkpoint has container time to spare. Part 3's "single point of failure" is defined here and found once, in this topic's debug (the shared store).
8. **The honest-number check's margin.** Half a second in the prototype, never exceeded in the dozen switches measured with the reference settings on the owner's PC. Nothing ran on a GitHub runner. **Recommendation:** start at one second, and have the build's and the debug's prompts say "the longest it can take", as drafted.
9. **Tolerances finer than the spec's drill line** ("within 0.01%"). Composite sums use `absolute: 0.01`, as content/README.md says. Five items whose whole point lies below that (a pair behind a balancer, two of three, a shared zone, an equal share, a pair with a switch) use 0.001 or 0.0005. **Recommendation:** keep; each prompt says how exact to be.
10. **292 minutes is close to the 300 line.** **Recommendation:** one topic. If it must shrink, the debug loses fault 5 (and the checkpoint's part 3 keeps the single point of failure), or `read-an-sla`'s four review-only cloud questions move to topic 96.
11. **Who carries "Before your first Module 5 lab"?** Whichever topic's lab comes first on `lab-base-ds`. If that is this one, the note goes on `example-measure-a-switch` (the pair, the probe, what hanging a server means), and a second short note on the fill-in for the budget labs.

**Look up again on the day of writing:** every row of section 5.2 (AWS's load balancer SLA changed on November 25, 2026, seventeen days before this brief; Microsoft reissues its document monthly); Google's Stockholm rows; whether AWS's "Availability" page (resource 1) still exists, given its banner; the story's page title; Microsoft Learn's licence line.

## Not verified

- **No lab ran under `tools/labcheck.py`.** A lab must live in the repository to be run by it, and this brief may not write there. The build's contract was run by hand (`contract.sh`: fresh container, checks as root, the solution as the learner, `docker restart`, each wrong fix in a fresh container), which is what `labcheck test` does, without its retry or its timeouts.
- **Labs not run as labs:** the worked example's `checks.yaml` and wrong fixes; the fill-in and the write (their checker cases ran, in the plain container; their `design.md`, `Dockerfile` and `checks.yaml` are not written); the whole debug lab (only its faults' behaviour was tried); the build's four further wrong fixes and the servers' request count.
- **Not measured:** `inter 10s fall 3` (the debug's seed); anything on a GitHub runner; any learner's minutes.
- **Estimates were worked out in my own script** (Python's exact fractions, the validator's operators), not by `tools/validate_content.py`, and `tools/make_variant.py` was not run. Prompts are given in short: the writer writes each in full with every given in digits, and the validator then proves answers, mistakes and tolerances. Five sets were changed after the first run because two sets shared an answer or a mistake met the answer (`est-chain` b, `est-mtbf` c, `est-after-replacing` c, `est-cost-per-minute` b, `est-hung-active-minutes` c) or sat inside the tolerance (`est-two-in-series` c); `est-three-zones` c and `est-budget-left` were rewritten in the brief and recomputed by hand only.
- **Multiple-choice items** are scenarios, right answers and distractor ideas; no choice was written in full or measured for length.
- **Sources not read:** "The Calculus of Service Availability" (403 and 404); the HAProxy manual itself today (F9 rests on the load-balancing topic's reading of 2026-11-12 and on this brief's measurements); HAProxy's licence; Microsoft Learn's licence for resource 2; Azure Storage's cool, cold and archive tier percentages (the hot tier's were read); the Google Cloud Storage SLA has no "Downtime" definition that I found, only the error-rate one quoted.
- **Read through a summarising fetch, not as raw text:** the five AWS SLA pages, AWS's two guidance pages, the S3 summary, Microsoft's reliability-targets page and the SRE chapter. Quoted phrases are as the fetch returned them. Google's four SLA pages and its reliability guide were read as the pages' own text (downloaded and stripped of markup), and Microsoft's SLA document as its own text (the December 1, 2026 file).
- **The story's `sourceTitle`** and its 200 words are the writer's; "257 minutes" and "six months of the allowance" are my arithmetic on the source's times, not the source's words.
- **Topic 50's content** is unknown to me: section 2 assumes it teaches minutes in a month and seconds in a year.
- **The figures** are ideas; neither was built.
- **`import_reading.py` was not run** on the Google page; the 1,140 words were counted from the page's text between the two headings.
