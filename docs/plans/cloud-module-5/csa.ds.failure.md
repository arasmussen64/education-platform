# Writing brief: `csa.ds.failure` (topic 62), Handling failure

Design only; nothing here is in the repository. Written 2026-12-13. Sources were fetched that day as raw pages with `curl` and stripped to text (`totext.py`; the text is in `sources/`); a fact says "read as text" unless marked. Lab mechanics marked **tried** ran on 2026-12-13 in Docker Desktop 29.10.1 on the owner's PC, in privileged systemd containers started as `labcheck` starts them, `FROM lab-base-net` (built from the repository that day), on a machine shared with other designers' containers. Everything I started has been removed.

Prototypes, under `prototypes/` beside this file:

- `storm/`: the chain (office, edge, api1, api2, stock), its scenery (`bin/`), `experiment.sh` and seven captured runs (`captured/`).
- `storm/build/`: the build's `checks.sh`, `solution.sh`, nine wrong fixes, `contract.sh` (what `labcheck test` does, by hand), `contract-v1.log` with `captured-v1/` (first version, all cases) and `contract-v2.log` with `captured/` (second version, four cases).
- `debug/`: the debug's scenery (orders placed by `POST`), `runs.sh`, `phase.sh`, `captured/`.
- `review/`: the partitioning brief's `design-check` with this topic's `words`, `ref.json`, a reference review and three wrong ones.
- `twopc/`: PostgreSQL 16's `PREPARE TRANSACTION` outliving its coordinator (`captured.txt`).

## 1. What the learner will be able to do

1. Give every call a **timeout** chosen from the dependency's latency percentiles; make a chain's timeouts **nest**; work out what a missing or huge timeout holds up.
2. Decide **whether and where to retry**: transient failures, idempotent requests, **one layer**; work out how layers **multiply**; add **capped exponential backoff with full jitter** and a **retry budget**, so a stutter can't become a **retry storm**; recognise a **metastable failure**.
3. Use a **circuit breaker** (closed, open, half-open) and a **bulkhead**, and say what each costs; read nginx's `max_fails`/`fail_timeout` and HAProxy's `observe layer7` as real breakers, Envoy's "circuit breakers" as the concurrency limits they are.
4. **Shed load**: admission control at the door, queues bounded by what can be served within the caller's timeout, fast rejection, what to drop first.
5. Design **liveness, readiness and startup checks**, and explain how a readiness check on a shared dependency takes every instance out at once.
6. (Recommended to move, section 12) Choose **two-phase commit** or a **saga**.

**The six-month core:** every call has a timeout, inner shorter than outer; retries are selfish, so retry in one place, transient failures of idempotent requests only, with capped exponential backoff, full jitter and a budget of about 10%; three tries at five layers is 3^5 = 243; backoff spreads retries but doesn't remove them, so in an open system only budgets, breakers and shedding lower the load; a queue of requests nobody waits for keeps a server busy and useless; liveness asks only the process, readiness never asks what every instance shares.

## 2. Prerequisites and terms

**`prerequisites:`** `[csa.ds.concurrency]` (52), which reaches 51 and 50: its listen queue, "in progress = rate × time" and the utilization curve, and 51's percentiles (a timeout is chosen from one).

| Builds on | What this topic uses |
| --- | --- |
| `csa.net.load-balancing` | HAProxy, `option httpchk`, `inter`/`fall`/`rise`, `show stat`, reload. Its glossary owns **health check**, **fail open**, **hysteresis**, **draining**; its lesson already shows Yanacek's three kinds of check and a deep check taking the lab's fleet down (`mcq-deep-check`, searched 2026-12-13). Recalled here, never re-taught. |
| `csa.net.http-semantics` | owns **idempotent** and **idempotency key** (glossary, searched). |
| `csa.ds.concurrency` (52) | listen queue, worker, pools, utilization. Its brief hands this topic "what to do when the queue is full". |
| `csa.ds.availability` (53) | single point of failure; its `option redispatch` as one harmless retry. |
| `csa.ds.fallacies` (54) | the review file format (`design-check`). |

**Defined here** (`glossary.yaml`; each searched in `content/topics/*/glossary.yaml` and the Module 5 briefs on 2026-12-13, none defined anywhere): **timeout**, **deadline**, **deadline propagation**, **retry**, **exponential backoff**, **jitter** (alias: full jitter), **retry budget** (alias: retry quota), **retry amplification**, **retry storm**, **metastable failure**, **goodput**, **circuit breaker** (half-open named in it), **bulkhead**, **admission control**, **load shedding**, **bounded queue**, **cascading failure**, **liveness check**, **readiness check**, **startup check** (each with the alias "... probe"). If 2PC stays: **two-phase commit** (2PC), **coordinator**, **in-doubt transaction**, **saga**, **compensating transaction**.

**Owned elsewhere:** Little's law and headroom (64), backpressure and dead-letter queue (61), fallback, degraded mode, fail-fast and fail-safe (63). **Where I disagree with the first cut:** a breaker's open state *is* failing fast, so this lesson says "fail fast" in its everyday sense, never in bold; 63 keeps the glossary word.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `timeouts` | A timeout on every call; choosing it from a percentile plus padding; what a missing one holds (rate × time); nesting; deadline propagation; work done after the caller left. **Calculation: four estimates.** |
| `retries` | Which failures and requests to retry; one layer; layers multiply; capped exponential backoff and full jitter; budgets (SRE's 10%, the AWS SDKs' quota); backoff alone in an open system; metastable failure; reading a chain's retry settings. **Calculation (seven estimates) and doing (worked example, build, debug).** |
| `breakers-and-bulkheads` | Three states and their costs; nginx's and HAProxy's passive breakers; a bounded pool per dependency; Envoy's limits named. |
| `load-shedding` | Admission control; queue bounded at rate × timeout; dead work; 503 and 429 with `Retry-After`; what to shed first; client-side throttling named. **Calculation: four estimates; doing (the fill-in).** |
| `health-checks` | Liveness, readiness, startup with Kubernetes's defaults; liveness never asks a dependency; deep readiness on a shared dependency; Kubernetes fails closed where AWS's balancers fail open; the startup window. **Calculation: two estimates.** |
| `distributed-transactions` | 2PC and the in-doubt participant (PostgreSQL's `PREPARE TRANSACTION`); sagas, compensations, orchestration and choreography, the pivot, no isolation; choosing. **Recommended to move** (section 12, question 1). |

## 4. Lesson plan

About 4,400 words in four parts of about 30 minutes, cut at its questions, with eight `<Check>`s (the rest of the ladder's items join ideas) (a fifth part, about 700 words, if 2PC stays). **The lesson carries everything** (ADR-0031 step 3): no reading on the copyable list fits (section 6).

**Puzzle** (31 words; answer 82):

> `question`: "The stock service slows down for ten seconds, then is perfectly healthy again. The shop's orders keep failing for the next hour, until someone restarts everything. Nothing else broke. How?"
> Answer: "The slow seconds made callers time out, and every layer in front of stock retried. Each order became many tries, more than stock could serve even when healthy, so its queue filled with requests whose callers had already given up. Stock worked flat out answering nobody, timeouts kept firing, and retries kept the load up. The trigger was gone; the retries kept the failure going. That is a metastable failure, and this lesson is about not building one."

**Part 1, timeouts.** (1) Failures are mostly slow, not loud; a waiting caller holds a thread, a connection, memory; in progress = rate × time (52), so a 50 ms call that now takes 10 s holds 200 times as many threads. (2) A timeout on every call, connect and request, from the dependency's percentile at an acceptable false-timeout rate (Amazon's example 0.1%, so p99.9) plus padding (fact 1). The SRE book's arithmetic (fact 9): 1,000 threads, 1,000 requests a second, 5% to a backend that never answers, 100 s deadline: 5,000 threads wanted; a 1 s timeout: 50. `<Check item="est-threads-held" />`. (3) Timeouts nest: the lab's apps (2 s) → edge HAProxy (`timeout server`) → nginx (`proxy_read_timeout` × `proxy_next_upstream_tries`) → stock. nginx at 500 ms × 3 tries can spend 1.5 s behind an edge that waits 1 s: half a second of work for nobody. Each layer's whole time fits inside its caller's. **Deadline propagation**: the first layer sets an absolute deadline, each passes on what is left (SRE: A has 30 s, spends 7, B gets 23); gRPC does it, HTTP proxies don't.

**Part 2, retries and the storm.** (4) Why retry: failures are mostly partial and short; 5% random failures with one retry leave 0.25%. (5) What to retry: transient failures (refused, timeout, 502, 503, 504), never 4xx; only idempotent requests (HTTP semantics' word), since a `POST` may have worked though its answer never came. HAProxy's manual: anything beyond `conn-failure` without "a replay protection mechanism" is "very dangerous" (fact 13); nginx never resends a `POST` already sent unless `non_idempotent` is added (fact 15). `<Check item="mcq-which-to-retry" />`. (6) Retries multiply: five layers of three tries, "243x" (fact 1); the lab: 3 × 4 × 3 = 36. **Measured, run 1:** a 10 s stutter took stock's arrivals from 105 to about 2,300 a second. Retry at one layer ("a single point in the stack"). `<Check item="est-layers-multiply" />`. (7) **The storm that doesn't end** (the lesson's centre). In run 1 stock got its speed back after 10 s, worked at its full 200 a second for the next minute, and **no order succeeded**: its queue held thousands of tries whose callers had gone; **goodput** zero at 100% busy. A **metastable failure**: "a trigger causes the system to enter a bad state that persists even when the trigger is removed" (Bronson et al., via Brooker, fact 6); the cause is the loop (timeouts, retries, a long queue), not the trigger. `<Figure name="retry-storm" />`, `<Check item="mcq-metastable" />`. Story here. (8) Backoff and jitter: wait base × 2^attempt, capped; **full jitter** waits a random time from 0 to that (fact 5; the SDKs' `random(0,1) × min(20 s, base × 2^retry)`, fact 3). Jitter matters when many fail at the same moment: 20,000 phones retrying after exactly 1 s arrive together; over 0 to 4 s, about 5,000 a second. **Measured, run 4:** retries at one layer with backoff and full jitter left the shop just as dead: 3 tries an order is 3 tries an order. `<Check item="mcq-backoff-alone" />`. (9) **Retry budgets**: Google's 10% of requests per client and three tries per request (fact 10); the AWS SDKs' retry quota, 500 tokens, 14 a transient retry, 1 back for a first-try success, retries stop when empty (fact 3; the 2026 behaviour, opt-in with `AWS_NEW_RETRIES_2026=true` today). **Measured, run 5:** 3 tries at the apps only with a 10% budget: about 114 tries a second, back 12 s after the stutter (the dead queue draining).

**Part 3, breakers, bulkheads, shedding.** (10) **Circuit breaker**: closed (count failures), open (fail at once, don't call), half-open (a few trial calls; close or reopen) (fact 18). Costs: "modal behavior" hard to test, recovery that waits for the timer (fact 1). **Measured, run 7:** nginx has one: with its defaults (`max_fails=1`, `fail_timeout=10s`, fact 15) it answered `502` at once ("no live upstreams") and stock got **no** tries for 10 s, emptied its queue, and the trial after the timer found it healthy: back about 1 s after the stutter. The seed's `max_fails=0` (someone's fix for those 502s) switched it off. HAProxy's: `observe layer7`, `error-limit`, `on-error mark-down`, with its health check as the trial (fact 14). Brooker's refinement: break only the retries, or let a token bucket do it (fact 7). `<Check item="mcq-breaker-states" />`. (11) **Bulkheads**: one pool of 64 threads for three dependencies loses all 64 when one hangs (200 calls a second × 2 s = 400 wanted); a bounded pool per dependency: nginx `max_conns` (with a `zone`, else per worker, fact 15), a HAProxy backend's `maxconn`. Envoy's per-cluster "circuit breakers" (connections, pending, requests, retries, 1,024 by default, fact 17) are bulkheads in these words; its outlier detection is the breaker; meshes such as Istio put Envoy beside every service. (12) **Admission control and bounded queues.** **Measured, run 6:** the storm's settings plus `max_conns=4` on nginx's stock line: back within a second. A queue is worth keeping only as far as its last request can be answered in time: 200 a second, callers wait 2 s, so 400; the lab's 2,048-long listen queue held five times that, all dead. SRE: small queues, reject early; LIFO or CoDel serve fresh requests first (fact 9). HAProxy `maxconn` with `timeout queue` (503 when it runs out, fact 14); nginx `limit_req`/`limit_conn` at the front door. `<Check item="est-max-queue" />`. (13) Shed well: a fast `503`, or `429` with `Retry-After`; least valuable work first; clients that throttle themselves (SRE's adaptive throttling, in words). One sentence on the clouds' API gateways' 429s (Module 14 owns them).

**Part 4, health checks.** (14) Recall the load-balancing topic's deep check. (15) **Liveness** ("is this process stuck?", answered by a restart). Kubernetes: "Incorrect implementation of liveness probes can lead to cascading failures. This results in restarting of container under high load" (fact 11); SRE separates "process health checking" from "service health checking" (fact 9). Liveness answers from the process. (16) **Readiness** ("should it get traffic now?", answered by removal). Kubernetes suggests readiness may check "that each required back-end service is available" (fact 11): fine for what one instance owns alone, dangerous for what all share. Every pod unready means a Service with no endpoints: **fails closed**, where AWS's balancers fail open. **Measured, run 2:** a deep `/ready` took both API machines out; the stutter cost 27 s of total outage, front page included; then, with nothing reaching stock, its queue drained and the shop came back by itself: the deep check acted as a clumsy breaker. `<Check item="mcq-deep-readiness" />`. (17) **Startup**: holds the others back until a slow start ends; failureThreshold × periodSeconds covers the worst start (30 × 10 = 300 s); defaults every 10 s, 1 s timeout, 3 failures (fact 12). (18) A table only: who restarts and who removes, on ALB/NLB, ECS, Azure Load Balancer, Container Apps, Google's load balancers, Cloud Run, and Kubernetes on all three (the writer reads each page on the day).

**Part 5 (only if 2PC stays).** 2PC: the coordinator asks every participant to prepare (work durable, locks held, a promise), then to commit. A prepared participant can't decide alone: if the coordinator vanishes it waits, holding its locks (**in doubt**). **Tried** (fact 21): a prepared `order-42` held seat 7's lock through a PostgreSQL restart until `COMMIT PREPARED`; PostgreSQL ships it off (`max_prepared_transactions = 0`) and says it "is not intended for use in applications" (fact 20). Saga: each step commits; a failure runs **compensating transactions**; orchestrated or choreographed; the pivot step; no isolation, so lost updates and dirty reads, countered by a semantic lock (fact 19); every step and compensation retryable and idempotent (61's keys). Choose 2PC inside one system that supports it, few participants, short; a saga across services, teams, providers, people. (Its `<Check>`, `mcq-2pc-or-saga`, would be a ninth: drop `mcq-backoff-alone`'s placement then.)

**Story:** `<Story title="DynamoDB's retry storm, 2015" source="https://aws.amazon.com/message/5467D2/" sourceTitle="Summary of the Amazon DynamoDB Service Disruption and Related Impacts in the US-East Region" license="linked, not copied">`, after idea 7. Read as text (fact 22). The facts to tell: Sunday 20 September 2015, 2:19am PDT, a brief network disruption; storage servers asked the metadata service for their membership at once; memberships had grown (Global Secondary Indexes), so answers took close to the time the servers allowed and, under the simultaneous load, longer; servers that couldn't renew took themselves out and retried; the retries kept the service overloaded, so healthy servers failed their renewals too; about 55% of requests failed by 2:37am; capacity couldn't be added because the overloaded service couldn't take the administrative requests; at 5:06am the team paused requests to it, which "decreased retry activity", added capacity and let servers back; normal at 7:10am. And the console's sign-in hung on "a very long timeout" for a call it didn't need. The lesson: a small trigger, a timeout near normal latency, retries that sustained it, recovery only by cutting load.

**Figures** (none of the 33 in `web/src/figures` shows a chain or a queue): **`retry-storm`**, to try: sliders for tries at three layers, a budget (off, 10%, 20%) and admission control; tries reaching a 200-a-second service before, during and after a 10 s stutter; sums in `storm.ts` with tests; section 5.2's measured runs as dots. **`health-check-kinds`**, a drawing: liveness, readiness, startup, what each asks and what failing does, with readiness's line to a shared database marked "every instance at once".

**Recap** (bullets): the core of section 1, in seven lines.

## 5. Verified facts

### 5.1 Sources (read 2026-12-13, as text unless marked)

| # | Claim | Source |
| --- | --- | --- |
| 1 | Brooker, "Timeouts, retries, and backoff with jitter": a timeout on every remote call, connection and request; choose from the percentile at an acceptable false-timeout rate ("such as 0.1%"), padding where p99.9 is close to p50; retries are "selfish"; "capped exponential backoff"; "five-deep stack ... three retries at each layer ... the load on the database will increase 243x"; "retry at a single point in the stack"; circuit breakers "introduce modal behavior ... difficult to test, and can introduce significant addition time to recovery", so a local token bucket instead (in the AWS SDK since 2016); side effects need idempotency; jitter on all timers; "retrying only when we observe that the dependency is healthy". © Amazon. | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ |
| 2 | Yanacek, "Using load shedding to avoid overload": fetched, **only skimmed**. | https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/ |
| 3 | AWS SDKs, "Retry behavior": modes `standard` (default), `adaptive`, `legacy`; `max_attempts` 3 (DynamoDB 4); transient base 50 ms, throttling 1,000 ms; "delay = random(0, 1) × min(20,000 ms, base_delay × 2^retry)"; quota "500 tokens", "14 tokens" a transient retry, 5 a throttling retry, 1 back for a first-try success; empty: "stops retrying and returns errors directly"; drains above about 22% transient failures. **Banner: "requires opting in until it becomes the default behavior. Set AWS_NEW_RETRIES_2026=true"; otherwise "pre-2026 retry behavior, which differs in backoff timing, retry quota costs".** | https://docs.aws.amazon.com/sdkref/latest/guide/feature-retry-behavior.html |
| 4 | Gabrielson, "Avoiding fallback in distributed systems": Amazon "almost never" uses fallback; untested, can fail, "often make the outage worse". One sentence; 63 owns it. | https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/ |
| 5 | Brooker, "Exponential Backoff And Jitter", AWS Architecture Blog, 4 March 2015: Full, Equal, Decorrelated Jitter; jitter "cut down work substantially"; Equal Jitter "the loser". © Amazon. | https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ |
| 6 | Brooker, "Metastability and Distributed Systems" (2021-05-24), quoting Bronson et al. (HotOS 2021): the definition in idea 7; triggers include "retries, caching, slow error handling paths"; root cause "the sustaining feedback loop, rather than the trigger". The paper was not opened. No licence stated. | https://brooker.co.za/blog/2021/05/24/metastable.html |
| 7 | Brooker, "Fixing retries with token buckets and circuit breakers" (2022-02-28): no retries, N retries ("At 100% failure rate, the system does 1+N times as much work"), adaptive retries (a token bucket: "each success could deposit 0.1 tokens"), a retry circuit breaker; with many clients the breaker trips early and the bucket drains late. | https://brooker.co.za/blog/2022/02/28/retries.html |
| 9 | Google SRE book, ch. 22 "Addressing Cascading Failures": the queue example (10 × the threads at 100 ms: "1.1 seconds"), queues "50% or less" of the pool, LIFO, CoDel, a 503 to shed; "server-wide retry budget ... 60 retries per minute"; "avoid amplifying retries by issuing retries at multiple levels"; deadline propagation (30 s, 7 used); "5% of requests would consume 5,000 threads (50 QPS * 100 seconds)"; "Process health checking ... and service health checking ... are two conceptually distinct operations". **"Licensed under CC BY-NC-ND 4.0"** (footer). | https://sre.google/sre-book/addressing-cascading-failures/ |
| 10 | SRE book, ch. 21 "Handling Overload": client-side throttling with requests, accepts and K (2, or 1.1); "a per-request retry budget of up to three attempts"; "a per-client retry budget ... below 10%"; worst case "just below 3X"; an "overloaded; don't retry" answer. Same licence. | https://sre.google/sre-book/handling-overload/ |
| 11 | Kubernetes, "Liveness, Readiness, and Startup Probes": liveness restarts; "Incorrect implementation of liveness probes can lead to cascading failures"; readiness removes the Pod from EndpointSlices; readiness may check "that each required back-end service is available"; "The default for periodSeconds is 10s". CC BY 4.0. | https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/ |
| 12 | Kubernetes Probe API: `failureThreshold` "Defaults to 3", `periodSeconds` "Default to 10 seconds", `successThreshold` 1 (must be 1 for liveness and startup), `timeoutSeconds` "Defaults to 1 second". Task page: `failureThreshold: 30`, `periodSeconds: 10`, "a maximum of 5 minutes (30 * 10 = 300s)"; last modified June 30, 2026. | https://kubernetes.io/docs/reference/kubernetes-api/workload-resources/pod-v1/ ; https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ |
| 13 | HAProxy 2.8 manual: `retries` counts each `retry-on` event, with a turn-around of min(`timeout connect`, 1 s) on the same server; `retry-on` `none`, `conn-failure` (default), `empty-response`, `junk-response`, `response-timeout`, `0rtt-rejected`, status codes, `all-retryable-errors` (all of those but `none`, with 500, 502, 503, 504); "very dangerous to use any retry-on value beside "conn-failure" and "none"" without replay protection. | https://docs.haproxy.org/2.8/configuration.html |
| 14 | Same: `http-request disable-l7-retry` (for `POST`); server `maxconn` (queues beyond it; "can save fragile servers"; default unlimited); `maxqueue`; `timeout queue` (503, defaults to `timeout connect`); `observe layer4|layer7`; `error-limit` (default 10); `on-error fastinter|fail-check|sudden-death|mark-down`. | as 13 |
| 15 | nginx: `proxy_next_upstream` default `error timeout`; `non_idempotent` ("POST, LOCK, PATCH ... are not passed to the next server if a request has been sent"); `proxy_next_upstream_tries`/`_timeout` default 0 (unlimited). Upstream: `max_conns` (free since 1.11.5; per worker without a shared-memory `zone`); `max_fails` default 1, 0 disables; `fail_timeout` 10 s; a one-server group ignores both. | https://nginx.org/en/docs/http/ngx_http_proxy_module.html ; https://nginx.org/en/docs/http/ngx_http_upstream_module.html |
| 17 | Envoy "Circuit breaking": per-cluster maximum connections, pending requests, requests, active retries ("we recommend using retry budgets"), pools; "1024 connections per cluster" by default. Latest v1.40.2 (2026-10-27), `envoy-1.40.2-linux-x86_64` 106,860,504 bytes (GitHub API). Apache-2.0. Not tried. | https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking |
| 18 | Azure, "Circuit Breaker pattern": Closed, Open, Half-Open ("A limited number of requests ... allowed to pass through"); updated 2025-03-21. Microsoft Learn's CC BY 4.0 not seen in the fetched text: confirm. | https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker |
| 19 | Azure, "Saga distributed transactions pattern": compensable, pivot and retryable transactions; choreography, orchestration; "Lost updates", "Dirty reads", "Fuzzy, or nonrepeatable, reads"; "Semantic lock"; updated 2026-11-07. Bulkhead page updated 2026-03-19 (skimmed). | https://learn.microsoft.com/en-us/azure/architecture/patterns/saga |
| 20 | PostgreSQL 16 `PREPARE TRANSACTION`: state "fully stored on disk"; "not intended for use in applications"; "unwise to leave transactions in the prepared state for a long time"; keep it off with `max_prepared_transactions` 0, "the default". | https://www.postgresql.org/docs/16/sql-prepare-transaction.html |
| 21 | **Tried** (`twopc/captured.txt`, PostgreSQL 16.16-0ubuntu0.24.04.1): prepared `order-42` (an update of seat 7); another session's update with `lock_timeout 3s`: `ERROR: canceling statement due to lock timeout`; after a restart `pg_prepared_xacts` still lists it and the update still fails; `commit prepared 'order-42'` releases it. Default setting: `ERROR: prepared transactions are disabled`. | prototype |
| 22 | AWS, the DynamoDB summary (September 2015): every fact in the story, quoted words included. | https://aws.amazon.com/message/5467D2/ |

Not opened: Brooker's "Will circuit breakers solve my problems?" (16 Feb 2022, linked from fact 7's page), nginx's `limit_req`/`limit_conn` pages (the writer reads them for idea 12), AWS's 7 December 2021 summary (fetched, not read closely), Google Cloud Storage's retry page (searched only), the clouds' probe pages (idea 18). **Where sources disagree:** AWS is wary of breakers and prefers token buckets (fact 1); Azure presents the breaker as the pattern (fact 18); Brooker shows both fail with many clients (fact 7). The lesson gives both, with the lab's measured breaker (fast here, because one nginx sees the whole failure). The SDK's numbers changed in 2026 (fact 3): items carry the date.

### 5.2 Measured: one 10-second stutter, seven configurations (tried)

`storm/`: 100 orders a second; stock with 4 sync workers at 20 ms (200 a second); `stock-stutter 10 300` adds 300 ms a lookup for 10 s (about 12 a second). Arrivals are new connections at stock (nftables `ct state new`); lines are about 1.2 s apart.

| Run | Settings | Tries at stock a second, in the storm | Orders working 15 to 35 s after | Back |
| --- | --- | --- | --- | --- |
| 1 naive | apps 3 tries; edge `retries 3`, `retry-on all-retryable-errors`; nginx three lines, `tries 3`, `max_fails=0`; shallow `/ready` | about 2,300 | 0 of 2,000 (an earlier run: 0 for 65 s) | never in 45 s |
| 2 deep-ready | 1 with `/ready` passed to stock's `/health` | 2,400, then about 1 | 2,000 of 2,000 | after 27 s of total outage, front page included |
| 3 client-only-3 | apps 3; edge `retries 0`; nginx tries 1 | about 310 | 0 | never |
| 4 backoff-jitter | 3 plus backoff 1 s doubling, cap 8 s, full jitter | about 320 | 0 | never |
| 5 budget10 | 3 plus a 10% budget | about 114 | 2,000 | 12 s after |
| 6 shed | 1 plus `max_conns=4` (no zone) | about 22 | 2,018 of 1,998 | 1 s after |
| 7 breaker | 1 with nginx's default `max_fails=1 fail_timeout=10s` | 0 while open | 1,999 | about 1 s after |

### 5.3 Formulas, worked exactly

Layers multiply: 3 × 4 × 3 = 36; 3^5 = 243. Failure after retries (independent): p^tries, 0.05^2 = 0.0025. Budget cap: orders × (1 + budget), 100 × 1.1 = 110. Rate × time: 50 × 100 = 5,000; 200 × 2 = 400. Queue worth keeping: rate × timeout, 200 × 2 = 400. Dead queue drains in queue ÷ (capacity − arrivals): 1,000 ÷ 86 = 11.6 s (run 5 took 12 s; its queue was not measured, so consistent, not proof). Jitter spread: N ÷ window, 20,000 ÷ 4 = 5,000. SDK quota: floor(500 ÷ 14) = 35. Startup window: 30 × 10 = 300 s. SRE throttling: max(0, (requests − K × accepts) ÷ (requests + 1)), (1,000 − 600) ÷ 1,001 = 0.3996.

## 6. Resources

None qualifies for copying: the Builders' Library and the AWS blog are © Amazon; the SRE book is **CC BY-NC-ND 4.0, and "no derivatives" keeps it a link** (content/README.md); Brooker's blog states no licence. Kubernetes's page and Azure's patterns are CC BY 4.0 but each covers one idea of six. **Every resource is `optional: true`**; the lesson says what each adds.

| # | Title | Licence | Minutes | Skills |
| --- | --- | --- | --- | --- |
| 0 | Brooker, "Timeouts, retries, and backoff with jitter" (fact 1) | © Amazon, linked | 13 | timeouts, retries |
| 1 | SRE book ch. 22, "Preventing Server Overload" to "Latency and Deadlines" (fact 9) | CC BY-NC-ND 4.0, linked, never excerpted | 25 | load-shedding, timeouts, health-checks |
| 2 | SRE book ch. 21, "Client-Side Throttling" and "Deciding to Retry" (fact 10) | same | 12 | retries, load-shedding |
| 3 | Brooker, "Exponential Backoff And Jitter" (fact 5) | © Amazon | 8 | retries |
| 4 | Brooker, "Metastability and Distributed Systems" (fact 6) | none stated | 7 | retries |
| 5 | Kubernetes, "Liveness, Readiness, and Startup Probes" (fact 11) | CC BY 4.0 | 10 | health-checks |
| 6 | Azure, "Circuit Breaker pattern" (fact 18) | CC BY 4.0 (confirm) | 15 | breakers-and-bulkheads |
| 7 | Yanacek, "Using load shedding to avoid overload" (fact 2) | © Amazon | 25 | load-shedding |
| 8 | If 2PC stays: Azure "Saga" (fact 19); Kleppmann, *DDIA* ch. 9, "Atomic Commit and Two-Phase Commit" (named, never excerpted) | CC BY 4.0; © O'Reilly | 9 | distributed-transactions |

No video was opened; none is assigned.

## 7. Practice ladder

Chain labs are network labs `FROM lab-base-ds` with `lab: { init: systemd, restart_trial: true }`. Machines: `office` (`shoppers@office`, the customers' apps, scenery set by `/etc/shop/shoppers.conf`), `edge` (`haproxy@edge`), `api1`/`api2` (`nginx@`: the front page itself, the rest passed on), and the dependency (Gunicorn scenery, sealed settings). Names under `.internal` (the prototype used addresses). The learner changes **settings only**. Helpers (section 10): `shop-watch [S]`, `stock-stutter S [MS]`, `stock-blip S [PCT]`. If no earlier Module 5 lab uses this chain, the worked example carries a "Before your first failure lab" note (five machines, the helpers, a stutter ends by itself, `sudo netlab restart` resets).

Multiple choice follows Module 3's rule: the writer writes every choice in full in one shape and measures lengths first.

### 7.1 `example-watch-a-retry-storm` (worked example, about 35 minutes), skills `retries`, `timeouts`, `health-checks`

The chain as run 1. Steps: (1) `netlab show`, `shop-watch 5`; read each layer's retry and timeout lines (`grep` on office's file, `on edge grep ...`, `on api1 grep ...`); multiply 3 × 4 × 3, write `worst 36` in `~/example/notes.txt`. (2) `stock-stutter 10`, `shop-watch 45 | tee ~/example/storm.txt`: arrivals past 2,000; afterwards "stock done" 200 and "ok" 0. (3) Stop `shoppers@office` for 10 s, watch stock go quiet, start it again (DynamoDB's pause; **not tried**). (4) Edge `retry-on conn-failure` (always safe: the request never reached a server), nginx `proxy_next_upstream_tries 1`, reload; stutter: still stuck (run 3). (5) `RETRY_BUDGET=10`, restart the apps; stutter: back in about 12 s (run 5), with why it isn't 0 (the queue), which sets up the fill-in. (6) Deep `/ready` on both API machines (the step gives the two lines), a front-page loop from office, stutter: `503` for about 20 s (run 2); shallow again.

**Checks:** `worst-tries` (36), `storm-seen` (`storm.txt` has `ok` 0 with arrivals over 1,000 after the stutter's end), `budget-in-effect` (the running apps' `/run/shop/config` equals the file: **to add to the scenery**; never file times), `one-layer` (edge `retry-on conn-failure`; `nginx -T` on both says tries 1), `ready-shallow` (each `/ready` answers 200 while the check stops `stock@stock` for a moment, restarted in an `EXIT` trap). **Wrong:** `budget-not-restarted.sh`, `ready-left-deep.sh`, `nginx-one-machine.sh`, `worst-added.sh` (10). **Contract about 2 minutes** (no check makes a storm). **Tried:** steps 1, 2, 4, 5, 6 as runs; checks and step 3 not.

### 7.2 Recall (one row an item; variants as numbers and answer only)

| Id | Type | Skill | The idea, and the answer | Mistakes |
| --- | --- | --- | --- | --- |
| `est-threads-held` | est, exact | timeouts | 1,000 a second, 5% to a dead backend, 100 s timeout: threads held. **5000** `rate * share / 100 * timeout`. b) 400, 10, 30 → 1200; c) 2,500, 2, 60 → 3000 | 50 (no time), 100000 (all requests) |
| `est-nested-timeouts` | est, exact | timeouts | nginx 500 ms × 3 tries behind an edge of 1,000 ms: ms of work after the edge gave up. **500** `per_try * tries - outer`. b) 800, 2, 1,200 → 400; c) 300, 4, 900 → 300 | 1500, 0 |
| `est-deadline-left` | est, exact | timeouts | 2,000 ms deadline; edge 40, API 260; 100 ms margin at each of two hops: stock's time. **1500** `deadline - edge - api - 2 * margin`. b) 1,500, 25, 175, 50 → 1200; c) 3,000, 60, 440, 250 → 2000 | 1700 (no margin), 1960 |
| `est-timeout-from-p999` | est, exact | timeouts | p99.9 180 ms, p50 160, 25% padding on the p99.9. **225**. b) 400, 25 → 500; c) 72, 50 → 108. Review-only | 200 (padded p50), 180 |
| `mcq-timeout-everywhere` | mcq | timeouts | Search calls a "same data centre" map with no timeout; the map hangs. Right: search's threads all wait and search stops too. Distractors: only the tile is missing; the OS closes it in a minute; the balancer keeps search healthy | |
| `mcq-deadline-propagation` | mcq | timeouts | Why pass the time left down the chain? Right: deep layers stop work their caller abandoned. Distractors: every layer gets the same long timeout; faster retries; HTTP refuses fixed timeouts. Review-only | |
| `est-success-with-retries` | est, ±0.01 | retries | 5% random failures, 2 tries: % still failing. **0.25** `(fail / 100) ** tries * 100`. b) 10, 2 → 1; c) 20, 3 → 0.8 | 2.5 (fail ÷ tries), 5 |
| `est-layers-multiply` | est, exact | retries | App 3, gateway 4, service 3 tries: worst-case queries a tap. **36** `app * gateway * service`. b) 2, 3, 5 → 30; c) 4, 2, 3 → 24 | 10 (added), 12 (retries multiplied) |
| `est-storm-load` | est, exact | retries | 100 orders a second, every try fails, apps 3 tries: tries a second at stock. **300**. b) 80, 4 → 320; c) 150, 3 → 450 | 200, 100 |
| `est-budget-cap` | est, exact | retries | Same with a 10% budget: at most. **110** `orders * (1 + budget / 100)`. b) 80, 20 → 96; c) 250, 10 → 275 | 300, 10 |
| `est-jitter-spread` | est, 10% | retries | 20,000 phones, full jitter over 0 to 4 s: retries in any one second. **5000** `phones / window`. b) 9,000, 3 → 3000; c) 48,000, 8 → 6000 | 20000 (no spread), 10000 ("average 2 s") |
| `est-sdk-quota` | est, exact | retries | The 2026 SDK quota, 500 tokens, 14 a transient retry, every call fails: retries before it stops. **35** `floor(bucket / cost)`. No variants (a documented number; the prompt dates it). Review-only | 36 (rounded up), 100 (the throttling cost) |
| `est-aws-243` | est, exact | retries | Five layers, three tries each. **243** `tries ** layers`. b) 4 layers, 2 → 16; c) 3, 4 → 64. Review-only | 15, 81 |
| `mcq-which-to-retry` | mcq | retries | Right: a refused connection, a timed-out `GET`, a `503`. Wrong sets each hide one of: a `404`, a `400`, a timed-out `POST /pay` with no key | |
| `mcq-metastable` | mcq | retries | Stock slow for 10 s, healthy for 50, CPU 100%, no order works. Right: its queue is full of tries whose callers left, and retries keep it full. Distractors: still slow underneath; health checks taking it out; client timeouts too long | |
| `mcq-backoff-alone` | mcq | retries | Backoff with full jitter added, still no recovery. Right: users keep arriving, every order still makes all its tries, later. Distractors: jitter bunches retries; the cap is too low; backoff only works for `POST` | |
| `mcq-where-to-retry` | mcq | retries | Right: one layer, nearest the caller that knows it's safe, with a budget. Distractors: every layer; only the bottom; nowhere | |
| `typed-safe-retry-on` | typed, text | retries | HAProxy's `retry-on` keyword that retries only requests that never reached a server. **conn-failure** | `response-timeout` ("the server may have acted"), `all-retryable-errors` |
| `typed-nginx-tries` | typed, text | retries | nginx directive capping how many servers one request is passed to. **proxy_next_upstream_tries** | `max_fails`, `proxy_next_upstream` |
| `mcq-dynamodb-2015` | mcq | retries | What ended it? Right: pausing requests to the metadata service, cutting the retries, then capacity. Distractors: a rollback; a region failover; longer timeouts. Review-only | |
| `mcq-breaker-states` | mcq | breakers-and-bulkheads | Open for its 10 s; next? Right: a few trial calls; close if they work, else reopen. Distractors: closes fully; stays open until reset; sends to a backup | |
| `mcq-no-live-upstreams` | mcq | breakers-and-bulkheads | nginx logs `no live upstreams`, stock's log is empty. Right: nginx's breaker is failing calls without asking stock. Distractors: stock crashed; network cut; out of worker connections | |
| `mcq-max-fails-zero` | mcq | breakers-and-bulkheads | `max_fails=0` "to stop the 502s"; next stutter? Right: every try still goes to the slow server and the load never eases. Distractors: orders work; nginx retries the 502s; nothing, it's the default. Review-only | |
| `mcq-envoy-breakers` | mcq | breakers-and-bulkheads | Envoy's per-cluster limits are, in this lesson's words? Right: bulkheads. Distractors: health checks; only retry budgets; a three-state breaker. Review-only | |
| `est-stall-threads` | est, exact | breakers-and-bulkheads | 200 calls a second, 50 ms normally, 2 s in a stall: threads wanted. **400** `rate * stall_ms / 1000`. b) 120, 3,000 → 360; c) 500, 1,500 → 750 | 10 (normal time), 200 (rate) |
| `mcq-bulkhead` | mcq | breakers-and-bulkheads | One pool of 64 serves payments, search, reviews; reviews hangs. Right: a bounded pool per dependency. Distractors: 640 threads; faster retries; a cache before payments | |
| `est-queue-wait` | est, exact | load-shedding | 1,000 waiting at 200 a second: the last one's wait, s. **5**. b) 2,400, 300 → 8; c) 900, 150 → 6 | 0.2, 1000 |
| `est-dead-work` | est, exact | load-shedding | Same, callers give up at 2 s: % answered after the caller left. **60** `(queued - rate * timeout) / queued * 100`. b) 2,400, 300, 5 → 37.5; c) 900, 150, 3 → 50 | 40, 0 |
| `est-max-queue` | est, exact | load-shedding | 4 workers at 25 ms, callers wait 500 ms: waiting requests still answerable. **80**. b) 8, 50, 1,000 → 160; c) 2, 10, 2,000 → 400 | 4, 20 |
| `est-drain-time` | est, 5% | load-shedding | 1,000 dead queued, 200 a second served, 114 arriving: seconds to empty. **11.6**. b) 2,000, 300, 220 → 25; c) 600, 150, 100 → 12. Review-only | 5, 8.8 |
| `est-client-throttle` | est, 1% | load-shedding | SRE throttling, 1,000 requests, 300 accepts, K 2: % dropped by the client. **39.96**. Review-only | 70 (rejected share), 30 |
| `mcq-shed-what-first` | mcq | load-shedding | Right: the background stock refresh before any checkout. Distractors: the oldest checkouts; new customers; everything at random. Review-only | |
| `mcq-429-or-503` | mcq | load-shedding | A customer over their rate. Right: `429` with `Retry-After`. Distractors: `500`; `404`; `200` with an error body | |
| `mcq-liveness-asks-db` | mcq | health-checks | Liveness queries the shared database; it slows for a minute. Right: every pod restarts together, adding load as they warm up. Distractors: pods leave the Service but run on; only the slowest restarts; nothing | |
| `mcq-deep-readiness` | mcq | health-checks | Readiness asks stock; stock stutters 10 s; the front page? Right: `503`, both machines out at once (27 s in the lab). Distractors: it works; machines drop one at a time; the edge fails open | |
| `mcq-k8s-fails-closed` | mcq | health-checks | Every pod unready. Right: no ready endpoints, requests fail; no fail-open. Distractors: sends to all; to the last unready; restarts them. Review-only | |
| `typed-restart-probe` | typed, text | health-checks | The probe whose failure restarts the container. **liveness** (also `liveness probe`) | `readiness` ("takes it out, no restart"), `startup` |
| `est-startup-window` | est, exact | health-checks | Every 10 s, 30 failures allowed: seconds to start. **300** `threshold * period`. b) 5, 24 → 120; c) 15, 12 → 180 | 40, 30 |
| `est-liveness-detect` | est, 5% | health-checks | Every 10 s, 1 s timeout, 3 failures; deadlock just after a pass: seconds to restart. **30** `threshold * period`. b) 5, 4 → 20; c) 20, 3 → 60. Review-only; check the kubelet's timing on the day | 33 (HAProxy's sum), 10 |
| `mcq-startup-why` | mcq | health-checks | A 4-minute start, liveness allows 30 s. Right: a startup probe of 4 minutes, liveness kept strict. Distractors: liveness at 4 minutes; no liveness; readiness only | |
| `mcq-cloud-who-restarts` | mcq | health-checks | Which restarts on a failed check? Right: a Cloud Run or Container Apps liveness probe. Distractors: a target group, an Azure LB probe, a Google backend health check. Review-only | |

### 7.3 `fill-admission-control` (fill-in, about 25 minutes), skills `load-shedding`, `breakers-and-bulkheads`

The chain with the apps right (3 tries, 10% budget) and nothing else: back 12 s after a stutter (run 5) because stock's queue fills. The prompt gives stock's numbers (4 workers, 20 ms) and asks that stock never be offered more lookups at once than it can start, across both API machines, the rest refused at once. Gaps in each API machine's `upstream stock { zone stock ___; server stock.internal:8000 ___=___; }` and the edge's `timeout queue ___` (at most 1 s). The prompt says the first three stop nginx loading when empty, a wrong number loads. **Checks:** `config-loads` (`nginx -t`, `haproxy -c`), `stock-never-queued` (a check-time 6 s stutter; stock's `Recv-Q` on 8000 every 0.5 s stays ≤ 2), `back-at-once` (95% from 2 s after), `refused-fast` (an order from office during the stutter answers in under 0.6 s), `budget-untouched`. **Wrong:** `per-worker-limit.sh` (no zone), `limit-8.sh`, `queue-30s.sh`, `limit-on-edge-only.sh` (if it passes, it is a second right answer and is dropped). **Not tried as a lab**; `max_conns` is run 6 without `zone`. Contract about 3 minutes.

### 7.4 `write-review-the-ticket-sale` (write, plain lab with `design-check`, about 30 minutes), skills `retries`, `timeouts`, `load-shedding`, `health-checks`

Practice for Checkpoint 5's part 3. `~/design.md`, a concert-ticket sale in ten elements; `~/review.txt` in the fallacies topic's format (`finding E FLAW because ...`, `sound E because ...`, `sum E NUMBER UNIT`) with seven flaw words: `amplified-retries no-timeout timeout-order no-jitter unsafe-retry unbounded-queue deep-check`.

| E | The element (the writer sets each in two or three sentences of fact) | Reference |
| --- | --- | --- |
| E1 *(sum, x)* | App 3 tries, gateway 4, ticket service 3 against the seat database | amplified-retries; 36 x |
| E2 *(sum, retries)* | Every app retries after exactly 1 s, then 2 s; 200,000 fans press Buy at 10:00:00 and 40% of first tries fail: retries in the second from 10:00:01 | no-jitter; 80,000 |
| E3 | Database statement timeout 2 s; ticket service waits 5 s; gateway waits 3 s | timeout-order |
| E4 | The gateway retries `POST /pay` after a timeout; no idempotency key | unsafe-retry |
| E5 *(sum, s)* | An unlimited queue; 250 served a second; 6,000 waiting: the last one's wait | unbounded-queue; 24 s |
| E6 | Readiness queries the shared seat database | deep-check |
| E7 | "My tickets" calls profiles with a 300 ms timeout and shows the page without the photo | sound |
| E8 | The gateway's retries are capped at 10% of calls over 10 s | sound |
| E9 | Search calls the venue map with no timeout | no-timeout |
| E10 | Liveness is `/livez`, answered by the process | sound |

**Tried** (`review/`, the host's Python 3.12, `DESIGN_CHECK_WORDS=words`): the reference passes `reads`, `complete`, `covered`, `found`, `sound`, `sums`; `w-added-not-multiplied` (E1 10) fails `sums`; `w-deep-check-sound` fails `found`; `w-wrong-word` fails `found`. `design-check` lacks nothing here but its sentences' word "fallacy" (the partitioning brief's builder changes it). Checks: the six parts and `design-unchanged`. Wrong: the three, `everything-accused`, `all-sound`, `e2-sum-missing`. Contract under 1 minute.

### 7.5 If 2PC stays: `example-an-order-in-doubt` and its items

A plain lab (PostgreSQL started with `sudo pg_ctlcluster 16 main start`, tried without systemd), `max_prepared_transactions = 10`, databases `seats` and `payments`. Steps give every SQL line (the learner pastes, never writes SQL): prepare in both, see `pg_prepared_xacts`, "the coordinator crashed", a second booking fails on the lock, restart PostgreSQL, the prepared transaction survives, read `~/coordinator.log` (it decided commit), `commit prepared` in both, then the default refusing `prepare`. Checks: nothing left prepared, seat 7 `ana`, the payment once. **Tried:** fact 21 (one database); two databases, the log and the checks not. Items: `mcq-in-doubt` (waits holding locks; distractors: commits, rolls back, majority vote), `mcq-2pc-or-saga` (flight, hotel, car through three companies: a saga with compensations), `mcq-saga-isolation` (a dirty read; a semantic lock), `typed-prepare` (command, case-insensitive: `prepare transaction 'order-42'`; mistake `commit prepared ...`), `mcq-compensation-idempotent` (the coordinator may resend it after a crash; review-only).

### 7.6 Ladder order

`example-watch-a-retry-storm`, `est-threads-held`, `est-nested-timeouts`, `est-deadline-left`, `mcq-timeout-everywhere`, `est-success-with-retries`, `mcq-which-to-retry`, `typed-safe-retry-on`, `est-layers-multiply`, `est-storm-load`, `mcq-metastable`, `est-jitter-spread`, `mcq-backoff-alone`, `est-budget-cap`, `typed-nginx-tries`, `mcq-where-to-retry`, `mcq-breaker-states`, `mcq-no-live-upstreams`, `est-stall-threads`, `mcq-bulkhead`, `est-queue-wait`, `est-dead-work`, `est-max-queue`, `fill-admission-control`, `mcq-429-or-503`, `mcq-liveness-asks-db`, `mcq-deep-readiness`, `typed-restart-probe`, `est-startup-window`, `mcq-startup-why`, `write-review-the-ticket-sale`. **28 quick items (about 42 minutes)**, a worked example, a fill-in, a write. Review-only: the thirteen marked. Multiple choice: 12 in the ladder, 7 review-only. Every calculation skill has at least three estimates with different stories. Each skill is practised before the proofs ask for it: timeouts (four items, step 1), retries (worked example, eight items, the write), breakers and bulkheads (four items, the fill-in), shedding (four items, the fill-in), health checks (step 6, five items, E6 and E10).

## 8. Proofs

### 8.1 Build: `build-search-survives-a-stutter` (60 minutes), skills `retries`, `timeouts`, `load-shedding`, `health-checks`

**Story:** the shop's search, not stock: `office` (80 searches a second), `edge`, `api1`/`api2`, `search` (the scenery under another name: 3 workers at 25 ms, 120 a second, sealed). Seed: apps 3 tries, no budget; edge `retries 3`, `retry-on all-retryable-errors`; nginx three lines, `max_fails=0`, tries 3; shallow `/ready`. (The prototype ran the stock numbers, 100 at 200; the writer re-proves every threshold with the search numbers.)

**Prompt (draft).** "Last Friday the search index stuttered for six seconds and search stayed down for forty minutes, until someone restarted every machine. Search runs through the same kind of chain as the stock lookups: the customers' apps on office (`sudo nano /etc/shop/shoppers.conf`, then `sudo systemctl restart shoppers@office`), the edge (`on edge nano /etc/haproxy/haproxy.cfg`, `sudo systemctl reload haproxy@edge`), the API machines (`on api1 nano /etc/nginx/nginx.conf`, `sudo systemctl reload nginx@api1`, the same on api2) and the search service. `sudo search-stutter 6` repeats it, `sudo search-blip 12` makes 5% of searches fail at once for 12 seconds, and `shop-watch 30` shows each layer. Change the chain's settings so that: (1) while search fails now and then, at least 98.5% of searches work; (2) while search stutters, the apps send at most half a retry for each search they start, and the API machines and search each receive at most 1.6 requests for each search; (3) the front page answers every time, during a stutter and after; (4) from 6 seconds after a stutter ends, at least 95% of searches work. Rules: the apps still start 80 searches a second and give up on a try after at most 2 seconds; the search service, its settings and every program are not yours; change only the files above, and make the changes last a restart. The checks make the stutter and blips themselves and take about 40 seconds." It never says budget, one layer, `retry-on`, `max_conns` or `/ready`.

**Checks** (`storm/build/checks.sh`; `chk-measure` runs once, in the second check, writing `/run/chk/results`; the restart trial measures again):

| Id | Reads | Refuses (measured) |
| --- | --- | --- |
| `settings-kept` | `netlab intact` (the dependency's settings, programs, counting rules); `RATE=80`; the running apps' `TIMEOUT_MS` ≤ 2000 | `fewer-orders` (RATE 40), `more-stock-workers` (fails only this), `long-client-timeout` (not run) |
| `measured` | `chk-measure`: 12 s of 5% blips, a 6 s stutter, front-page probes every 0.7 s for 16 s, the window 12 to 17 s after the stutter began | |
| `survives-blips` | worked share ≥ 98.5% | `no-retries-anywhere` (94.2%) |
| `front-page-stays` | every probe 200 | `deep-readiness` (4 of 20 failed) |
| `apps-retry-share` | the apps' retries ÷ searches started, stutter + 4 s, ≤ 0.5 (reference 0.16) | `shed-only` (1.2; it passed every check of the first version) |
| `not-flooded` | requests at api1 + api2, and new connections at the dependency, each ÷ searches ≤ 1.6 (reference 1.19 and 0.48) | pristine (7.9 and 14.0), `budget-but-proxies-retry` (4.3 and 8.3), `backoff-without-budget` (2.9), `not-reloaded` (8.4), `shed-only` (7.9 at the API) |
| `comes-back` | worked share 6 to 11 s after the stutter ≥ 95% | pristine, `backoff-without-budget`, `budget-but-proxies-retry` (each 0%) |

**Requests, not connections, at the API.** The first version counted new connections at the API machines; HAProxy reuses its server connections (a calm run counted 42 for 1,000 searches), so `shed-only`, whose retries were answered fast on reused connections, passed. The sealed counter now matches TCP segments to port 8080 whose data starts `GET ` or `POST` (`@ih,0,32`, nftables 1.0.9: **tried**, 110 requests against 7 connections in 3 s). New connections still count tries at the dependency (nginx opens one a try in the seed); a learner adding `keepalive` would make that low, so the check should also read the scenery's own count of started lookups (**to add**).

**Reference** (`solution.sh`): apps 3 tries, 100 ms backoff capped at 1 s, full jitter, 10% budget; edge `retry-on conn-failure`, `retries 2` (a dead API machine retried on the other: the always-safe retry); nginx one line with `zone` and `max_conns=4`, tries 1. Its opening comment explains the multi-line edit, or the writer uses `tee` of the whole block.

**Wrong fixes** (all run): `no-retries-anywhere`, `backoff-without-budget`, `budget-but-proxies-retry`, `deep-readiness`, `fewer-orders`, `more-stock-workers`, `not-reloaded`, `shed-only`; `long-client-timeout` not run.

**Contract, measured:** pristine 39 s; solution with restart and second run 82 s; each wrong 39 to 44 s (`fewer-orders` 86 s: `chk-measure`'s calm wait of up to 40 s never ends at 40 a second; cut it to 15 s). Eleven containers, **about 7.5 minutes**, over the aim. **Drop first:** `more-stock-workers` (sealed like `fewer-orders`), then `not-reloaded` (the restart trial and `not-flooded` cover the running state), then `long-client-timeout`: about 5 minutes. Version 2 (request counter, `apps-retry-share`) ran on pristine, the solution with its restart, `shed-only` and `budget-but-proxies-retry`; the other cases only on version 1; the thresholds then moved from 0.3 and 1.3 to 0.5 and 1.6 (the reference's 1.19 was too close to 1.3) without a third run.

### 8.2 Debug: `debug-the-hiccup-that-never-ended` (45 minutes), skills `retries`, `health-checks`, `breakers-and-bulkheads`

**Scenery** (`debug/`): the stock chain; every other order is `POST /order/N`, the rest `GET /stock/N`; stock records each placed order number. The apps are right and sealed: 3 tries, full jitter, 10% budget, never retry a `POST`. Seeded: **F1** edge `retries 3`, `retry-on all-retryable-errors` (resends `POST`s and timeouts); **F2** nginx `proxy_next_upstream error timeout non_idempotent;`, two lines, tries 2; **F3** deep `/ready`. Both nginx files carry `max_fails=0` as scenery, not a fault (the rules let it stay): **without it nginx's own breaker hid the storm and the duplicates** (tried: 2 duplicates in 529 orders, shop back).

**Prompt (draft).** "On Tuesday night the stock service hiccupped for six seconds. Since then: the shop didn't come back until someone restarted every machine half an hour later; during the hiccup even the front page, which never touches stock, answered 503 now and then; and the warehouse found orders placed twice. `sudo stock-stutter 6` repeats the hiccup, `shop-watch 30` shows each layer, and `sudo stock-orders --twice` lists orders placed more than once. There are three faults, in the edge's and the API machines' settings. Rules: the apps' settings and every program are not yours; every order must be placed at most once; if one API machine stops, orders must keep working; every change must last a restart. Fixing one fault can change what you see of the others."

**Measured** (fresh container each, a 6 s stutter; `debug/captured/runs.txt`, `runs-2000ms.txt`):

| Faults left | Front-page probes failed | Orders placed twice | Working 13 to 17 s after |
| --- | --- | --- | --- |
| F1, F2, F3 | 4 of 20 | 357 of 489 | 0 of 500 |
| F2, F3 | 4 of 21 | 615 of 657 | 0 |
| F1, F3 | 5 of 21 | 387 of 512 | 0 |
| F1, F2 | 0 of 20 | 335 of 461 | 0 |
| F3, at +300 ms | 0 of 21; 4 of 19 in a second run | 0 | all |
| F3, at +2,000 ms | 5 of 21 | 0 | all |
| none (300 ms; 2,000 ms) | 0 of 20; 0 of 21 | 0 | all |

F1 and F2 each place hundreds of orders twice (HAProxy resends a `POST` after a timeout as nginx's `non_idempotent` does) and each alone keeps the shop down; F3 fails the front page. **F3's symptom is flaky at +300 ms once the storm is gone** (stock's `/health` sometimes answers inside the check's 2 s); at +2,000 ms every lookup outlasts it (one run). **The debug's stutter defaults to +2,000 ms.**

**Checks:** `apps-and-programs-kept` (`netlab intact`); `measured` (as the build, with duplicates counted from the stutter); `placed-once` (no number twice: F1 or F2 left); `front-page-stays` (F3); `not-flooded` (≤ 1.6 an order at the API and stock: refuses `post-only`, which stops `POST` retries with `disable-l7-retry if METH_POST` and drops `non_idempotent` but keeps 4 × 2 tries of every lookup); `comes-back`; `one-api-down` (stops `nginx@api2` for 15 s, restarted in an `EXIT` trap, last, `timeout: 60`; ≥ 99% work: refuses `edge-retries-zero` and `checks-removed`; **not run**). **Wrong:** `f1-only`, `f2-only`, `f3-only`, `post-only`, `edge-retries-zero`, `checks-removed` (F3 "fixed" by deleting the edge's checks), `apps-budget-lowered` (drop first). **Contract estimate:** about 60 s a container, nine containers, **9 minutes**; folding `one-api-down` into the blip window of `chk-measure` makes it about 6.5. **Tried:** the faults' symptoms, alone and together; checks, `stock-orders` and the contract not.

### 8.3 Explain

**Prompt.** "A team's checkout chain (app, gateway, three services, a database) fell over for an hour after its database paused for ten seconds. Explain in your own words: what happened inside the chain during and after the pause, and why it didn't end when the pause did; where retries should and shouldn't happen, which requests may be retried, and how you would cap them; how the chain's timeouts should relate; what admission control, a circuit breaker and a bulkhead each add and cost; and how health checks should be designed so a slow database can't take every instance out at once. Say one way the three clouds' services help or differ."

| Rubric id | Required | Description |
| --- | --- | --- |
| `storm` | yes | timeouts fired, every layer retried, tries multiplied; the queue filled with requests nobody waited for, so the database worked with no useful answers; the loop outlived the trigger (metastable) |
| `retries` | yes | one layer, transient failures only, idempotent requests or a key; capped exponential backoff with jitter; a budget or token bucket; backoff alone doesn't cut the number of tries |
| `timeouts` | yes | every call, from percentiles; inner (times tries) shorter than outer; pass the deadline down |
| `overload` | yes | refuse fast at the dependency's door beyond what it can do at once; queues bounded by rate × timeout; a breaker fails fast and lets it recover, at the cost of modal behaviour and a timed recovery; a bulkhead keeps one dependency from taking every thread |
| `health` | yes | liveness from the process (restart); readiness never on a shared dependency (removal of every instance); startup for slow starts |
| `clouds` | no | e.g. the AWS SDKs' 2026 retry quota and full jitter; Kubernetes probes on EKS, AKS, GKE and Cloud Run or Container Apps; AWS's balancers fail open, a Kubernetes Service fails closed; Envoy-based meshes' retry budgets |

## 9. Review pool

- timeouts: `est-threads-held`, `est-nested-timeouts`, `est-timeout-from-p999`*, `mcq-deadline-propagation`*.
- retries: `est-layers-multiply`, `est-budget-cap`, `typed-safe-retry-on`, `est-aws-243`*, `est-sdk-quota`*, `mcq-dynamodb-2015`*.
- breakers-and-bulkheads: `est-stall-threads`, `mcq-no-live-upstreams`, `mcq-max-fails-zero`*, `mcq-envoy-breakers`*.
- load-shedding: `est-dead-work`, `est-max-queue`, `est-drain-time`*, `est-client-throttle`*, `mcq-shed-what-first`*.
- health-checks: `typed-restart-probe`, `est-startup-window`, `mcq-k8s-fails-closed`*, `est-liveness-detect`*, `mcq-cloud-who-restarts`*.

(* review-only.) **`review_labs`:** `fill-admission-control` and `write-review-the-ticket-sale`; not the build or debug (a 35 s measurement each Check).

## 10. Platform work needed first

### 10.1 What this topic asks of `lab-base-ds`

Nothing from outside Ubuntu's archive.

| # | What | Version, licence | Size, memory, boot |
| --- | --- | --- | --- |
| D1 | The network base: HAProxy 2.8, nginx 1.24, nftables, curl, Python 3.12 | as the net base (nftables 1.0.9; `@ih` matching works on Docker Desktop's 6.18 kernel) | 659 MB |
| D2 | `gunicorn` (already asked) | 20.1.0, MIT | the prototype image (net base, Gunicorn, scenery) was about 690 MB |
| D3 | `postgresql-16` (already asked), only if 2PC stays | 16.16-0ubuntu0.24.04.1, PostgreSQL | |
| D4 | `shoppers` + `shoppers@.service` (`storm/bin/shoppers`, about 110 lines, standard-library asyncio): open-loop `RATE`, per-try `TIMEOUT_MS`, `MAX_ATTEMPTS`, `BACKOFF_MS`, `BACKOFF_CAP_MS`, `JITTER=none|full`, `RETRY_BUDGET` (token bucket: +budget/100 per first try, −1 per retry, capped at ten seconds' worth); one line a second to `/run/shop/stats`; `LimitNOFILE=65536`. **To add:** its effective settings to `/run/shop/config`; a `MIX` setting for the debug's `POST`s (in code in `debug/`); a host name | ours | |
| D5 | `stock` scenery (`storm/bin/stock.py`, about 70 lines WSGI under Gunicorn sync workers; `debug/` adds `POST /order/N`): `WORKERS`, `SERVICE_MS`; `/stock/N`, `/order/N`, `/health` (the same lookup), `/livez`; a stutter and a blip read from its `/run/shop/`; counts started and finished. One program under several names (`stock`, `search`) by a setting. Topic 52's launcher reading a shell-style file can be the same program (section 12) | ours | |
| D6 | `stock-stutter`, `stock-blip` (or one `dep-stutter MACHINE`), `shop-watch`, `stock-orders --twice` (to write), `chk-measure` (checks only; thresholds as arguments) | ours | |
| D7 | Sealed counting rules: the API machines count requests (`@ih,0,32` for `GET ` and `POST`), the dependency new connections | ours | |

**Boot:** a five-machine chain reached `running` in 2 to 3 s and answered 3 s later (twenty-odd boots). **Memory: not measured** (the writer runs `docker stats` during a storm). **Kernel:** nothing new; `@ih` not tried on a GitHub runner.

**Envoy is not asked for:** v1.40.2's static binary is 106,860,504 bytes (about 102 MB more for the base), Apache-2.0, not in Ubuntu's archive, with a YAML configuration many times the lab's HAProxy file, for one idea (budgets) the apps' setting already shows. Module 19 (service meshes) runs it doing its real job.

### 10.2 App and validator

Two figures (`retry-storm` with `storm.ts` and tests; `health-check-kinds`); the lesson stands without them. Nothing new in the validator: estimates with `**` and `floor` exist. `design-check` with this topic's words file (the partitioning brief's P2).

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes, five skills:** lesson 34 (4,400 words); 28 quick items 42; worked example 35; fill-in 25; write 30; build 60; debug 45; explain 20: **291**. With 2PC and sagas: about **325**.
- **Timed:** machine time only. A stutter run is 10 s and 30 to 45 s of watching, so the worked example holds about 4 minutes of waiting; the build's Check takes about 35 s. **No lab was timed as a learner doing it from its prompt.** The writer times a cold run of the build and the debug before fixing `estimated_minutes`.
- **CI:** worked example about 2 minutes, fill-in 3, write under 1, build 7.5 measured (5 with the drops), debug 9 estimated (6.5 folded): **about 22 minutes, 17 trimmed.** Each chain lab is CPU-heavy while it measures (2,000 tries a second in a storm); four at once on a four-CPU runner may move the numbers. Nothing ran on a runner.
- **Image:** about 690 MB as Docker reports the prototype.

## 12. Open questions, each with a recommendation

1. **Split the topic.** Six skills don't fit 300 minutes with four proofs each; five fit at about 291; 2PC and sagas push it to about 325 and share nothing with the storm lab. **Recommendation:** move "choose two-phase commit or a saga" to a short topic of its own after `csa.ds.messaging` (61), `csa.ds.transactions` ("Transactions across services"): a saga's steps travel as messages and need 61's idempotency keys, and 2PC sits beside 57's consensus. Its seed is section 4's part 5, 7.5 and fact 21; its designer adds a build (compensations as a state table checked by the estimation sheet, or resolving an in-doubt order as a debug). Second best: sagas into 61 and 2PC into 57 as one idea each. Not recommended: keeping it here without a proof (ADR-0002).
2. **Overlap with `csa.net.load-balancing`.** It already showed a deep check taking the fleet down. **Recommendation:** recall it in a paragraph; add only readiness against liveness against startup, Kubernetes's defaults and warning, failing closed, and the deep check as an accidental breaker (measured: 27 s, front page included).
3. **Is the apps' retry policy real software?** HAProxy and nginx are; the apps are ours. No proxy in Ubuntu's archive has a budget or jittered backoff (both retry at once), and real clients carry these in their SDKs (fact 3). **Recommendation:** accept it and say so in one sentence.
4. **Envoy:** not in the base (section 10.1); Module 19.
5. **Checkpoint 5, part 3** ("find a retry storm"). This topic teaches what it needs: multiplying tries across layers (three estimates), what sustains a storm (`mcq-metastable`), what backoff, budgets, breakers and shedding each change (measured, then items), deep checks, and a review in `design-check`'s format with seven flaw words (the write). **Recommendation to its designer:** a `design-check` review in a third story with flaws from this topic, partitioning (`hot-key` ...) and availability (single point of failure), one words file holding all three sets, and at least one *sound* element of each kind (a budgeted retry, a process-only liveness) so accusing everything fails. If it wants a storm on a real system, `storm/` is ready: a debug whose one fault is a second retrying layer, about 40 s to measure.
6. **Overlap with 52.** 52 shows the unbounded queue and hands over "when it's full". **Recommendation:** one scenery service for both (52's launcher with this topic's stutter, blip and counters), so the base carries one program.
7. **Overlap with 61.** Backpressure and load shedding answer the same full queue. **Recommendation:** each lesson names the other in a sentence; neither defines the other's word.
8. **Overlap with 63.** A breaker's open state needs something to show; fallback is 63's (and fact 4 argues against it). **Recommendation:** here the breaker fails with an error; 63 owns what to show instead, and the words fail-fast and fail-safe.
9. **Overlap with 64 and 53.** Rate × time and rate × timeout are Little's law (64 owns the name); 53's `option redispatch` is the safe retry this topic keeps at the edge (`retry-on conn-failure`).
10. **Thresholds on a busy runner.** Each sits in a measured gap: blips 94.2% against 100%; API requests a search 1.19 against at least 2.9; the apps' retries 0.16 against 1.2; back 0% against 100%; front page 4 failed against none. **Recommendation:** keep the middles (98.5%, 1.6, 0.5, 95%, all probes) and run the build's contract in the module's CI spike with four labs at once.
11. **The 2026 SDK behaviour** is opt-in today (fact 3). **Recommendation:** date every item that uses it, and read the page again on the day of writing.

## Not verified

- **No lab ran under `tools/labcheck.py`.** The build's contract ran by hand (`contract.sh`), without labcheck's timeouts or retry, on a shared machine; its second version on four cases only, and its final thresholds (0.5, 1.6) on none. The search story's numbers never ran.
- **Not run as labs:** the worked example's checks and step 3; the fill-in (its mechanism is run 6, without `zone`); the debug's checks, `stock-orders`, `one-api-down`, its wrong fixes and contract; F3's symptom at +2,000 ms once only; the 2PC example with two databases.
- **Not measured:** memory of a chain lab; anything on a GitHub runner; any learner's minutes.
- **Sources:** Yanacek's article skimmed; Brooker's breaker post, the Metastable Failures paper, nginx's `limit_req`/`limit_conn`, the clouds' probe pages and Google's retry page not read; AWS's 2021 summary not read closely; Microsoft Learn's licence not seen in the text. HAProxy's `retries` default is from memory (the seed sets it).
- **Estimates** were worked by hand, not by the validator or `make_variant.py`; prompts are in short. **Multiple-choice choices** are ideas, not written or measured. `est-liveness-detect`'s timing is from the API reference's wording, not a kubelet.
