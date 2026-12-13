# Writing brief: `csa.ds.capacity` (topic 64), Capacity

Design only; nothing here is in the repository. Sources were read on 2026-12-13 as their own text (`curl` into `sources/`, tags stripped by `totext.py`, then searched); each fact says so. Lab mechanics marked **tried** ran on 2026-12-13 in Docker Desktop 29.10.1 on the owner's PC, in privileged systemd containers started as `labcheck` starts them (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`), `FROM lab-base-net` plus one `RUN`, while other designers' containers ran on the same machine. Every container and image made (`m5proto-cap-*`) was removed afterwards. Prototype files are under `prototypes/` beside this file:

| Path | What it is |
| --- | --- |
| `prototypes/lab/base/` | the image every lab ran on: `lab-base-net` plus `gunicorn`, `httperf`, `hey`; the scenery API (concurrency's `shop_api.py`, unchanged), its launcher `shop-api` (access log now leads with the caller's address), `loadtest`, `inflight`, and the extended `sheet-check` |
| `prototypes/lab/fleet/` | the fleet: `office`, a balancer `lb`, nine API machines in three zones; `setfleet.sh` (an experimenter's helper, not for a lab) |
| `prototypes/sheet/sheet-check` | the estimation brief's checker with `ceil`, `max`, `min`, a `measured` line, the unit `ms` and an `agree` part; `sheet-check.orig` is the estimation prototype it started from |
| `prototypes/sheet_fill.py` | the author's tool that works every `calc` number out, taught `ceil`, `max` and `min` |
| `prototypes/build/` | the build whole: `brief.md`, `ref.json`, `solution.est`, `checks.sh`, `checks.list`, `solution.sh`, `wrong/*.sh`, `cases/*.est`, `contract-run.txt` |
| `prototypes/debug/` | the debug whole, the same set, with the colleague's `plan.est` |
| `prototypes/write-n2/` | the N+2 sheet (paper only): brief, reference, solution |
| `prototypes/contract.py` | stands in for `labcheck test` on a systemd lab: pristine, solution, restart, each wrong fix |
| `prototypes/estimates.py`, `estimates-table.txt` | every estimate of section 7 in exact fractions, with its mistakes and variants, the validator's rules applied |
| `prototypes/captured/` | outputs quoted below |
| `sources/` | the pages read, as fetched and as text |

This topic ends Module 5. Its last section of the lesson looks back over the module in one screen, and its sheet is the one Checkpoint 5's first part reuses (section 12, question 1).

## 1. What the learner will be able to do

1. **Use Little's law.** The average number of requests in flight in any box equals the rate they arrive times the average time each spends inside: L = λ × W. Use it three ways (in flight from rate and time; time from in flight and rate; how busy a pool of workers is), on any box (a server, its threads, the balancer, the whole site), and check it against a real measurement: the rate from the load tool, the time from the load tool, the count in flight from the balancer.
2. **Measure what one server can really do.** Load a single server with more and more requests at once until its answers a second stop rising: that plateau is its capacity. Tell a load test that waits for each answer (closed) from one that sends on a clock (open), and say why one-at-a-time testing finds the service time, not the capacity.
3. **Apply a utilization limit.** From the queueing curve (topic 52) choose how busy a server may be at the peak; usable capacity is measured capacity × that limit; servers needed is the peak ÷ usable capacity, rounded **up**.
4. **Add headroom for failure.** N+1 (one server can fail), N+2 (one out for a deploy while another fails), and zones: to ride out the loss of one of Z zones, each zone holds 1 ÷ (Z − 1) of the peak, so the fleet is Z ÷ (Z − 1) of what the peak needs (150% for three zones) and each zone's count is rounded up on its own. Say why this capacity must be running before the failure (static stability), not added by autoscaling after it.
5. **Plan for growth.** Forecast the peak beyond the time it takes to get capacity (the lead time); growth compounds; organic growth and launches. Write the whole plan as a sheet whose every number is stated, measured or worked out, then prove it by running that many servers against the target load and losing a zone.
6. **Judge autoscaling.** Name each cloud's autoscaler and its warm-up, cooldown or stabilization numbers; add up the delay from "load crosses the target" to "new servers serve"; show with an estimate why a 90% CPU target is too late; and say why CPU is the wrong signal for a server whose requests mostly wait.

**The six-month core**, which the review pool is built around:

- In flight = rate × time, for any box, whatever the arrivals look like. 2,000 a second at 150 ms is 300 in flight. If the time goes up ten times at the same rate, so does the count in flight, and every pool sized for the old count is full.
- A server's capacity is measured, not read off a data sheet: add load until the answers a second stop rising. One at a time measures the service time, not the capacity.
- Usable capacity = measured × limit (70% is a common limit; topic 52's curve says why). Servers = peak ÷ usable, rounded up.
- To lose one of Z zones, provision Z ÷ (Z − 1) of the need: 150% for three zones, 200% for two. Round up per zone. N+2 is for a deploy and a failure at once.
- The capacity to survive a failure must already be running: autoscaling takes minutes, and a failure takes seconds.
- From "the load crosses the target" to "new servers serve" is detection plus boot plus warm-up, often 5 to 10 minutes. A target near 90% leaves no room for the load that arrives meanwhile. Scale on what the servers wait for (requests per server, threads in use), not only on CPU.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.concurrency, csa.ds.availability]`. Topic 52 owns the curve (mean time = service time ÷ (1 − utilization)), "in progress at once = rate × time" as plain arithmetic, workers, pools and `loadtest`; this topic names that sum Little's law and never re-derives the curve. Topic 53 owns zones as failure domains and the availability sums; this topic turns "two of three must carry the load" into a server count. The estimation topic (50) is reached through 52; its sheet format is used here and extended.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.hw.cores-memory` | **headroom** (its glossary term), used as defined; this topic gives it arithmetic. |
| `csa.net.load-balancing` | HAProxy's `server … check`, health checks, `show stat`, and its two estimates `est-n-plus-one` and `est-capacity-after-loss` (skill `failover-math`, "each at 70% or less"), which already teach N+1 for **servers**. This topic recalls them in one line and moves to zones, N+2 and measured capacity. |
| `csa.ds.estimation` (50) | the sheet (`given`, `assume`, `calc`, `answer`), `sheet-check reads` and `sums`, peak from a factor. |
| `csa.ds.latency` (51) | means throughout; one sentence that a plan sized on the mean still has a tail. |
| `csa.ds.concurrency` (52) | the curve's numbers (2 ×, 5 ×, 10 × the service time at 50%, 80%, 90%), "slow is waiting", `loadtest`, `hey`, Gunicorn's `THREADS`. |
| `csa.ds.availability` (53) | zones, "two of three must be up", failover through a balancer. |
| `csa.ds.failure` (62), `csa.ds.degradation` (63) | what a fleet does past its capacity: one sentence. |

**Terms this topic defines** (searched `content/topics/*/glossary.yaml` on 2026-12-13 for each: none is defined there; "headroom" is, and is used as defined): **Little's law** (alias L = λW); **in flight** (aliases: in progress, outstanding requests; the count inside a box at one moment); **capacity** (of a server: the most it can answer a second, measured); **load test** (with **closed** and **open**, each one sentence: closed waits for each answer before sending the next, open sends on a clock); **utilization limit** (alias target utilization); **usable capacity**; **N+1**; **N+2**; **static stability** (the AWS Builders' Library's term: still working through a failure without making any change, including adding capacity); **capacity planning**; **lead time** (for capacity: from deciding to buy to having it serve); **organic growth** and **inorganic growth** (the SRE book's pair); **autoscaling** (alias: scaling out and in; horizontal, against vertical, one sentence); **warm-up** (aliases: instance warmup, initialization period); **cooldown**; **stabilization period**; **target tracking** (a scaling rule that holds a metric near a target).

"N+1" appears in `csa.net.load-balancing`'s lesson and estimates but in no glossary; this topic takes N+1 and N+2 (load-balancing's first use then links here).

**Terms a neighbour owns, used here in one sentence each:** utilization and the curve (52); percentile and tail (51); availability zone, failure domain (53; "zone" itself has no glossary owner yet, as availability's brief found); health check, draining (load-balancing); load shedding, backpressure (61, 62); degraded mode (63); SLA (a Module 4 topic).

**Disagreement with section 7's split:** none. Two additions for the critic: (a) autoscaling has no owner in the first cut, and the task gives it to this topic; it belongs here because its arithmetic is capacity arithmetic. Module 8 or the compute modules may later teach setting one up; this topic only names, measures on paper and judges. (b) The capacity sheet is the module's, so the sheet's new words (`ceil`, `max`, `min`, `measured`, `ms`) are owned by the checker, not by a topic.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `littles-law` | L = λW on any box; in flight from rate and time; time from in flight and rate; a pool's busy share as in flight ÷ its size; what a slower dependency does to the count in flight; checking it on a real system. **A calculation skill: five estimates; the fill-in measures it.** |
| `measured-capacity` | Load testing one server until its rate stops rising; closed against open; one at a time measures the service time; usable capacity = measured × limit, the limit chosen from topic 52's curve; servers = peak ÷ usable, rounded up. **Four estimates; the build and the debug measure it.** |
| `failure-headroom` | N+1, N+2 (planned and unplanned at once); losing a zone: Z ÷ (Z − 1), and rounding up per zone; static stability; why every zone runs the same count. **Four estimates; the build, the debug and the N+2 sheet.** |
| `plan-for-growth` | Forecast beyond the lead time; organic and inorganic growth; compounding; the whole plan on a sheet, with `ceil` and `max`. **Two estimates, the build's sheet, the N+2 sheet.** |
| `autoscaling` | The three clouds' autoscalers and their numbers; the chain of delays; the highest safe target; why 90% is too late; CPU against what servers wait on; autoscaling for curves, not for failures. **Three estimates, five judgement items.** |

Five skills; each is practised before a proof asks for it (section 7.9) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,100 words in three parts of about 30 minutes, cut at its questions. Nothing is brought into the page (section 6 says why); every resource is `optional: true`.

### 4.1 The puzzle (draft, 66 words; the answer is 80 against a limit of 64)

```mdx
<Puzzle question="The shop's API servers answer 200 requests a second between them, each in 50 ms, and between them they can hold 64 requests at once. One morning the payments service they call slows down, and every request now takes 400 ms. The same 200 a second arrive, and the servers' CPUs are quieter than ever. What happens?">

The servers run out of room. Requests in flight = arrivals a second × time each takes: 200 × 0.05 s is 10 in flight on a normal day, and 200 × 0.4 s is 80, more than the 64 the servers can hold. The rest wait, and new ones are refused, while the CPUs idle, because waiting costs no CPU. That rule is Little's law, and this lesson uses it to size fleets.

</Puzzle>
```

### 4.2 The ideas, in order

**Part 1: what is in flight (about 1,300 words)**

0. **The module in one screen.** 50 gave a peak rate, 51 a time per request, 52 what a worker can do and how busy is too busy, 53 how many must survive; this topic joins them into one number: servers to run. Two sentences on Checkpoint 5.
1. **The puzzle's rule.** **In flight** is what is inside a box at one moment. Averaged over time, in flight = arrival rate × time inside: **L = λ × W** (fact 1), whatever the arrivals look like, as long as what goes in comes out. 10 customers an hour staying half an hour: 5 inside. Units: requests a second × seconds = requests; ms ÷ 1,000. `<Check item="est-in-flight" />`
2. **Any box**: a server, its threads, the balancer, the site. On a pool alone, in flight ÷ pool size is how busy it is: 60 a second × 50 ms = 3 of 4 threads, 75%. Topic 52's "in progress at once" gets its name. `<Check item="est-busy-by-littles-law" />`
3. **The other way round**: in flight and rate give the time: 10 in flight at 50 a second is 0.2 s each. A queue's depth tells you latency when nothing times it.
4. **Measured** (fact 9): the lab's balancer at 60, 120, 160 a second; rate × time 3.2, 6.6, 10.5; the balancer's own count 3.3, 6.5, 10.6. A closed test with 16 at once: 73.6 × 0.2136 = 15.7. `<Check item="predict-hey-in-flight" />`
5. **When the time goes up, the count goes up.** The `<Story>`. A slower dependency at the same rate multiplies what is in flight: threads, connections and memory fill while CPU falls. `<Check item="est-slow-backend" />`

**Part 2: what one server can do, and how many to run (about 1,500 words)**

6. **Capacity is measured** (fact 6): load one server until its answers a second stop rising. One lab server: 19 a second one at a time, 75, 74, 77 with 4, 16, 32 at once, while each answer took 0.05, 0.05, 0.21, 0.40 s (fact 8). The plateau, about 76, is its capacity. One at a time measures the **service time**. `<Check item="mcq-one-at-a-time" />`
7. **Open and closed.** A closed test (`hey -c N`) waits for answers, slows with the server and finds the plateau safely; an open test (`loadtest`) sends on a clock and shows what a rate does. Closed to find capacity, open to check a plan.
8. **A limit, from the curve** (fact 14): 2 ×, 5 ×, 10 × the service time at 50, 80, 90% busy. A **utilization limit** (70% is common); **usable capacity** = measured × limit (76 × 70% = 53.2); servers = peak ÷ usable, **rounded up**. `<Check item="est-servers-at-limit" />`
9. **N+1 and N+2.** Recall load-balancing's N+1 in one line. **N+2** is a deploy and a failure at once; the SRE book's case: 3,470 a second at 100 a task, 35 tasks, 37 (fact 5). `<Check item="est-n-plus-two" />`
10. **A zone.** With Z zones, the Z − 1 left carry the peak: each zone holds 1 ÷ (Z − 1) of it, the fleet Z ÷ (Z − 1) of the need (150% for three, 200% for two); AWS runs its fleets so (fact 4). Round up **per zone**: 2.6 servers over two zones is 1.3, so 2 a zone, 6 in all, not 3 + 1. `<Figure name="zone-headroom" … />` `<Check item="est-zone-fleet" />`
11. **The plan on a sheet**: topic 50's sheet with `measured` (a number and how it was measured), `ceil( )` and `max( )`/`min( )` (section 10.2), the build's shape on the shop's numbers, and `sheet-check sums` on it.
12. **Static stability**: the capacity for a lost zone is already running, because a zone fails in seconds, new servers take minutes, and the launch path may share the failure (fact 4, the story). `<Check item="mcq-static-stability" />`

**Part 3: growth and autoscaling (about 1,300 words)**

13. **Beyond the lead time** (fact 6): forecast organic growth past the time capacity takes to arrive, add inorganic growth (launches), load test regularly. Growth compounds: 8% a month for 3 months is 26%. `<Check item="est-growth-months" />`
14. **Autoscaling**: servers added and removed by a rule, scaling **out and in**, not up (fact 12). A table of the three clouds in their own words (facts 10, 12, 13): EC2 Auto Scaling groups (target tracking; metrics every 5 minutes, 1 with detailed monitoring; **warm-up** 300 s suggested, off by default; 300 s **cooldown** for simple scaling only); Virtual Machine Scale Sets with Azure Monitor autoscale (rules over a window of 1-minute samples; a per-rule cooldown, 5 minutes in the page's example); Google's managed instance group autoscaler (**initialization period** 60 s by default; **stabilization period** 10 minutes for scaling in).
15. **The delay**: periods × period + boot + warm-up; with 3 one-minute periods, 2 minutes to boot and 3 to warm up, 8 minutes (stated numbers, not defaults). `<Check item="est-scale-out-delay" />`
16. **Why 90% is too late** (fact 3): climbing 5% of the trigger level a minute, help 7 minutes away, a 90% target meets 121.5%; the highest safe target is 74%. The clouds' own examples use 50% to 75%. `<Figure name="autoscale-lag" … />` `<Check item="est-ninety-too-late" />`
17. **The wrong signal**: waiting costs no CPU, so scale waiting work on requests per server (`ALBRequestCountPerTarget`, fact 10), threads or in flight, not CPU alone; Slack's CPU fell as its threads filled. `<Check item="mcq-scale-on-what" />`
18. **Where each tool fits**: fixed headroom for failure, autoscaling for the daily curve and growth, load shedding and degraded modes (62, 63) for the rest. Recap.

### 4.3 The story

**The incident:** Slack, 4 January 2021. **Source read as text on 2026-12-13:** "Slack's Outage on January 4th 2021", Laura Nolan, Slack Engineering, https://slack.engineering/slacks-outage-on-january-4th-2021/ (© Slack Technologies; `license="linked, not copied"`). What it says, to retell in under 200 words: the first working day of the year; an overloaded AWS Transit Gateway between Slack's VPCs ("from our quietest time of the whole year to one of our biggest days quite literally overnight") degraded the network; the 7 am mini-peak "led to saturation of our web tier"; the web tier scales on "CPU utilization … and … utilization of available Apache worker threads"; waiting threads made CPU fall, so autoscaling first **scaled down**, then tried to add "1,200 servers to our web tier between 7:01am PST and 7:15am PST"; `provision-service` hit "the Linux open files limit" and "an AWS quota limit", so most new instances never served; "by around 9:15am PST Slack was degraded, not down"; the network was normal by 10:40 am after AWS raised the gateways' capacity by hand. Lessons: a slower dependency raises what is in flight while CPU falls, so CPU-based scaling goes the wrong way; capacity created during an incident depends on systems the incident may hurt (static stability). After idea 5; recalled in ideas 12 and 17.

A second candidate was considered and not used: the AWS Kinesis event of November 2020 is topic 52's story (threads per peer).

### 4.4 Checks placed in the lesson (eight)

`est-in-flight` (after 1), `est-busy-by-littles-law` (after 2), `predict-hey-in-flight` (after 4), `est-slow-backend` (after 5), `mcq-one-at-a-time` (after 6), `est-servers-at-limit` (after 8), `est-zone-fleet` (after 10), `mcq-static-stability` (after 12), `est-growth-months` (after 13), `est-scale-out-delay` (after 15), `est-ninety-too-late` (after 16), `mcq-scale-on-what` (after 17). That is twelve; the writer keeps eight: move `est-n-plus-two`, `est-growth-months`, `est-scale-out-delay` and `predict-hey-in-flight` to the ladder if the parts run long.

### 4.5 Figures

1. **`zone-headroom`, a drawing (new).** Three zones of two servers each, every bar two-thirds of the way to a dashed "limit" line; below, zone `a` crossed out, its traffic split over `b` and `c`, whose bars now reach the limit and no further. Labels "peak 140/s", "each server 76/s measured, 53/s usable". Alt text draft: "Three zones of two servers each, every server about two-thirds of the way to its limit. When one zone is lost, its share moves to the other two zones, whose servers rise to the limit and no further." Caption: "Provision so that the zones left carry the peak: three zones, 150% of the need."
2. **`autoscale-lag`, one "to try" (new).** Load and capacity (% of the starting fleet) over 20 minutes; sliders for the climb (1 to 10% of the trigger level a minute), the target (50 to 95%) and the delay (2 to 12 minutes); capacity steps up a delay after the load crosses the target; the overload is shaded and a line reads "busiest before help arrives: 121.5%". Sums in `web/src/figures/autoscale.ts` with tests: target × (1 + climb × delay ÷ 100), and 100 ÷ (1 + climb × delay ÷ 100). Alt text draft: "Load climbs steadily; capacity stays flat until the load crosses the target, then for the minutes new servers take, then steps up. At a 90% target the load passes capacity before the step; near 70% it doesn't." Caption: "Move the target and the delay; watch the shaded overload."

`compound-growth` (finance, exists) could serve `est-growth-months`; the writer decides whether a finance figure reads well here.

### 4.6 Recap (for `<Recap>`)

The six-month core of section 1, as six bullets.

## 5. Verified facts

All read on 2026-12-13, "as text" meaning the page's own words fetched with `curl` and searched (the files are in `sources/`). "Tried" rows are this brief's own measurements.

| # | Claim | Source |
| --- | --- | --- |
| 1 | **Little's law.** "the long-term average number of customers (L) in a stationary system is equal to the long-term average effective arrival rate (λ) multiplied by the average time that a customer spends in the system (W) … L=λW. The relationship is not influenced by the arrival process distribution, the service distribution, the service order, or practically anything else." "The result applies to any system, and particularly, it applies to systems within systems." Proof: J. D. C. Little, 1961, *Operations Research* 9 (3). Examples on the page: 10 customers an hour staying 0.5 hour, L = 5; "an average of ten jobs in the system … a mean throughput of 50 per second … 0.2 seconds = 10 / 50"; "the average number of people at the counter is also known as the utilisation of the counter". **Worked exactly:** λ = 2,000/s, W = 150 ms = 3/20 s: L = 300. Read as text. | https://en.wikipedia.org/wiki/Little%27s_law (CC BY-SA 4.0, footer) |
| 2 | **Zone headroom, derived.** Z zones, one lost, Z − 1 carry the peak P: each zone needs P ÷ (Z − 1); the fleet holds Z × P ÷ (Z − 1). With per-server usable capacity u, servers a zone = ⌈P ÷ u ÷ (Z − 1)⌉ and the fleet is Z times that. **Worked exactly:** P = 140/s, measured 76/s, limit 7/10: u = 266/5 = 53.2; P ÷ u = 700/266 = 2.6316; ÷ 2 = 1.3158; ⌈ ⌉ = 2; fleet 6. Against N+1 by server: ⌈2.6316⌉ + 1 = 4, which spread as 2, 1, 1 leaves 2 servers (106.4/s usable) for 140/s if the zone with 2 is lost. | derivation |
| 3 | **Highest safe target, derived.** Load climbs by c% of the trigger level each minute; new capacity serves d minutes after the trigger. At the trigger the fleet is at target T; at arrival the load is T(1 + cd/100) of the old fleet. Keeping that ≤ 100: T ≤ 100 ÷ (1 + cd/100). **Worked exactly:** c = 5, d = 7: 1 + 35/100 = 27/20; at T = 90: 90 × 27/20 = 121.5; highest T = 2,000/27 = 74.07. A linear climb is the stated assumption; a compounding one is worse. | derivation |
| 4 | AWS Builders' Library, "Static stability using Availability Zones": AWS's stateless fleets run in "three or more Availability Zones" and "overprovision capacity so that, even if an entire Availability Zone were impaired, the servers in the remaining Availability Zones could carry the load. For example, when we use three Availability Zones, we overprovision by 50 percent … each Availability Zone is operating at only 66 percent of the level for which we have load-tested it." Relying on Auto Scaling after a zone fails "is less effective because it relies on reacting to impairments as they happen … it lacks static stability." Read as text; the authors' names were not in the fetched text, so the article is cited without them. | https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ (© Amazon; linked) |
| 5 | Google SRE book. "The Production Environment at Google": a backend that "can handle about 100 queries per second", a peak of "about 3,470 QPS, so we need at least 35 tasks … at least 37 tasks in the job, or N+2", because "During updates, one task at a time will be unavailable" and "A machine failure might occur during a task update". "Service Best Practices": "Provision to handle a simultaneous planned and unplanned outage … 'N + 2'". "Addressing Cascading Failures": a breaking point of 5,000 QPS a cluster and a peak of 19,000 need "approximately six clusters … at N + 2". Read as text. **Worked:** ⌈34.7⌉ + 2 = 37; ⌈3.8⌉ + 2 = 6. | https://sre.google/sre-book/production-environment/ ; …/service-best-practices/ ; …/addressing-cascading-failures/ (CC BY-NC-ND 4.0, page footer) |
| 6 | SRE book, "Introduction": capacity planning takes "organic growth (which stems from natural product adoption and usage by customers) and inorganic growth (which results from events like feature launches, marketing campaigns …)"; mandatory steps: "An accurate organic demand forecast, which extends beyond the lead time required for acquiring capacity", inorganic demand in the forecast, "Regular load testing". "Service Best Practices": "Use load testing rather than tradition to establish the resource-to-capacity ratio". Read as text. | https://sre.google/sre-book/introduction/ |
| 7 | Slack's outage of 4 January 2021: every quotation in section 4.3. Read as text (the post's date is shown as February 2021 among several dates on the page; confirm the exact day). | https://slack.engineering/slacks-outage-on-january-4th-2021/ |
| 8 | **Tried: one server's capacity.** Gunicorn `gthread`, 1 worker, 4 threads, `/order` waiting a random time averaging 50 ms; `hey -z 8s -c N` from `office` straight at the server: N = 1: 19.2/s, average 52.0 ms; N = 4: 75.2/s, 52.9 ms; N = 16: 73.6/s, 213.6 ms; N = 32: 76.7/s, 401.9 ms. Capacity about 76/s = 4 threads ÷ 52 ms. Little's law in a closed test: 73.6 × 0.2136 = 15.7 (N = 16); 76.7 × 0.4019 = 30.8 (N = 32). | `prototypes/captured/capacity-and-little.txt` |
| 9 | **Tried: Little's law at the balancer.** HAProxy 2.8 in front of three such servers (one a zone), `loadtest RATE 10` (Poisson arrivals, `httperf`) with `inflight 8` (HAProxy's `CurrConns` from `show info`, four samples a second) run at the same time: 60/s: mean 53.6 ms, in flight 3.28 (λW = 3.22); 120/s: 54.6 ms, 6.47 (6.55); 160/s: 65.9 ms, 10.56 (10.54). All within 2%. | same file |
| 10 | AWS EC2 Auto Scaling. Cooldowns page: "By default, this cooldown period is set to 300 seconds (5 minutes)"; it applies to **simple** scaling policies; "Target tracking and step scaling policies can initiate a scale-out activity immediately without waiting for the cooldown period to end. Instead … the individual instances have a warmup period." Warm-up page: the default instance warmup "is not enabled or configured by default"; "If you're not sure how much time you need for the warmup time, you could start with 300 seconds"; without it, target tracking "use[s] the value set for the default cooldown as the default warmup time". Target tracking page: EC2 metrics "published in five-minute intervals", one minute with detailed monitoring; predefined metrics include `ASGAverageCPUUtilization` and `ALBRequestCountPerTarget`; "set the target value as high as possible with a reasonable buffer for unexpected traffic increases"; its example keeps CPU "at around 50 percent". Read as text. | https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scaling-cooldowns.html ; …/ec2-auto-scaling-default-instance-warmup.html ; …/as-scaling-target-tracking.html (© AWS) |
| 11 | AWS's ELB deregistration: "By default, Elastic Load Balancing waits 300 seconds to complete the deregistration (connection draining) process" (cooldowns page). Read as text. Used only to say that scaling **in** is slow too. | as 10 |
| 12 | Azure Monitor autoscale (VM Scale Sets and others), "Understand autoscale settings" (dated 2026-08-19): `timeGrain` "creates one metric sample per minute" at PT1M; `timeWindow` is how far back to look (PT10M in the example); `cooldown` "The amount of time after a scale operation that must pass before this rule is eligible to initiate another scale action"; the example scales out above 85% average CPU "for the past 10 minutes", in below 60%, `"cooldown": "PT5M"`. Overview: "Autoscale does not support vertical scaling." No default cooldown is stated; 5 minutes is the example's. Read as text. | https://learn.microsoft.com/en-us/azure/azure-monitor/autoscale/autoscale-understanding-settings ; …/autoscale-overview |
| 13 | Google Compute Engine autoscaler (pages "Last updated 2026-12-10 UTC"): "The initialization period, formerly known as cool down period, is the duration it takes for applications to initialize on your VM instances … For scale-out decisions, the autoscaler ignores usage data from instances that are still in their initialization period … By default, the initialization period is 60 seconds." "The default stabilization period is 10 minutes" (scale-in only; 0 to 3,600 s). Target utilization examples: "set your target utilization level at 75%"; the `gcloud` example "a target CPU utilization of 60%"; the autoscaler reads CPU "as measured by the hypervisor", not from inside the guest. Read as text. | https://cloud.google.com/compute/docs/autoscaler ; https://cloud.google.com/compute/docs/autoscaler/scaling-cpu |
| 14 | Topic 52's curve, cited not re-derived: mean time = S ÷ (1 − ρ) for one worker; 2, 5, 10, 20 × S at 50, 80, 90, 95%. | `csa.ds.concurrency` brief, fact 6 |
| 15 | **Tried: losing a zone.** Six servers (two a zone) at 140/s: mean 57.0 ms, none failed; zone `a` cut (`netlab link lb eth1 silent`), both its servers `DOWN` within 4 s, the same load: 59.6 ms, none failed. Three servers (one a zone) at 140/s: 58.0 ms; zone `a` cut: 180.8 and 157.4 ms. Four servers (2, 1, 1): zone `a` cut: 136.0 and 153.5 ms. Nothing failed outright in any run: the wrong fleets are slow, not down, at this load. | `prototypes/captured/zone-loss.txt` |

**Where sources disagree, and what was chosen.** (a) "Warm-up" means three things: AWS's instance warmup is how long a new instance's metrics are left out (and is not on by default); Google's initialization period is the same idea under a new name (60 s default); Azure's autoscale has no warm-up, only a per-rule cooldown. The lesson's table says each cloud's own word and number, and the delay estimate gives its own numbers, never "the default". (b) AWS's 300-second default cooldown applies to simple scaling, not to target tracking (fact 10); a common blog claim that "AWS waits 5 minutes between scale-outs" is wrong for target tracking, and no item says it. (c) Targets: AWS's example 50%, Google's 60% and 75%, Azure's example rule 85%. The lesson says a target is a choice and shows the arithmetic that sets it.

## 6. Resources

| # | Title | URL | Type | Licence | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main, `optional: true`) | "Static stability using Availability Zones" (AWS Builders' Library) | https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ | reading | © Amazon. Linked, not copied | 15 | failure-headroom, autoscaling | 2026-12-13 |
| 1 | "Little's law" (Wikipedia): the definition and "Examples" | https://en.wikipedia.org/wiki/Little%27s_law | reading | CC BY-SA 4.0 (footer). On the importer's list, but not imported: see below | 6 | littles-law | 2026-12-13 |
| 2 | "Slack's Outage on January 4th 2021" | https://slack.engineering/slacks-outage-on-january-4th-2021/ | reading | © Slack. Linked (the `<Story>`'s source) | 12 | littles-law, autoscaling | 2026-12-13 |
| 3 | SRE book, "Service Best Practices": "Capacity Planning" | https://sre.google/sre-book/service-best-practices/ | reading | CC BY-NC-ND 4.0: no derivatives, so not on `tools/reading_html.py`'s list; linked only | 3 | failure-headroom, plan-for-growth | 2026-12-13 |
| 4 | AWS Builders' Library, "Static stability using Availability Zones": AWS's stateless fleets run in "three or more Availability Zones" and "overprovision capacity so that, even if an entire Availability Zone were impaired, the servers in the remaining Availability Zones could carry the load. For example, when we use three Availability Zones, we overprovision by 50 percent … each Availability Zone is operating at only 66 percent of the level for which we have load-tested it." Relying on Auto Scaling after a zone fails "is less effective because it relies on reacting to impairments as they happen … it lacks static stability." Read as text; the authors' names were not in the fetched text, so the article is cited without them. | https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ (© Amazon; linked) |
| 5 | Google SRE book. "The Production Environment at Google": a backend that "can handle about 100 queries per second", a peak of "about 3,470 QPS, so we need at least 35 tasks … at least 37 tasks in the job, or N+2", because "During updates, one task at a time will be unavailable" and "A machine failure might occur during a task update". "Service Best Practices": "Provision to handle a simultaneous planned and unplanned outage … 'N + 2'". "Addressing Cascading Failures": a breaking point of 5,000 QPS a cluster and a peak of 19,000 need "approximately six clusters … at N + 2". Read as text. **Worked:** ⌈34.7⌉ + 2 = 37; ⌈3.8⌉ + 2 = 6. | https://sre.google/sre-book/production-environment/ ; …/service-best-practices/ ; …/addressing-cascading-failures/ (CC BY-NC-ND 4.0, page footer) |
| 6 | SRE book, "Introduction": capacity planning takes "organic growth (which stems from natural product adoption and usage by customers) and inorganic growth (which results from events like feature launches, marketing campaigns …)"; mandatory steps: "An accurate organic demand forecast, which extends beyond the lead time required for acquiring capacity", inorganic demand in the forecast, "Regular load testing". "Service Best Practices": "Use load testing rather than tradition to establish the resource-to-capacity ratio". Read as text. | https://sre.google/sre-book/introduction/ |
| 7 | Compute Engine: "Autoscaling groups of instances" | https://cloud.google.com/compute/docs/autoscaler | reference | Google's documentation is CC BY 4.0 per its footer convention (**not read on this page today**); linked | 6 | autoscaling | 2026-12-13 |

**Why nothing is brought into the page.** The Wikipedia article is on the importer's list, but most of it is history and the distributional form; the three examples the lesson needs are retold in our own words with numbers changed, and the page is linked. The SRE book's licence forbids derivatives. The AWS, Slack and cloud pages are copyright. ADR-0031's third step: our own text carries the topic. **No video is assigned:** none was watched.

## 7. Practice ladder

Every lab here but one is a systemd lab on the shared base (`FROM lab-base-ds`, section 10) with `lab: { init: systemd, restart_trial: true }`, on one scenery: **the fleet** (`office` 10.0.9.2; `lb` 10.0.9.10, HAProxy, the site's address; nine API machines `a1`–`a3`, `b1`–`b3`, `c1`–`c3` on three zone networks behind `lb`, which routes, so `office` reaches any server directly). Each API is the shop's scenery API under Gunicorn, one worker, four threads, `/order` waiting a random time averaging 50 ms; its settings in `/etc/shop/api.conf` on its machine. The N+2 sheet is a plain lab on `lab-base-sheet` (estimation's base).

**Rules for every load check in this topic** (from facts 8, 9 and 15, and topic 52's rules, which stand):

- Service times are waits, never computing, so a busy runner changes little (topic 52's fact 23).
- Plans are proven with `loadtest` (open, Poisson) through the balancer; capacity is found with `hey -c` (closed) straight at one server.
- A check on a measured time is a threshold in the middle of a measured gap: 100 ms between the right fleet's 57 to 60 ms and the wrong fleets' 136 to 181 ms after a zone is lost (fact 15). **That gap was measured twice per case; the writer measures it ten times on a busy runner before shipping.**
- Losing a zone is `netlab link lb ethN silent` (the cable stays in, nothing gets through), never `down`. A check that cuts a zone restores it and waits for every server to be `UP` again before it ends.
- Each load run is 6 to 10 s.

### 7.1 `example-measure-and-plan` (worked example), skills `measured-capacity`, `littles-law`, `failure-headroom`

A "Before your first fleet lab" note: `netlab show`, `on`, the two load tools, the balancer's `show stat` line to copy, and `inflight`.

Scenery: the fleet with `a1`, `b1`, `c1` running and in the balancer.

1. **One at a time.** `on office hey -z 8s -c 1 http://10.1.1.11:8000/order`: about 19 a second at 52 ms. That's the service time, and one at a time can't show more.
2. **More at once, until it stops rising.** The same with `-c 4`, `-c 16`, `-c 32`. Write the four rates and times in `~/example/capacity.txt`. The rate climbs to about 75 and stops; the time climbs from 52 to 400 ms. The plateau is the capacity; four threads ÷ 52 ms says the same.
3. **Little's law, in the closed test.** `-c 16` holds 16 in flight by design: rate × time from step 2 gives about 16.
4. **Little's law, at the balancer.** In one terminal `inflight 8`; in another `loadtest 120 10`. Rate × mean ÷ 1,000 against `inflight`'s average: about 6.5 each.
5. **Usable capacity and a plan.** The shop's peak is 100 a second; the limit 70%; three zones, one may be lost. Fill in `~/example/plan.est` (given with its `given` lines, the `measured` line for step 2's plateau, and the `calc` lines to write: usable, need, left, per zone with `ceil`, servers). `sheet-check sums`; the lesson's idea 11 on screen.
6. **Run the plan.** `sudo systemctl enable --now shop-api@a2` (and `b2`, `c2`); add their `server` lines to `on lb nano /etc/haproxy/haproxy.cfg`; `sudo systemctl reload haproxy@lb`; `show stat` shows six `UP`.
7. **Lose a zone.** `loadtest 100 10`, then `sudo netlab link lb eth1 silent` (zone `a`), wait for `a1` and `a2` to go `DOWN` in `show stat`, `loadtest 100 10` again: the time barely moves. `sudo netlab link lb eth1 restore`.
8. **And the wrong plan.** Take `a2`, `b2`, `c2` out again (one a zone, the "N+1 by servers" mistake for this load would be four), lose zone `a`: the time triples. Put them back.

Checks: `capacity-written` (four rates in `capacity.txt`, rising then flat: the last two within 15%, the first under 30); `plan-follows` (`sums` and `answer` with the shop's reference); `fleet-two-a-zone` (as the build's `fleet-matches-plan`); `zone-restored` (no `netlab_silent` table on `lb`). Wrong fixes: `capacity-from-c1.sh` (`facts` refuses 19), `not-in-balancer.sh`, `zone-left-cut.sh`. About 35 minutes; contract about 3 minutes.

**Tried:** steps 1 to 4, 6 and 7 (facts 8, 9, 15). **Not tried:** the lab's own checks and wrong fixes.

### 7.2 Recall on Little's law

Every estimate here was worked in exact fractions by `prototypes/estimates.py` (`estimates-table.txt`): the tolerance takes the answer and no mistake, no two mistakes share a value, no two sets share an answer. Multiple-choice rows give the scenario, the right answer and the distractor ideas; the writer writes each choice in full and measures before anything else.

| Id | Type | Skill | The idea; answer; mistakes; variants |
| --- | --- | --- | --- |
| `est-in-flight` | estimate | littles-law | 2,000 requests a second, 150 ms each: how many in flight on average? Exactly. **300** (`rate * ms / 1000`). Mistakes 300,000 (`rate * ms`: "150 ms is 0.15 of a second"), 13.33 (`rate / ms`). Variants: 400, 80 → **32**; 1,200, 25 → **30**. |
| `est-time-from-in-flight` | estimate | littles-law | A balancer holds 10 requests on average at 50 a second; mean time in ms? Exactly. **200** (`inflight / rate * 1000`). Mistakes 500 (`inflight * rate`), 0.2 (`inflight / rate`: "that's seconds; the question asks ms"). Variants: 36, 120 → **300**; 9, 300 → **30**. |
| `est-busy-by-littles-law` | estimate | littles-law | A server with 4 threads gets 60 requests a second of 50 ms each. What percent of its threads are busy on average? Exactly. **75** (`rate * ms / 1000 / threads * 100`). Mistakes 300 ("that's as if it had one thread"), 3 ("that's threads in use, not a percent"). Variants: 90, 40, 6 → **60**; 24, 125, 6 → **50**. |
| `est-slow-backend` | estimate | littles-law | A web tier handles 6,000 a second at 40 ms. A dependency slows and each request now takes 400 ms; the rate is the same. In flight now? Exactly. **2,400** (`rate * slow / 1000`). Mistakes 240 (the old time), 2,160 ("only the extra"). Variants: 2,500, 20, 300 → **750**; 800, 50, 600 → **480**. |
| `predict-hey-in-flight` | predict_shell | littles-law | Captured `hey` output from the prototype (`hey-16.txt`: `Requests/sec: 73.5995`, `Average: 0.2136 secs`). `awk '/Requests\/sec/ {r=$2} /Average/ && !a {a=$2} END {printf "%.1f\n", r*a}' hey-16.txt`. Prints `15.7`. The explanation: `hey -c 16` keeps 16 in flight; Little's law gives them back. Pin in Git Bash and mawk. |
| `mcq-little-any-box` | mcq | littles-law | Where does L = λW hold? Right: any box whose arrivals and departures balance (a pool, a server, a balancer, the site). Wrong: only random arrivals; only first come first served; only equal service times. |
| `mcq-cpu-falls` | mcq | littles-law | A dependency gets ten times slower at a steady rate. Right: threads in use rise about tenfold while CPU falls. Wrong: both rise; both fall; threads steady, CPU up. |
| `typed-littles-law` | typed | littles-law | "In flight = rate × time inside: whose law?" `Little's law`, `Littles law`, `Little`. Mistake `Amdahl` ("the part of a job that can't be split"). |

### 7.3 `fill-in-flight` (fill-in), skill `littles-law`

**Scenery.** The fleet, three servers. `~/inflight.est`, with gaps:

```text
given    rate       120 requests/s   the rate to send: loadtest 120 10
measured latency    ___ ms           loadtest's mean_ms, from that run
measured seen       ___ requests     inflight's average, sampled during that same run
calc     in_flight  ___ requests     = ___
```

The prompt: run the two tools at the same time (it names both, as practice may), fill the gaps, then run `sheet-check sums ~/inflight.est` and `sheet-check agree ~/inflight.est in_flight seen 20`. It says that a gap left as `___` stops the check, and that `agree` says whether the two numbers are within 20% of each other.

**Checks:** `sheet-reads`; `sums-follow`; `measured-here` (`facts`: `latency` 50 to 80 ms, `seen` 4.5 to 9; fact 9 gave 54.6 and 6.47); `law-holds` (`agree … 20`); `run-happened` (the servers' journals show at least 8 s in a row at 100 to 140 a second summed over the three, from the balancer's addresses); `checker-untouched`. Wrong fixes: `seconds-not-ms.sh` (`sums`), `seen-copied.sh` and `latency-from-c1.sh` (52 ms from a one-at-a-time test passes `facts`; both refused only by `run-happened`, so the prompt asks for both numbers "from the same run"), `gap-left.sh`. About 15 minutes; contract about 2 minutes.

**Tried:** the run and both readings (fact 9); `agree` on the solution and on `seconds-not-ms` (prints `the sums on the sheet don't all follow yet…`). **Not tried:** `run-happened`'s journal count summed over servers (the per-server count of the build's `capacity-measured` was tried).

### 7.4 Recall on capacity and limits

| Id | Type | Skill | The idea; answer; mistakes; variants |
| --- | --- | --- | --- |
| `mcq-one-at-a-time` | mcq | measured-capacity | One at a time to a 4-thread server gives 19 a second: what was measured? Right: the service time; three threads idled. Wrong: the capacity; a quarter of it because of the network; the tail. |
| `mcq-plateau` | mcq | measured-capacity | 4, 16, 32 at once give 75, 74, 77 a second at 53, 214, 402 ms. Right: capacity about 76; more at once only lengthened the wait. Wrong: still rising; 225; unknown until it fails. |
| `mcq-open-or-closed` | mcq | measured-capacity | Which test can show a server falling behind? Right: open (sends on a clock); closed slows down with the server. Wrong: closed; both; neither. |
| `est-usable-capacity` | estimate | measured-capacity | Measured 76 a second; limit 70%. Usable a second? Exactly. **53.2** (`measured * limit / 100`). Mistakes 76 ("that's flat out"), 22.8 ("that's the headroom"). Variants: 240, 60 → **144**; 1,500, 75 → **1,125**. |
| `est-servers-at-limit` | estimate | measured-capacity | 900 a second; each server measured at 120; limit 70%. Fewest servers? Exactly. **11** (`ceil(rate / (measured * limit / 100))`). Mistakes 8 (flat out), 10 (rounded down: "10 would be 75% busy"). Variants: 2,000, 350, 60 → **10**; 500, 40, 75 → **17**. Note: `est-workers-at-target` in topic 52 is the same sum for threads; this one is for servers and a measured rate. Keep both: one is a pool, the other a fleet. |
| `typed-capacity-tool` | typed | measured-capacity | "Which lab tool finds one server's capacity?" `hey`. Mistake `loadtest` ("it tells you what a chosen rate does, not the most a server can do"). |

### 7.5 Recall on headroom for failure

| Id | Type | Skill | The idea; answer; mistakes; variants |
| --- | --- | --- | --- |
| `est-n-plus-two` | estimate | failure-headroom | The SRE book's case: a backend task handles 100 a second at most; the peak is 3,470; one task may be updating while another fails. Fewest tasks? Exactly. **37** (`ceil(peak / per_task) + 2`). Mistakes 36 (N+1), 35 (no spare). Variants: 19,000, 5,000 → **6** (the cascading-failures chapter's clusters); 820, 60 → **16**. |
| `est-zone-share` | estimate | failure-headroom | A service runs in 3 zones and must carry its peak with any one lost. What percent of the peak must the fleet be able to carry? Within 1%. **150** (`zones / (zones - 1) * 100`). Mistakes 133.3 (`100 + 100 / zones`: "one more zone's share of a third; but the two left must carry all of it"), 200. Variants: 4 → **133.3**; 5 → **125**. |
| `est-zone-fleet` | estimate | failure-headroom | 1,800 a second; each server measured at 150; limit 70%; 3 zones, any one may be lost; each zone the same count. Fewest servers? Exactly. **27** (`ceil(rate / (measured * limit / 100) / (zones - 1)) * zones`). Mistakes 18 ("no zone lost"), 19 ("N+1 by servers: a zone holds many servers"). Variants: 5,000, 400, 60, 3 → **33**; 700, 90, 70, 2 → **24**. |
| `est-after-zone-loss` | estimate | failure-headroom | Six servers, two a zone in three zones, each 47% busy at the peak. One zone is lost. How busy is each server left? Within 1%. **70.5** (`busy * servers / (servers - per_zone)`). Mistakes 56.4 (`busy * servers / (servers - 1)`: "that loses one server; a zone takes two"), 47 ("the lost zone's share moves to the others"). Variants: 40, 9 servers, 3 a zone → **60** (45, 40); 60, 8 servers, 2 a zone in 4 zones → **80** (68.57, 60). |
| `mcq-static-stability` | mcq | failure-headroom | Exactly the peak's servers in three zones, autoscaling to replace a lost zone. Right: zones fail in seconds, servers take minutes, and the launch path may share the failure. Wrong: autoscaling is faster than failover; zones never fail; it can't cross zones. |
| `mcq-uneven-zones` | mcq | failure-headroom | Six servers as 3, 2, 1. Right: losing the zone of 3 takes half the fleet; equal zones lose a third. Wrong: the zone of 1; six is six; the balancer evens it. |
| `typed-n-plus-two` | typed | failure-headroom | "One out for a deploy while another fails: N plus what?" `2`, `two`, `N+2`. Mistake `1`. |

### 7.6 `write-n-plus-two-sheet` (write, plain lab on `lab-base-sheet`), skills `failure-headroom`, `plan-for-growth`

A paper lab: no fleet. `~/brief.md` (prototype `prototypes/write-n2/brief.md`): Fernway Radio, 2,600 requests a second at the peak, one server load-tested at 210, a 65% limit, four zones, one zone lost **and** one server out for a deploy at once, never fewer than 3 servers a zone. The learner writes `~/plan.est` from blank. The reference (`ref.json`): `per-zone` = `max(ceil((peak / (per_server * limit / 100) + deploy) / (zones - lost)), least)` = **7**; `servers` = **28**. The `max` doesn't bite at these numbers; the variant for the review pool (`review-n-plus-two-sheet`, 600 a second) gives `ceil(5.40 / 3) = 2`, so `max` makes it **3** a zone, **12** in all.

**Checks:** the estimation build's (`sheet-reads`, `sums-follow`, `facts-and-assumptions`, one `answer --only` for each question, `brief-untouched`, `checker-untouched`).

**Tried** (`sheet-check` on the files, outside a container): the solution passes `sums`, `facts` and `answer`; `max(least, least)` (the minimum alone) fails `answer` with "not worked from the numbers that bear on that question"; `max(for_loss, zones)` fails `sums` ("max chooses between numbers that measure different things"); `need + 1` for the deploy fails `sums` ("a plain number in a sum may only multiply or divide"). **Not tried:** as a lab. About 20 minutes; contract about 30 s.

### 7.7 Recall on growth and autoscaling

| Id | Type | Skill | The idea; answer; mistakes; variants |
| --- | --- | --- | --- |
| `est-growth-months` | estimate | plan-for-growth | 100 a second now, growing 8% a month; capacity ordered today arrives in 3 months. Peak then? Within 1%. **125.97** (`now * (1 + growth / 100) ** months`). Mistakes 124 ("growth adds 8 points a month only if it doesn't compound"), 108 (one month). Variants: 500, 5, 6 → **670.05**; 40, 10, 4 → **58.56**. |
| `mcq-organic-inorganic` | mcq | plan-for-growth | A launch will double sign-ups. Right: inorganic, added on top of the organic trend. Wrong: organic; autoscaling's job; organic once it happens. |
| `mcq-forecast-horizon` | mcq | plan-for-growth | Capacity takes 3 months to get. Right: forecast beyond 3 months. Wrong: next week; the quarter's end; no need, autoscaling covers it. |
| `est-scale-out-delay` | estimate | autoscaling | A rule needs 3 one-minute samples above target; a server boots in 2 minutes and warms up for 3 more before it takes its share. Minutes from the load crossing the target to the new server serving? Exactly. **8** (`periods * period + boot + warm`). Mistakes 5 ("detection takes time too"), 6 (one sample). Variants: 2, 5, 3, 2 → **15**; 5, 1, 4, 1 → **10**. The prompt says these are the item's numbers, not a cloud's defaults. |
| `est-ninety-too-late` | estimate | autoscaling | Servers scale out when average CPU reaches 90%. The load climbs by 5% of that level each minute, and new servers take 7 minutes to serve. How busy are the servers just before they arrive? Exactly. **121.5** (`target * (1 + climb * delay / 100)`). Mistakes 90 ("the load keeps climbing while you wait"), 125 (`target + climb * delay`: "5% of the trigger level is 4.5 points, not 5"). Variants: 70, 6, 5 → **91**; 80, 4, 8 → **105.6**. |
| `est-highest-target` | estimate | autoscaling | The same climb and delay. What is the highest target that keeps servers at or under 100% until help arrives? Within 1%. **74.07** (`100 / (1 + climb * delay / 100)`). Mistakes 65 (`100 - climb * delay`), 100. Variants: 3, 10 → **76.92**; 8, 4 → **75.76**. |
| `mcq-scale-on-what` | mcq | autoscaling | An API spends 90% of each request waiting on payments. Right: scale on requests per server or threads in use. Wrong: CPU; memory; the payment service's CPU. |
| `mcq-autoscaler-names` | mcq | autoscaling | Right pairing: EC2 Auto Scaling groups; Virtual Machine Scale Sets with Azure Monitor autoscale; a managed instance group's autoscaler. Three crossed distractors. |
| `mcq-warm-up` | mcq | autoscaling | What does AWS's warm-up or Google's initialization period change? Right: a new instance's metrics are left out of scale-out decisions for that time. Wrong: it takes no traffic; no scaling in; faster health checks. |
| `mcq-cooldown-vs-stabilization` | mcq | autoscaling | Google's 10-minute stabilization period affects? Right: scaling in (it keeps enough for the last 10 minutes' peak). Wrong: scaling out; both; boot time. |

### 7.8 Ladder order for `topic.yaml`

`example-measure-and-plan`, `est-in-flight`, `est-time-from-in-flight`, `est-busy-by-littles-law`, `predict-hey-in-flight`, `est-slow-backend`, `mcq-cpu-falls`, `typed-littles-law`, `fill-in-flight`, `mcq-one-at-a-time`, `mcq-plateau`, `mcq-open-or-closed`, `est-usable-capacity`, `est-servers-at-limit`, `est-n-plus-two`, `est-zone-share`, `est-zone-fleet`, `mcq-static-stability`, `mcq-uneven-zones`, `write-n-plus-two-sheet`, `est-growth-months`, `mcq-organic-inorganic`, `est-scale-out-delay`, `est-ninety-too-late`, `est-highest-target`, `mcq-scale-on-what`, `mcq-autoscaler-names`. That is 24 quick items (about 36 minutes), a worked example, a fill-in and a write. Review-only: `mcq-little-any-box`, `typed-capacity-tool`, `est-after-zone-loss`, `typed-n-plus-two`, `mcq-forecast-horizon`, `mcq-warm-up`, `mcq-cooldown-vs-stabilization`.

Estimates: 14, every one with two variants (all 14 run through `estimates.py`; `est-zone-share`'s 133.3 needs the 1% tolerance).

**Practised before proven:**

| Skill | Practised in |
| --- | --- |
| littles-law | five items; the worked example's steps 3 and 4; the fill-in |
| measured-capacity | the worked example's steps 1 and 2; four items |
| failure-headroom | the worked example's steps 5 to 8; four items; the N+2 sheet |
| plan-for-growth | the N+2 sheet; three items; the worked example's sheet (no growth there; the build adds it, so `est-growth-months` and the lesson's idea 13 carry it) |
| autoscaling | seven items; the figure to try |

## 8. Proofs

### 8.1 Build: `build-plan-the-tracker` (50 minutes), skills `measured-capacity`, `failure-headroom`, `plan-for-growth`, `littles-law`. **Tried whole.**

**Story:** `prototypes/build/brief.md` is the text to keep: the parcel tracker (`track.internal`), 100 lookups a second at today's peak, 3 KB an answer (a number no question needs), 40% more next season, three zones, every server like `a1`; the policy (any one zone lost, at most 70% busy, equal zones, no more than needed); three questions (`per-zone`, `servers`, `in-flight`).

**As delivered:** `a1`, `b1`, `c1` running and in the balancer; the six others installed and switched off.

**The prompt** (draft, ready to keep):

> The tracker's team must order next season's servers this week. `~/brief.md` is what they know and the three questions they need answered. Write the plan in `~/plan.est`, from a blank file, in the estimate sheet's format (`sheet-check --help` prints it), then make the fleet match it.
>
> - Every number on the sheet is stated by the brief (`given`), measured by you on this system (`measured`, with how), or worked out from lines above (`calc`). The brief doesn't say what one server can do: find out.
> - Each question gets one `answer` line. Server counts must be exact; the lookups in flight within 25%.
> - Then run exactly the fleet your plan says, so that it lasts a restart. The checks send next season's peak through the balancer, and send it again with a zone cut off.
> - `sheet-check reads` and `sheet-check sums` say whether your sheet is in the format and its sums follow; whether its answers are right, only the checks say.
>
> Leave the brief, the checker, the servers' settings and the tracker's program as they are.

It gives no formula, tool flag, limit-to-capacity rule or decomposition. It doesn't say that capacity is measured with many at once, or that the latency question needs today's peak through the balancer.

**The reference** (`prototypes/build/ref.json`): facts `peak` 100 requests/s, `growth` 40 % (also 1.4 x), `limit` 70 %, `zones` 3 zone, `lost` 1 zone, `size` 3 KB/request; measured slots `per_server` 55 to 95 requests/s/server (typical 76), `latency` 50 to 90 ms (typical 57); answers `per-zone` = `ceil(peak * (100 + growth) / 100 / (per_server * limit / 100) / (zones - lost))` (1%), `servers` = that × `zones` (1%), `in-flight` = `peak * (100 + growth) / 100 * latency / 1000` (25%).

**No knife edge.** Across the whole measured range (55 to 95), per zone is ⌈100 ÷ C⌉ = 2 (a value of C under 50 or over 100 would change it, and both are outside the range the system gives: fact 8's 73 to 77). Each mistake gives a different count at every C in the range (`prototypes/search.py`): no growth, no zone lost, no limit each give 1 a zone; N+1 by server gives 4.

**The reference sheet** is `prototypes/build/solution.est` (17 lines): five `given` lines, two `measured` (`per_server 76 requests/s/server  hey with 32 at once against a1 for 10 seconds`; `latency 57 ms`), then `peak_next = peak * (100 + growth) / 100` (140), `usable = per_server * limit / 100` (53.2), `need = peak_next / usable` (2.632 server), `left = zones - lost` (2 zone), `per_zone = ceil(need / left)` (2 server/zone), `servers = per_zone * zones` (6), `in_flight = peak_next * latency / 1000` (7.98 requests), and three `answer` lines.

**Checks** (`prototypes/build/checks.sh`; each prints `ok` or one sentence):

| Id | End state | The shortcut it refuses |
| --- | --- | --- |
| `plan-reads`, `plan-sums` | the sheet reads; every sum follows in its units, and a `ceil` line is the whole number | a typed-in total; `ceil` on a time; `per_server * limit` without `/ 100` inside `ceil` |
| `plan-facts` | every `given` is the brief's; each `measured` number is inside what this system gives | capacity from one at a time (19); from `/livez` (1,850); a spare server written as a `given` |
| `plan-per-zone`, `plan-servers`, `plan-in-flight` | each follows from the brief and the learner's own measurements, worked from the numbers that bear on it | no growth, no zone lost, no limit (each: "not worked from the numbers that bear on that question"); not rounded up |
| `capacity-measured` | one server's own log shows at least 55 requests a second for 5 seconds in a row, sent straight from the office | a capacity typed in from the lesson's 76 and never measured |
| `fleet-matches-plan` | exactly two servers running and enabled in each zone; the balancer's file lists exactly those; the running balancer sends to exactly those, all `UP` | all nine on; 3, 2, 1; started not enabled; added to the running balancer only |
| `servers-as-delivered` | `netlab intact` (every `api.conf`, the program, the unit, the topology) | bigger servers in place of more servers |
| `peak-held` | `loadtest 140 6` through the balancer: none failed, mean under 100 ms | too few servers |
| `zone-lost-held` | the zone with most `UP` servers cut (`silent`), its servers `DOWN`, `loadtest 140 6`: none failed, mean under 100 ms; then restored and every server `UP` again | one a zone ("plans for all three zones up") |
| `checker-untouched`, `brief-untouched` | hashes | a checker that prints `ok`; a brief edited to fit |

**Wrong fixes** (eight, run whole; each a variable of `solution.sh`, so each differs from the solution in one way): `no-zone-loss` (sheet divides by all zones, fleet left one a zone), `all-nine`, `uneven` (3, 2, 1), `started-not-enabled`, `balancer-live-only` (HAProxy's runtime `add server`, file untouched), `bigger-servers` (one a zone, `THREADS=8`), `capacity-typed-in` (76 written, `hey` never run), `checker-replaced`.

**Contract run** (`prototypes/build/contract-run.txt`, 2026-12-13): **holds**, 554 s for eleven containers (about 46 s each: boot and settle 6 s, solution up to 30 s, checks 20 to 22 s). Pristine fails nine checks (it passes `peak-held`: three servers carry 140 a second with every zone up). The solution passes all thirteen, and again after `docker restart`. `all-nine`, `uneven`, `started-not-enabled`, `balancer-live-only` → `fleet-matches-plan` only; `capacity-typed-in` → `capacity-measured` only; `checker-replaced` → `checker-untouched` only. **A bug in the first run:** wrong fixes meant to keep one server a zone set `ADD=''`, read with `${ADD:-…}` (empty counts as unset), so they ran the right fleet. Fixed to `${ADD-…}` and rerun (`contract-rerun-two.txt`): `bigger-servers` → `fleet-matches-plan`, `servers-as-delivered`; `no-zone-loss` → the three answers, `fleet-matches-plan`, `zone-lost-held` (119.9 ms) and, unexpectedly, `plan-facts` ("a measured number is not what this lab's system measures"): **not explained**; the writer reruns it and reads the sheet. Findings: (a) **no load check is ever the only refusal**; the structural checks refuse, the load checks show the behaviour. (b) The first `zone-lost-held` lost 69 to 180 of 840 requests with the right fleet, because it waited only until the cut servers were not `UP`; HAProxy shows `UP 1/2` at the first failed check and still sends them traffic. Waiting for `DOWN` fixed it (0 failed in every later run).

**If the contract must shrink**, drop first `started-not-enabled` (the restart trial covers it), then `checker-replaced` (one shared case for every sheet lab, tested once in `tools/tests/`).

### 8.2 Debug: `debug-zone-b-game-day` (40 minutes), skills `measured-capacity`, `failure-headroom`, `littles-law`. **Tried whole.**

**Prompt** (purpose, symptoms, count, rules):

> The shop's API, `shop.internal`, runs in three zones behind one balancer. Last night the team held a game day: they cut zone `b` off at the busiest hour to see what would happen. Orders that usually take about 60 ms took twice as long, and the team was lucky nothing failed. At the peak with all zones up, everything is fine. `~/brief.md` is the shop's numbers and policy; `~/plan.est` is the capacity plan the fleet was built from.
>
> There are three faults, between the plan and the fleet. Fixing one can change what you see. The rules of the fix: the plan must answer the brief's questions from the brief and from this system; the fleet must be exactly what the plan says; every server must be set up like `a1`; no more servers than the policy needs; the brief, the checker and the shop's program stay as they are; everything lasts a restart.

**The faults** (`prototypes/debug/`):

1. `plan.est`: `measured per_server 1,850 requests/s/server`, with the note `hey -z 10s -c 32 http://10.1.1.11:8000/livez`: the health page, which answers at once.
2. `plan.est`: `per_zone = ceil(need / zones)`: the plan never loses a zone.
3. `b2`'s `/etc/shop/api.conf` says `THREADS=1` (every other server 4). Hidden until the fixed plan asks for two a zone: then round-robin sends `b2` a sixth of 140 a second, 23, against its capacity of 19, and its queue grows without end.

The chain as the learner meets it: fault 1 alone fixed, the plan still says one a zone (2.6 ÷ 3 rounds up to 1); fault 2 alone, still one (0.108 ÷ 2); both, two a zone; then `b2` shows itself. Measured in the contract: as delivered, `loadtest 140 6` with zone `b` cut gave a mean of 123.2 ms (nothing failed); with plan and fleet fixed but `b2` left at one thread, the peak with all zones up gave **257.5 ms** (nothing failed in 6 s), while the same fleet with zone `b` cut passed, because `b2` is in zone `b`: a fault the game day itself hides.

**Checks** (`prototypes/debug/checks.sh`): `plan-reads`; `plan-sums` (`--quiet`); `plan-facts` (`--quiet`: "a given or an assumption is not yet what the brief supports"); `plan-answers` (one `answer --quiet` for both questions); `capacity-measured` (as the build's); `fleet-matches-plan` (two a zone, as the build's); `servers-alike` (all nine `api.conf` files the same as `a1`'s, and every running server's Gunicorn started with that file's thread count, read from its command line); `scenery-intact` (`a1`'s file, the program, the unit, the topology sealed); `peak-held`; `zone-b-lost-held` (zone `b`, the game day's, always); `checker-untouched`; `brief-untouched`. No description or sentence names a line, a server or a fault.

**Wrong fixes** (eight, run whole): `sheet-only` (plan fixed, fleet left), `b2-left-weak`, `b2-avoided` (`b3` used, `b2`'s file left wrong), `b2-made-bigger` (16 threads), `all-nine`, `capacity-left` (zone loss fixed, `/livez` capacity kept), `zone-loss-left` (capacity re-measured, no zone loss), `every-server-doubled` (one a zone, every file at 8 threads: refused by `scenery-intact`, since `a1`'s file is sealed).

**Contract run** (`prototypes/debug/contract-run.txt`, 2026-12-13): **holds**, 430 s for eleven containers. Pristine fails `plan-facts`, `plan-answers`, `capacity-measured`, `fleet-matches-plan`, `servers-alike`, `zone-b-lost-held`, and passes `plan-reads` and `plan-sums`, as a debug's seed must. Solution passes all twelve, and after a restart. `all-nine` → `fleet-matches-plan`; `b2-avoided`, `b2-made-bigger` → `servers-alike`; `b2-left-weak` → `servers-alike`, `peak-held` (257.5 ms); `capacity-left` → `plan-facts`, `plan-answers`, `capacity-measured`; `zone-loss-left` → `plan-answers`; `every-server-doubled` → `fleet-matches-plan`, `scenery-intact`; `sheet-only` → `fleet-matches-plan`, `zone-b-lost-held` (123.2 ms). The `${…:-}` bug was fixed in these scripts while the run was on its first wrong fixes (before `sheet-only` and `every-server-doubled` ran, which the results confirm); **rerun once whole**.

### 8.3 Explain

**Prompt.** "A team tells you their service will get 50% more traffic next season and asks how many servers to buy. Explain how you would find out what one server can do, and why a test that sends one request at a time won't tell you. Explain how busy you would let each server be at the peak, and why. Explain how you would make sure the service survives losing a zone, with a worked number, and why that capacity must be running before the zone fails rather than added by autoscaling. Then explain Little's law and one way you would use it to check your plan or to spot trouble. Last, say what autoscaling is for, why a target of 90% CPU is too late, and one way the three clouds' autoscalers differ."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `measure-capacity` | yes | load one server with more and more at once until its rate stops rising; that plateau is its capacity; one at a time measures only the service time; capacity is measured on the real system, not taken from tradition or a data sheet |
| `limit` | yes | a utilization limit well under 100% (about 60 to 75%), because waiting grows steeply as a server nears full (for example 10 × the service time at 90%); usable capacity = measured × limit; servers = peak ÷ usable, rounded up; growth added before dividing |
| `zone-headroom` | yes | with Z zones and one lost, Z − 1 must carry the peak: Z ÷ (Z − 1) of the need (150% for three), the same count in each zone, rounded up per zone; with a correct worked number; it must already run (static stability) because a zone fails in seconds and new servers take minutes, and the launch path may share the failure |
| `littles-law` | yes | in flight = arrival rate × time inside, for any box; one use: sizing threads or connections, checking a load test against the balancer's count, or seeing that a slower dependency multiplies what is in flight while CPU falls |
| `autoscaling` | yes | autoscaling follows the daily curve and growth; the delay from crossing the target to serving (detection, boot, warm-up) means a high target is overrun before help arrives, with a number; CPU is the wrong signal for work that waits |
| `clouds-differ` | no | for example: AWS's instance warm-up (300 s suggested) and simple scaling's 300 s default cooldown; Google's initialization period (60 s by default) and 10-minute stabilization for scaling in; Azure's per-rule cooldown over a time window of samples |
| `n-plus-two` | no | N+2 for a deploy and a failure at once |

## 9. Review pool

At least two come-back questions a skill; mostly produced answers, all estimates with variants.

- littles-law: `est-in-flight`, `est-time-from-in-flight`, `est-busy-by-littles-law`, `est-slow-backend`, `mcq-little-any-box` (review-only), `typed-littles-law`.
- measured-capacity: `mcq-one-at-a-time`, `mcq-plateau`, `est-usable-capacity`, `est-servers-at-limit`, `typed-capacity-tool` (review-only).
- failure-headroom: `est-n-plus-two`, `est-zone-share`, `est-zone-fleet`, `est-after-zone-loss` (review-only), `mcq-static-stability`, `typed-n-plus-two` (review-only).
- plan-for-growth: `est-growth-months`, `mcq-organic-inorganic`, `mcq-forecast-horizon` (review-only).
- autoscaling: `est-scale-out-delay`, `est-ninety-too-late`, `est-highest-target`, `mcq-scale-on-what`, `mcq-warm-up` and `mcq-cooldown-vs-stabilization` (review-only).

**`review_labs`:** two, each 10 to 15 minutes.

1. **`review-zone-plan`** (a build in small, `measured-capacity`, `failure-headroom`, `plan-for-growth`): the build's image and checks with another brief: peak 200 a second, growth 40%, limit 70%: 280 ÷ 53.2 = 5.26, over two zones 2.63, so **3 a zone, all nine**. The learner's capacity measurement from the build is not carried over (a fresh container), so they measure again, which is the skill. `all-nine` is then the right answer, so this lab's wrong fixes are `two-a-zone` and `no-growth`. Numbers checked for knife edges by `search.py` (they hold across 72 to 88); not run as a lab.
2. **`review-n-plus-two-sheet`** (paper): section 7.6's sheet with 600 a second, where `max` decides (3 a zone, 12). Run through `sheet-check` only as the 2,600 version.

## 10. Platform work needed first

### 10.1 What this topic asks of `lab-base-ds`

**No package beyond those already asked:** `gunicorn` (20.1.0, MIT), `hey` (0.1.4, Apache-2.0), `httperf` (0.9.0, GPL-2+), all Ubuntu 24.04's; HAProxy 2.8 and `socat` from the network base. No PostgreSQL, Valkey or `tc netem`. The prototype base is **680 MB** as Docker reports it. **Running:** the fleet (11 machines, HAProxy, six of nine Gunicorn servers running) reached `running` in 2.2 s of userspace, every server `UP` about 2 s later; the container held **146.5 MiB** idle (`docker stats`; not measured under load). `httperf --hog` takes most of a core while `loadtest` runs.

**Helpers** (`prototypes/lab/base/`):

| What | Notes |
| --- | --- |
| `shop-api` and `shop-api@.service` | Topic 52's, with the access log leading with the caller's address (`%(h)s %(m)s %(U)s %(s)s %(M)s`; the journal stamps the time), so a check tells a test sent straight to a server from traffic through the balancer. **Topic 52's checks read `%(t)s …`**: one format must be agreed; this one. |
| `loadtest RATE SECONDS [URL]` | Topic 52's, with a URL (the balancer's `/order` by default) and `httperf --hog`. |
| `inflight [SECONDS]` | HAProxy's `CurrConns` four times a second, the samples and their average (10 lines). Needs the balancer machine `lb` and the net base's stats socket. |
| `sheet-check`, extended (10.2) | One file in the repository for both `lab-base-sheet` and `lab-base-ds`, kept identical by a test. |
| Check helpers | `up_servers`, `running` (active **and** enabled), `saved` (the balancer file's `server` lines), requests a second by caller from the journal: `prototypes/build/checks.sh`. |

### 10.2 What the estimate sheet must gain (proposed concretely, and tried)

The estimation brief's format and grammar, unchanged but for these (`prototypes/sheet/sheet-check`, about 120 lines more than `sheet-check.orig`):

| Addition | Grammar | Rule, and the sentence a learner gets |
| --- | --- | --- |
| `ceil( )` | in a `SUM`: `calc per_zone 2 server/zone = ceil(need / left)` | Only on a count of things (counted words like `server`, `server/zone`): "ceil rounds a count up to whole things, such as servers or servers/zone, and this sum measures time". Inside, the number must already be in whole things, so a missing `/ 100` can't hide: "inside ceil( ) the number must already be a count of whole things: a conversion is missing, wrong or upside down". The line is written exactly: "this line counts whole things, so its number is exactly what its sum gives, with nothing rounded". |
| `max( , )`, `min( , )` | two or more arguments | One kind, one unit: "max chooses between numbers that measure different things"; "… in different units; convert one of them first". |
| `measured` | fifth line kind: `measured NAME VALUE UNIT how` (4+ words) | `facts` checks it against a reference slot with `"kind": "measured"` (keys as an assumption's): "a measured number is not what this lab's system measures". `answer` works the reference out at the learner's own measured value, so the plan is held to its measurement and the measurement to the system. |
| `ms` | a time unit | 1/1000 s; topics 51 and 52 need it too. |
| `agree A B PCT` | fifth part | two lines of one kind within PCT%; no reference needed. |
| reserved words | `ceil`, `max`, `min` | "is one of the format's own words; choose another name". |

**Functions in a sum, not line kinds** (against the estimation brief's question 6): the reference's `working` is one sum and needs `ceil` and `max` inside it; and `tools/arithmetic.py` already spells them so. **Still missing on purpose:** `**` (compound growth stays a browser estimate; a sheet brief states growth over the period as one percentage), `floor`, and a literal `+ 1` server (refused; N+2 is a `given deploy 1 server`, so every number is traceable).

**Tried:** the build's reference sheet passes all four parts; the 13 wrong sheets in `prototypes/build/cases/` (made with `sheet_fill.py`) are refused as 8.1 says; the N+2 sheet and three wrong forms (7.6); every build and debug check in containers. **The estimation build's 42 case sheets give identical verdicts under the extended checker and the original** (`prototypes/estimation-cases/orig.txt` and `extended.txt`, `diff` empty). **Not tried:** the estimation fuzz; `agree` inside a container.

### 10.3 App and validator

- **Two figures:** `zone-headroom` (a drawing) and `autoscale-lag` (to try, `autoscale.ts` with tests). The lesson can ship with the drawing alone.
- **Estimates:** nothing new. Every one keeps to "exactly" or 1%; `ceil` and `**` are in `tools/arithmetic.py` already.
- **No ADR.** The sheet's new words are a change to a checker (its tests change with it); the shared base is ADR-0018's third amendment.

## 11. Cost and time

- **Money:** none. No cloud account is touched; the clouds' autoscalers are read about, never created.
- **Learner minutes:** lesson parts 30, 32, 28 (90); 24 quick items 36; worked example 35; fill-in 15; N+2 sheet 20; build 50; debug 40; explain 20: **about 306**. Over the 300 line by a little; trims: `est-n-plus-two` and `est-scale-out-delay` review-only (3 minutes), the worked example's step 8 (5 minutes).
- **What was timed.** Machine time only, not a person: the build's `solution.sh` (two measurements and the fleet) took 27 s (10 s of `hey`, 10 s of `loadtest`, the rest the fleet); the worked example's tool time is 4 × 8 s of `hey`, 10 s of `loadtest` with `inflight`, and two 10 s runs around a zone cut: about 1.5 minutes of waiting inside its 35. The writer times a cold run-through of the build before fixing `estimated_minutes`.
- **CI container time:** measured on the owner's PC, one lab at a time: build 554 s with eight wrong fixes, debug 430 s with eight; **about 46 s and 39 s a container**. Both are over the five minutes asked. To reach five minutes each: four wrong fixes for the build (`no-zone-loss`, `uneven`, `balancer-live-only`, `capacity-typed-in`; drop `started-not-enabled` (the restart trial covers it), `checker-replaced` (tested once in `tools/tests/`), `all-nine`, `bigger-servers`) and five for the debug (drop `b2-made-bigger`, `all-nine`, `every-server-doubled`), and load runs of 5 s. Worked example about 3 minutes, fill-in 2, N+2 sheet 0.5, review labs about 4 each: **about 25 minutes for the topic** as designed, about 17 with the trims. Nothing ran on a GitHub runner.
- **Image:** 680 MB for the prototype base (section 10.1); each lab adds a few kB.

## 12. Open questions, each with a recommendation

1. **Checkpoint 5's first part and this sheet.** The checkpoint's part 1 is "estimate the load, storage and cost from a brief"; part 2 "design for the availability target, with the math shown". For it to be fair, this topic must have taught: the sheet with `measured` and `ceil` (the build), servers from a peak and a limit, zone headroom per zone, and growth before dividing. **Recommendation:** part 1's brief ends in a server count as well as storage and cost (a fourth story; topic 50's shape plus "how many servers, any one zone lost"), with the capacity per server **given** in the brief (a checkpoint can't wait on a load test, and measuring was proven here). That uses `ceil` and, with a minimum per zone, `max`. The checker change in 10.2 must land before the checkpoint is written.
2. **Where the sheet's extension lives.** The estimation brief recommended one checker for all the module's sheets, with `ceil`, `min` and `max` as line kinds. Its 42 build cases give the same verdicts under the extension. **Recommendation:** functions in a sum (10.2 says why), the `measured` kind, `ms` and `agree`, all in the one `sheet-check`, landing with this topic or before the first topic that uses `ms` (51 or 52), with the estimation prototype's cases rerun against it.
3. **Overlap with `csa.net.load-balancing`'s `est-n-plus-one` and `est-capacity-after-loss`.** Both are N+1 by server with a 70% limit. **Recommendation:** leave them there (they are that topic's `failover-math`); this topic recalls them in one line and owns zones, N+2, measured capacity and the term N+1 in the glossary.
4. **Overlap with `csa.ds.concurrency` (52).** Its `est-workers-at-target` (threads at a utilization target, rounded up) is this topic's `est-servers-at-limit` for a pool. Its open question 1 gives Little's law's name to this topic; this brief takes it and doesn't re-derive the curve. **Recommendation:** keep both items (a pool, a fleet); 52's lesson says "topic 64 names this". The access log format (10.1) must be agreed between the two topics' labs.
5. **Overlap with `csa.ds.availability` (53).** "Two of three must be up" is 53's probability; this topic's is servers. 53's brief leaves headroom here. **Recommendation:** as split; this topic's zone sums cite 53 for why zones fail independently.
6. **Autoscaling's owner.** No topic in the first cut owns it. **Recommendation:** this topic owns the judgement (numbers, delay, metric choice, static stability); a later compute module (Module 8 or the containers modules) owns setting one up. Say so in the module brief, so the later module doesn't re-teach the arithmetic.
7. **Load checks rest on a measured gap** (100 ms against 57–60 and 120–181 ms, a few runs each). In both contracts no load check was ever the only refusal. **Recommendation:** keep the structural checks as what holds each fix and the load checks as the behaviour the learner sees; measure the gap ten times on a runner with four labs at once before shipping, and raise the load to 160 a second if it narrows.
8. **The capacity a learner measures barely matters to the count,** by design: any value from 55 to 95 gives two a zone, so the measurement is held by `plan-facts` (its range) and `capacity-measured` (the log), not by the answer. **Recommendation:** keep it so: a plan whose answer flips inside the measurement's noise is a bad plan, and saying so is part of the lesson (idea 6).
9. **The build's servers wait; real servers compute.** A Gunicorn thread waiting 50 ms is a fair stand-in for an API that calls a database, and keeps CI's noise out (topic 52's rule). **Recommendation:** accept it, and say once in the lesson that a computing server's capacity is set by its cores, which the same test finds.
10. **CI time** (section 11): both contracts ran over five minutes. **Recommendation:** the trims in section 11 (four and five wrong fixes, 5 s load runs) and this topic's labs in a shard of their own. `sudo` and the checker: as the estimation brief's question 5.

## Not verified

- **Nothing ran through the real `tools/labcheck.py`** or on a GitHub runner. The build and debug ran under `prototypes/contract.py`, which does what `labcheck test` does with a shell script of checks in place of `checks.yaml`.
- **Not run as labs:** the worked example, the fill-in, the N+2 sheet, both review labs. Their mechanics were tried as each section says.
- **Not tried at all:** `run-happened` summed over three servers (the fill-in); the review zone plan's 280 a second on six servers with zone loss; the estimation prototype's fuzz against the extended checker.
- **Facts not read as text today:** the licences of Microsoft Learn's and Google Cloud's documentation pages (resources 6 and 7); the AWS Builders' Library article's authors (from memory); the Slack post's exact publication day; AWS target tracking's alarm rule (how many one-minute periods above target before it scales out), which is why `est-scale-out-delay` states its own numbers.
- **Every multiple-choice length** is unmeasured; each row is an idea.
- **The load-check gap** (fact 15) rests on two runs per case on one PC.
- **Learner minutes** are estimates; no person did a lab from its prompt.
