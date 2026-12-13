# Writing brief: `csa.ds.concurrency` (topic 52), Concurrency and queues

Design only; nothing here is in the repository. Sources were read on 2026-12-12 and each fact carries its URL. Lab mechanics marked **tried** ran on 2026-12-12 in Docker Desktop 29.10.1 (kernel 6.18.33.2-microsoft-standard-WSL2, 8 CPUs, 15.5 GiB) on the owner's PC, in privileged systemd containers `FROM lab-base-net`, started as `labcheck` starts them (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`), while three other designers' containers ran on the same machine. Everything started was removed afterwards. Prototype files are under `prototypes/` beside this file:

| Path | What it is |
| --- | --- |
| `prototypes/base/` | the image every experiment ran on: `lab-base-net` plus Gunicorn, gevent, psycopg2, httperf, hey, ab, wrk, PostgreSQL 16, PgBouncer, pigz, stress-ng; the scenery API (`shop_api.py`, 50 lines), its launcher and unit |
| `prototypes/measure.sh`, `prototypes/curve.sh` | the latency-against-load measurements |
| `prototypes/pool/` | PostgreSQL with 20 connections and PgBouncer in front (`setup-db.sh`, `run-db-load.sh`) |
| `prototypes/amdahl/nightly-invoices` | the job with a part that can't be split |
| `prototypes/debug/` | the debug lab whole: image, three faults, check script, solution, seven wrong fixes; `prototypes/contract.sh` ran its contract |
| `prototypes/checker/` | `conc-check`, the sheet checker, and twelve sheets it was run on |
| `prototypes/captured/` | every output quoted below |

## 1. What the learner will be able to do

1. **Apply Amdahl's law.** From the share of a job that can be split between workers, work out the run time and speedup with N workers and the speedup no number of workers can beat; work the share out backwards from two timings; say when buying cores is a waste.
2. **Tell concurrency from parallelism.** Concurrency is many things in progress at once; parallelism is many things executing at the same instant, which needs more than one core. Say which of the two a workload needs by asking what it spends its time on: computing (CPU-bound) or waiting (I/O-bound).
3. **Explain how a server holds many requests at once**: a process per request, a pool of threads, or one thread with an event loop (async I/O); what each costs; why a pool has a fixed size; and size a worker pool from the arrival rate, the time each request takes and a utilization target.
4. **Explain connection pools.** Why a database connection is expensive (measured: 19 ms to open one against 0.6 ms for the query), what `max_connections` protects, what a pooler (PgBouncer) does with 500 clients and 10 connections, why every pool in front of one database must add up to less than the database allows, and what each cloud offers in its place.
5. **Draw, measure and use the utilization-against-latency curve.** For one worker with random arrivals, mean time = service time ÷ (1 − utilization). Measure it on a real service at three load levels, compare with the formula, say why the curve bends (arrivals and service times vary, so work bunches up, and an idle moment can never be saved for later), and turn a latency target into the highest safe arrival rate.
6. **Find the queue.** A request that is slow is waiting somewhere: at the server's door (the listen queue), for a worker, for a pooled connection, or inside the database. Read each queue with its own tool and say which limit to change, and which never to.

**The six-month core**, which the review pool is built around:

- Speedup with N workers = 1 ÷ ((1 − p) + p ÷ N), where p is the share that can be split. The cap is 1 ÷ (1 − p): 95% parallel can never beat 20 times.
- More cores help only work that computes, and only its parallel share. Work that waits (on a database, a disk, another service) needs concurrency, not cores: threads or an event loop.
- In progress at once = arrival rate × time each takes. 300 requests a second of 40 ms each is 12 in progress; a pool is sized from that and a utilization target, never from the number of users.
- Mean time = service time ÷ (1 − utilization) for one worker: 2 times the service time at 50% busy, 5 times at 80%, 10 times at 90%, 20 times at 95%. Above about 70 to 80% a small rise in load is a large rise in latency.
- Every pool in front of a database adds up: servers × pool size, plus what administrators and other tools need, must fit inside `max_connections`. A pooler turns "refused" into "wait", and a wait has a queue you can see.
- Slow is waiting. Find the queue before changing a number.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.latency]` (topic 51). It owns **percentile**-based latency, **tail latency** and the latency budget; this topic speaks of the **mean** time almost everywhere (M/M/1's simple formula is for the mean) and says once, in a sentence, that the tail is worse and where topic 51 took it. If the module's order puts 51 after 52, the prerequisite becomes `[csa.ds.estimation]` and that one sentence defines "mean".

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.linux.processes` (Module 1) | **process**, PID, `ps`. Its glossary owns "process". |
| `csa.linux.cpu` | **context switch**, **run queue**, **load average**, `vmstat`. "More runnable tasks than CPUs means tasks wait" is the first queue the learner ever saw; the lesson opens section 5 by recalling it. |
| `csa.linux.triage` | the USE method: **utilisation**, **saturation**, errors. This topic gives saturation its arithmetic. Note the spelling: that glossary entry writes "utilisation"; the spec's objective writes "utilization". Use the spec's in this topic's items and say nothing about it. |
| `csa.hw.cores-memory` (Module 2) | **core**, **vCPU**, **simultaneous multithreading**, "hardware thread", **percentile**, **headroom** (all in its glossary). This topic's "thread" is a software thread: say the difference in one sentence. |
| `csa.linux.net-tools`, `csa.net.transport` | `ss -ltn`, a listening socket, the three-way handshake. **New here:** the **listen queue** (accept backlog) and the `Recv-Q` column on a listening socket (searched 2026-12-12: `Recv-Q` appears in no `csa.*` lesson). |
| `csa.net.load-balancing` | `haproxy`'s `maxconn` and "N+1"; `est-n-plus-one` already says "each at 70% or less". This topic explains where 70% comes from. |
| `csa.linux.scripting` | pipelines, `time`, `seq`, `for`. **New here:** `xargs -P N` (searched 2026-12-12: no `csa.linux.*` lesson or recall item uses `xargs`), taught in the worked example's last step before the fill-in needs it. |
| `csa.sec.secrets` (Module 4) | PostgreSQL met as "a database the vault hands accounts to", `psql`. This topic never asks for SQL beyond pasting `show pools;`. |

**Terms this topic defines itself** (glossary candidates in bold; the writer checks each against every `glossary.yaml` on the day, since "pool", "worker", "session" and "queue" are everyday words and another track may hold one):

**concurrency**, **parallelism**, **CPU-bound**, **I/O-bound**, **Amdahl's law**, **speedup**, serial part and parallel part, **thread** (software thread: a second line of execution inside one process, sharing its memory), thread per request, **thread pool** (alias: worker pool), **worker** (one process or thread that handles one request at a time), **blocking** call, **event loop**, **async I/O** (alias: non-blocking I/O), **listen queue** (alias: accept queue, backlog), **connection pool**, **connection pooler** (PgBouncer; pool modes: session, transaction), `max_connections`, pool exhaustion, **service time**, **arrival rate**, **utilization** (of a worker or a pool; define as "the share of time it is busy", distinct from triage's CPU utilisation), **queueing delay** (alias: wait time), response time (wait + service), **M/M/1** (named once, as "the textbook's name for one worker with random arrivals and random service times"; never asked by name), open and closed load (one sentence: a load generator that waits for each answer before sending the next can't show a queue; the labs' `httperf` sends on a clock, `hey -c 1` waits).

**Terms a neighbour should own, used here in one sentence each:**

| Term | Owner | How this topic uses it |
| --- | --- | --- |
| Little's law, by name; headroom as a planning policy | `csa.ds.capacity` (64) | This topic uses "in progress = rate × time" as plain arithmetic to size a pool and says "topic 64 gives it its name and its other uses". See open question 1. |
| percentile, p99, tail latency | `csa.ds.latency` (51) | One sentence: a queue's tail is several times its mean. No item asks for a percentile. |
| backpressure, bounded queues, load shedding | `csa.ds.messaging` (61), `csa.ds.failure` (62) | The lesson shows an unbounded queue growing (`Recv-Q` 47, then 94) and stops at "what to do when it's full is topic 62". |
| timeouts and retries | `csa.ds.failure` (62) | The debug's load generator gives up after 5 s; the prompt calls those "failed" and never says "retry". |
| "single point of failure" for the pooler | `csa.ds.availability` (53) | One sentence in the clouds' part (Azure's own page says its built-in PgBouncer is one). |

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `amdahl` | Run time and speedup with N workers from the parallel share; the cap; the share from two timings; "is the next doubling worth it". **A calculation skill: five estimates.** |
| `concurrent-or-parallel` | Concurrency against parallelism; CPU-bound against I/O-bound; which of more cores, more workers or neither a workload gains from; one core running four jobs "at once". |
| `workers-and-async` | Process per request, thread pool, event loop; what a thread costs; why a pool is bounded; in progress = rate × time; workers needed at a utilization target. **A calculation skill: four estimates.** |
| `connection-pools` | What opening a connection costs; `max_connections` and its reserved slots; a pooler's pool size, client limit and modes; pools must add up; where the clouds put the pooler. **A calculation skill: five estimates.** |
| `utilization-curve` | Service time, arrival rate, utilization; mean time = S ÷ (1 − ρ); why it bends; one queue for two workers; a latency target as a rate limit; measuring it and reading the gap from the formula. **A calculation skill: six estimates.** |
| `find-the-queue` | Reading the listen queue (`ss -ltn`), the pooler (`show pools`), the database (`pg_stat_activity`), the API's own log; telling "refused" from "waiting"; fixing the limit that is the bottleneck without breaking a budget. **A doing skill: the debug and the review lab.** |

Six skills; each is practised before a proof asks for it (section 7.9) and has at least two come-back questions (section 9).

## 4. Lesson plan

The lesson stands on its own text: about 4,200 words in three parts of about 30 minutes, cut at its questions. No reading is brought into the page (section 6 says why); every resource is `optional: true`.

### 4.1 The puzzle (draft, 43 words; answer 108)

```mdx
<Puzzle question="A help desk has one agent. Calls arrive at random, and the agent is busy half the time. Callers spend 2 minutes on average from dialling to done. Call volume grows until the agent is busy 90% of the time. How long do callers spend now?">

About 10 minutes, five times longer, though the agent is working less than twice as hard. Calls don't arrive evenly: they bunch up, and the agent's idle minutes can't be saved for the next bunch. The busier the agent, the less slack there is to absorb a bunch, so the queue grows faster and faster as "busy" nears 100%. For one worker the average time is the service time divided by the idle share: 1 minute ÷ 0.5, then 1 minute ÷ 0.1. This lesson is about that curve, and about what "one worker" means inside a server.

</Puzzle>
```

(The numbers are M/M/1's: S = 1 minute; 1 ÷ (1 − 0.5) = 2; 1 ÷ (1 − 0.9) = 10. Fact 6.)

### 4.2 The ideas, in order

**Part 1: doing more than one thing (about 1,400 words)**

1. **Two words that sound the same.** A café with one barista taking four orders in turn, starting the next while the milk heats, is **concurrent**: four orders in progress, one pair of hands. Four baristas is **parallel**. A computer's hands are its cores (Module 2). The measurement from the prototype makes it concrete: four files to hash (pure computing) took 1.9 s one after another on one core, 2.0 s "four at once" on the same core, and 0.6 s on four cores (`captured/amdahl-and-cores.txt`). Four at once on one core is concurrency without parallelism: nothing got faster.
2. **Computing or waiting.** Work is **CPU-bound** when its time goes on computing and **I/O-bound** when it goes on waiting for something else: a disk, a database, another service. A web request is mostly waiting. Waiting needs no core, so one core can hold hundreds of waiting requests; computing needs a core each. The question to ask of any slow system: is it short of hands, or is it waiting? `<Check item="mcq-waiting-or-computing" />`
3. **Amdahl's law.** Most jobs have a part that can be split between workers and a part that can't (taking a lock, reading one file, the final merge). With N workers the splittable part takes 1/N of its time and the rest takes what it always took. The lesson's worked job: 60 minutes on one worker, 45 of them splittable. Five workers: 15 + 45 ÷ 5 = 24 minutes, a speedup of 2.5, not 5. A thousand workers: just over 15 minutes; the cap is 60 ÷ 15 = 4 times. As a formula, speedup = 1 ÷ ((1 − p) + p ÷ N) with p the splittable share, and the cap is 1 ÷ (1 − p) (fact 1). `<Check item="est-amdahl-speedup" />`. Then the two uses an architect has for it: **working backwards** (a job that takes 100 s on one core and 40 s on four has p = (1 − 40/100) ÷ (1 − 1/4) = 0.8, so it will never beat 5 times) and **knowing when to stop** (from 8 cores to 16 at p = 0.9 buys 26%, not 50%). One sentence on the other side: if the problem grows with the machine (more data, same serial part), more workers keep paying, which is Gustafson's observation (named, not taught; not verified, see the last section). `<Check item="est-amdahl-limit" />`
4. **The same law for waiting work.** The nightly job in the labs locks the ledger for 3 s (one request, nothing can run beside it) and then fetches 24 invoices of 0.25 s each. Measured: 9.2 s with 1 at a time, 6.1 with 2, 4.6 with 4, 3.8 with 8, 3.3 with all 24 at once (`captured/amdahl-and-cores.txt`); Amdahl says 9, 6, 4.5, 3.75 and 3.25. It applies to anything with a part that can't overlap, whether that part computes or waits.

**Part 2: how a server holds many requests (about 1,400 words)**

5. **One at a time.** The simplest server takes a request, works on it to the end, then takes the next. A request that arrives meanwhile waits in the kernel's **listen queue** for that port: its TCP handshake is already done, so the client thinks it is connected, and nobody is serving it. `ss -ltn` shows the queue's length as `Recv-Q` (tried: 47 after five seconds of overload, 94 after ten, 0 when it drained; `captured/service-time-and-ss.txt`). `<Check item="predict-recv-q" />`
6. **More workers.** Start four copies of the program (processes) and four requests are in progress at once. Or start **threads**: extra lines of execution inside one process, cheaper than processes because they share its memory. Either way a request holds one **worker** from start to finish, including all the time it spends waiting. The measurement: 1,000 requests that each wait half a second, 500 at a time. Four one-at-a-time workers answered 236 of them in a minute. One process with 500 threads answered all 1,000 in 1.4 s, using 502 tasks and 33 MB more than when idle (`captured/sync-threads-async.txt`).
7. **Why not a thread for everyone.** Each thread has a stack, a kernel task, and a turn on the scheduler; ten thousand of them is memory and context switches (Module 1) spent on requests that are only waiting. And an operating system caps threads: the `<Story>` goes here. So servers use a **thread pool**: a fixed number of workers, and a queue in front. The pool's size is a decision, which part 3 turns into arithmetic. `<Check item="mcq-why-pool-is-bounded" />`
8. **Async I/O: one worker that never waits.** An **event loop** is one thread that starts a request's slow call (a query, a fetch), does not wait for it, and moves to the next request; the kernel tells it when an answer is ready (`epoll` on Linux, named once). Nothing holds a worker while it waits. Same test: one process, **one thread**, all 1,000 requests in 1.1 s with 2 tasks and 7 MB more than idle. nginx and HAProxy (Module 3) and PgBouncer work this way, which is why one nginx worker holds thousands of connections (`worker_connections`, default 512, fact 12). The catch: an event loop has one pair of hands, so one request that **computes** for a second stops everyone. Async is for waiting; cores are for computing. `<Check item="mcq-async-and-cpu" />`
9. **How many workers.** In progress at once = arrival rate × time each takes: 300 requests a second of 40 ms each is 12 in progress on average (AWS's Lambda documentation gives the same sum as its concurrency formula, fact 15). A pool that is exactly 12 is always full; part 3 says how much bigger it must be. For computing work the answer is about the number of cores, whatever the arrival rate: Gunicorn's own advice is (2 × cores) + 1 processes and "Gunicorn typically needs only 4–12 workers" (fact 11).
10. **Where the clouds differ** (facts 15 to 17): an AWS Lambda execution environment handles one request at a time, so concurrency there is the count of environments, 1,000 an account and Region by default; a Cloud Run instance takes up to 80 requests at once by default (settable to 1,000); Azure App Service and Container Apps run your own server, so the pool size is yours. The lesson's table names each and the default; no item asks for a number that wasn't in the table.

**Part 3: pools and the curve (about 1,400 words)**

11. **A connection is expensive.** PostgreSQL starts a whole process for each connection and checks a password with thousands of hash rounds. Measured on the lab's database: a query on a kept connection, 0.6 ms; the same query with a new connection each time, 21 ms, 19 of them connecting (`captured/pgbench-connection-cost.txt`). So programs keep connections open and share them: a **connection pool**.
12. **The database's own limit.** `max_connections` (100 by default, set at server start, fact 8) caps connections because each one costs memory whether busy or idle; three are kept back for superusers (`superuser_reserved_connections`). Past the limit a client is refused, at once, with `FATAL: sorry, too many clients already` or `remaining connection slots are reserved for roles with the SUPERUSER attribute` (tried). Raising the limit moves the problem into the database's memory; Azure's own page advises against it (fact 13). `<Check item="est-pool-total" />`
13. **A pooler in front.** PgBouncer (fact 9) takes thousands of client connections (`max_client_conn`) and shares a few real ones (`default_pool_size`, 20 by default, per database and user). In **transaction** mode a client holds a real connection only for the length of a transaction; in **session** mode (the default) for as long as it stays connected, which pools nothing for a client that never disconnects. Tried: 50 clients against a database with 20 connections were refused directly, and all served through a pool of 10, with `show pools` reading `cl_active 17, cl_waiting 33, sv_active 10`. A pooler turns "refused" into "wait". Waiting is a queue, and that needs part 14. `<Check item="predict-show-pools" />`
14. **The curve.** One worker; each request takes S on average (the **service time**); requests arrive at random at rate λ. **Utilization** ρ = λ × S: the share of time the worker is busy. The mean time a request spends, waiting plus being served, is S ÷ (1 − ρ) (fact 6, worked on S = 20 ms and 40 a second: ρ = 0.8, 100 ms, of which 80 is waiting). The table every architect carries: 50% → 2 × S, 80% → 5 ×, 90% → 10 ×, 95% → 20 ×, and at 100% the queue never stops growing. `<Figure name="queue-curve" … />` then `<Check item="est-mm1-at-80" />`.
15. **Why it bends.** If requests arrived exactly evenly and each took exactly S, a worker could run at 99% with no queue. They don't: arrivals bunch, and some requests take longer. While a bunch is being worked off, the queue is long; when a gap comes, the worker is idle, and **idle time can't be banked**. The less idle time there is, the longer each bunch takes to clear, and the bunches start to run into each other. Two consequences the measurement shows: at "90%" the formula said 500 ms and the service gave 707 and 734, because its real service time was 52 ms, not 50, which makes it 94% busy (`captured/s50-curve.txt`): near the top of the curve a 4% error in one input is a 45% error in the answer, and two runs at the same high load differ by a third. High utilization is slow **and** unpredictable.
16. **One queue, many workers.** Two workers sharing one queue at 75% busy each: mean time S ÷ (1 − ρ²) = 2.3 × S, against 4 × S for two separate lines (fact 7; measured: 150 ms for two workers at 75% each, against 162 to 177 ms for one worker at 70% and 243 to 253 at 80%). A shared pool bends later than the same workers each with a line of their own, which is why one pool in front of a database beats a small pool in every program. The bend never goes away: measured at 95% of a pool of 10, the mean was 244 ms against 71 ms at 75% (`captured/pool-api-load.txt`).
17. **Using it.** A latency target is a utilization target: to keep the mean at or under W on one worker, ρ ≤ 1 − S ÷ W, so λ ≤ (1 − S ÷ W) ÷ S. This is where "run at 70%" (Module 3's N+1 sum) comes from; topic 64 turns it into a capacity plan. And the method for anything slow: slow is waiting, so find the queue (door, workers, pool, database) before changing a number. `<Check item="mcq-which-queue" />`
18. **Where the clouds differ, pools** (facts 13, 14, 18, 19): AWS's RDS Proxy "queues or throttles application connections that can't be served immediately from the connection pool"; Azure Database for PostgreSQL has PgBouncer built in on port 6432 (General Purpose and Memory Optimized tiers, not Burstable) and its page says to use it rather than raise `max_connections`; Cloud SQL has Managed Connection Pooling, transaction mode by default. Defaults for `max_connections` come from the instance's memory on all three (RDS: `LEAST(DBInstanceClassMemory/9531392, 5000)`; Azure: 859 for 8 GiB, 5,000 at the top; Cloud SQL: 100 to 1,000 by memory).

### 4.3 The story

**The incident:** Amazon Kinesis, US-EAST-1, 25 November 2020. **Source read on 2026-12-12:** "Summary of the Amazon Kinesis Event in the Northern Virginia (US-EAST-1) Region", https://aws.amazon.com/message/11201/ (© Amazon; `license="linked, not copied"`). What the source says, for the writer to retell in under 200 words after reading it: each server of Kinesis's front-end fleet keeps a thread for every other server in the fleet, so the threads each server needs grow with the size of the fleet; a routine addition of capacity (finished at 3:47 AM PST) took every server over the operating system's limit on threads ("had caused all of the servers in the fleet to exceed the maximum number of threads allowed"); the servers could no longer build the maps they route with; errors began at 5:15 AM; Cognito, CloudWatch, Lambda and others that depend on Kinesis failed with it; the cause was confirmed at 9:39 AM; the fix was to remove the new capacity and restart the fleet a few hundred servers an hour; afterwards AWS moved to fewer, larger servers (fewer threads each) and added an alarm on thread use. The lesson worth keeping: a thread per peer is a pool with no bound, and it grows with something nobody was watching. Place it after idea 7. (The source gives no thread counts and no value for the limit; the story must not either. Its "10:23 PM" for full recovery may be a slip in the source; leave the time of full recovery out.)

A second incident was considered and not read: none of the well-known connection-pool outages (for example a pool exhausted behind a retry loop) was opened, so none is offered.

### 4.4 Checks placed in the lesson (eight)

`mcq-waiting-or-computing` (after 2), `est-amdahl-speedup` and `est-amdahl-limit` (after 3), `predict-recv-q` (after 5), `mcq-why-pool-is-bounded` (after 7), `mcq-async-and-cpu` (after 8), `est-pool-total` (after 12), `predict-show-pools` (after 13), `est-mm1-at-80` (after 14), `mcq-which-queue` (after 17). That is ten; the writer keeps eight: drop `est-amdahl-limit` and `est-pool-total` to the ladder if the parts run long.

### 4.5 Figures

1. **`queue-curve`, one "to try" (new; none of the 33 existing figures fits).** A chart of mean time (in multiples of the service time, 0 to 20) against utilization (0 to 99%), with a slider for utilization and a stepper for workers sharing one queue (1, 2, 4, 8). It draws the one-worker curve as `series-1` and the chosen worker count as `series-2`, marks the slider's point on both, and prints the two multiples ("one worker: 5.0 × the service time; 4 workers: 1.7 ×"). Its sums live in `web/src/figures/queue.ts` with tests: `1 / (1 - rho)` for one worker and the Erlang C mean for c workers (fact 7's general form; for c = 2 it must equal `1 / (1 - rho ** 2)`, which is a ready-made test). Alt text draft: "A chart of average time against how busy a worker is. The line is nearly flat up to half busy, twice the service time at 50%, five times at 80%, ten times at 90%, and climbs out of the chart towards 100%. A second line, for several workers sharing one queue, stays flat for longer and then climbs just as steeply." Caption: "Average time in multiples of the service time. Move the slider past 80%."
2. **`where-requests-wait`, a drawing (new).** Left to right: clients; the server's door with a short row of waiting requests labelled "listen queue: `ss -ltn`"; a box of workers, some busy, labelled "workers: 40"; a pooler with waiting clients labelled "`show pools`: `cl_waiting`" and ten lines to a database labelled "`max_connections` 20". It is the debug lab's system, with the lesson's numbers. Alt text draft: "A request's path through a server. It can wait in three places, each drawn as a short line of boxes: at the server's door before any worker takes it, at the pooler for a free database connection, and inside the database. Each line is labelled with the command that shows its length."

### 4.6 Recap (for `<Recap>`)

The six-month core of section 1, as six bullets, and the two figures' numbers (2, 5, 10, 20).

## 5. Verified facts

All read on 2026-12-12 unless marked. "Tried" rows are this brief's own measurements, with the file that holds the output.

| # | Claim | Source |
| --- | --- | --- |
| 1 | **Amdahl's law.** Speedup = 1 ÷ ((1 − p) + p ÷ s), p the share of the time that benefits and s the speedup of that part; with unlimited speedup of that part the whole approaches 1 ÷ (1 − p). The page's examples: 50% parallel caps at 2 ×, 95% at 20 ×. Presented by Gene Amdahl at the AFIPS Spring Joint Computer Conference, 1967 ("Validity of the single processor approach to achieving large scale computing capabilities"). **Derived** for the lesson: one-worker time T; the splittable part pT takes pT ÷ N on N workers and the rest (1 − p)T is unchanged, so T(N) = (1 − p)T + pT ÷ N and speedup = T ÷ T(N). **Worked exactly:** T = 60 min, p = 45/60 = 3/4, N = 5: T(5) = 15 + 9 = 24 min; speedup 60/24 = 5/2; cap 1 ÷ (1/4) = 4. | https://en.wikipedia.org/wiki/Amdahl%27s_law (CC BY-SA 4.0) |
| 2 | **p from two timings** (derived from fact 1, not on the page): T(N) ÷ T(1) = (1 − p) + p ÷ N, so p = (1 − T(N)/T(1)) ÷ (1 − 1/N). **Worked:** 100 s and 40 s on 4 cores: (1 − 2/5) ÷ (3/4) = 4/5. | derivation |
| 3 | **Tried:** hashing a 400 MB file four times with `sha256sum`: one core, one at a time 1.88 and 2.09 s; one core (`taskset -c 0`), four at once (`xargs -P 4`) 2.02 and 2.42 s; all cores, four at once 0.60 and 0.68 s. | `captured/amdahl-and-cores.txt` |
| 4 | **Tried:** `nightly-invoices` (one 3 s request, then 24 requests of 0.25 s, `xargs -P N`), three runs each: N = 1: 9.15 to 9.32 s; 2: 6.08 to 6.28; 4: 4.55 to 4.66; 8: 3.79 to 3.86; 24: 3.30 to 3.34. Amdahl with p = 2/3: 9, 6, 4.5, 3.75, 3.25. Every run within 4% of the formula and never under it. | `captured/amdahl-and-cores.txt` |
| 5 | **Tried:** 1,000 requests that each wait 500 ms, 500 at a time (`hey -n 1000 -c 500`), against Gunicorn 20.1.0: 4 `sync` workers: 236 answered in 60 s (hey's limit), 5 tasks; 1 worker × 500 threads (`gthread`): all in 1.42 s, 502 tasks, 52 MB against 19 idle; 1 `gevent` worker (an event loop): all in 1.09 s, 2 tasks, 37 MB against 30 idle; 4 workers × 125 threads: 1.55 s, 505 tasks, 70 MB. | `captured/sync-threads-async.txt` |
| 6 | **M/M/1** (Poisson arrivals at rate λ, exponential service at rate μ, one server, first come first served). ρ = λ/μ, stable only for ρ < 1; mean number in the system ρ ÷ (1 − ρ); mean time in the system ("can be computed using Little's law as 1/(μ − λ)"); mean time waiting 1/(μ − λ) − 1/μ = ρ/(μ − λ); the time in the system is exponentially distributed with rate μ − λ. With S = 1/μ: mean time = S ÷ (1 − ρ), mean wait = ρS ÷ (1 − ρ). **Worked exactly:** S = 20 ms (μ = 50 a second), λ = 40 a second: ρ = 4/5; time = 1/(50 − 40) s = 100 ms; wait = 80 ms; 4 in the system on average. The page is cited, not derived here: the derivation needs the balance equations, which the lesson does not teach. | https://en.wikipedia.org/wiki/M/M/1_queue (CC BY-SA 4.0) |
| 7 | **Two workers, one queue (M/M/2):** mean time = S ÷ (1 − ρ²), ρ the utilization of each worker. **Derived** from the Erlang C formula for c = 2: probability of waiting C = 2ρ² ÷ (1 + ρ); mean wait = C × S ÷ (2(1 − ρ)) = ρ²S ÷ (1 − ρ²); add S. **Worked:** S = 50 ms, 30 a second on two workers: ρ = 3/4, time = 50 ÷ (7/16) = 114.3 ms; two separate lines of 15 a second each: 50 ÷ (1/4) = 200 ms. The Erlang C formula itself was **not read on a page today** (see the last section); the c = 2 result was checked against measurement only (below). | derivation |
| 8 | PostgreSQL 16: `max_connections` "Determines the maximum number of concurrent connections to the database server. The default is typically 100 connections … This parameter can only be set at server start." `superuser_reserved_connections`: "The default value is three connections." `reserved_connections` (default zero) reserves slots for roles with `pg_use_reserved_connections`. | https://www.postgresql.org/docs/16/runtime-config-connection.html |
| 9 | PgBouncer: `pool_mode` default `session` ("Server is released back to pool after client disconnects"), `transaction` (released when the transaction finishes), `statement`; `max_client_conn` default 100; `default_pool_size` default 20, "The maximum number of server connections to allow per user/database pair"; `reserve_pool_size` default 0; `max_db_connections` default 0 (unlimited); `query_wait_timeout` default 120 s: "If the query is not assigned to a server during that time, the client is disconnected"; `listen_port` 6432. The page states no licence (© PgBouncer Authors). Ubuntu 24.04 ships 1.22.0. | https://www.pgbouncer.org/config.html |
| 10 | **Tried:** PostgreSQL 16.16 with `max_connections = 20`: 50 `pgbench` clients directly: `FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute` (17 usable slots). Through PgBouncer 1.22.0, pool 10, transaction mode: 47,185 transactions, none failed; `show pools` mid-run `cl_active 17, cl_waiting 33, sv_active 10`; the database saw 10 connections. One client, kept connection: 0.576 ms a query (1,736 a second). New connection per query: 21.0 ms, of which 19.2 connecting (48 a second). New connection per query through PgBouncer: 2.13 ms (469 a second). | `captured/pgbench-connection-cost.txt` |
| 11 | Gunicorn "uses a pre-fork worker model"; "Gunicorn typically needs only 4–12 workers to handle heavy traffic"; "workers = (2 × CPU cores) + 1"; with the `gthread` worker "you can combine workers and threads"; async workers are for "Long blocking calls (external APIs, slow databases)". Ubuntu 24.04 ships 20.1.0 (MIT, per its `copyright` file). The sentence saying a sync worker handles one request at a time was **not found** on today's page; the behaviour was tried (fact 5, and `Recv-Q` in fact 20). | https://gunicorn.org/design/ (the old `docs.gunicorn.org/en/stable/design.html` now answers 404) |
| 12 | nginx: `worker_connections` default 512, "the maximum number of simultaneous connections that can be opened by a worker process", including connections to proxied servers; `worker_processes` default 1. | https://nginx.org/en/docs/ngx_core_module.html |
| 13 | Azure Database for PostgreSQL flexible server (page updated 2026-07-10): default `max_connections` by size, 15 of them reserved: B1ms (2 GiB) 50; 2 vCores 8 GiB 859; 4 vCores 16 GiB 1,718; 8 vCores 32 GiB 3,437; 16 vCores and up 5,000. "Although it's possible to increase the value of `max_connections` beyond the default setting, we advise against it." "If you need more connections, we suggest that you instead use PgBouncer … Use it in transaction mode." Over the limit: `FATAL: sorry, too many clients already.` | https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-limits |
| 14 | Azure's built-in PgBouncer (page updated 2026-11-11): version 1.26.1, port 6432, "supported on General Purpose and Memory Optimized compute tiers", not Burstable; runs on the same VM as the database; defaults `pgbouncer.default_pool_size` 50, `pgbouncer.max_client_conn` 5000, `pgbouncer.pool_mode` transaction; "it becomes a potential single point of failure". | https://learn.microsoft.com/en-us/azure/postgresql/connectivity/concepts-pgbouncer |
| 15 | AWS Lambda: "For each concurrent request, Lambda provisions a separate instance of your execution environment"; "Concurrency = (average requests per second) * (average request duration in seconds)"; default "1,000 concurrent executions across all … functions in an AWS Region"; scaling rate 1,000 environments every 10 seconds per function; a requests-per-second limit of 10 times the concurrency. | https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency.html |
| 16 | Cloud Run: instances deployed from the console have "a default concurrency of 80"; with gcloud or Terraform, "80 times the number of vCPUs"; "You can increase this to a maximum of 1,000." | https://docs.cloud.google.com/run/docs/about-concurrency |
| 17 | Amazon RDS: default `max_connections` for PostgreSQL `LEAST({DBInstanceClassMemory/9531392}, 5000)`, allowed 6 to 262143; MySQL `{DBInstanceClassMemory/12582880}`, capped at 16,000. "`DBInstanceClassMemory` is in bytes" and is smaller than the class's nominal memory. "Database connections consume memory." | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Limits.html |
| 18 | RDS Proxy "establishes a database connection pool and reuses connections in this pool"; it "queues or throttles application connections that can't be served immediately from the connection pool"; past the limits you set it "rejects application connections (that is, it sheds load)". | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html |
| 19 | Cloud SQL for PostgreSQL: default `max_connections` by memory: about 0.5 GB 25; about 1.7 GB 50; from 3.75 GB 100; from 6 GB 200; from 7.5 GB 400; from 15 GB 500; from 30 GB 600; from 60 GB 800; 120 GB and up 1,000. Managed Connection Pooling: "clients connect to an intermediary connection pool cluster instead of connecting directly"; `pool_mode` "transaction (default)" or session (page updated 2026-12-09). | https://docs.cloud.google.com/sql/docs/postgres/flags ; https://docs.cloud.google.com/sql/docs/postgres/managed-connection-pooling |
| 20 | **Tried:** a listening socket's `Recv-Q` in `ss -ltn` is the count of connections waiting to be accepted: with 30 requests a second arriving at one worker that can do 20, `LISTEN 47 2048 0.0.0.0:8000` after 5 s, `94` after 10 s, `0` once the load stopped and the queue drained. | `captured/service-time-and-ss.txt` |
| 21 | **Tried: the curve, one Gunicorn `sync` worker, exponential service time set to 50 ms, Poisson arrivals from `httperf --period e…`, 40 s a level.** Service time measured one at a time (`hey -n 400 -c 1`): 53.1, 51.8, 49.7 ms; `ab -n 400 -c 1`: 46.8 ms. Mean time measured, against S ÷ (1 − ρ) with S = 50: at 4 a second 72.5 and 72.7 (62.5); at 10: 88.3 and 112.9 (100); at 14: 176.7 and 162.4 (166.7); at 16: 242.7 and 252.6 (250); at 18: 706.9 and 733.9 (500; with the measured S of 52 the formula gives about 810). Two workers: 70.2 at 20 a second (fact 7: 66.7), 149.8 at 30 (114; 133 with S = 52), 468.7 at 36 (263; 420 with S = 52). Four workers at 30 a second: 54.1. | `captured/s50-curve.txt`, `captured/service-time-and-ss.txt` |
| 22 | **Tried: the same with a 20 ms service time, 30 s a level, three runs:** at 25 a second 39.5, 52.4, 46.0 ms (40); at 35: 68.3, 71.0, 60.0 (66.7); at 40: 193.2, 135.7, 154.0 (100); at 45: 494.8, 581.4, 394.0 (200). The server's own overhead (about 2 ms a request) is 10% of a 20 ms service time and pushes "80%" to 88%: the lab uses 50 ms. | `captured/s20-three-runs.txt` |
| 23 | **Tried: on a noisy runner.** Both containers pinned to four CPUs (`--cpuset-cpus 0-3`) with `stress-ng --cpu 4` running in the same four: the curve at 10 a second 95.6 and 128.3 ms (100), at 16: 327.5 and 309.3 (250), ratios 0.96 to 1.31; the debug lab's lunch check (120 a second, pool of 10) five times: 73.5, 59.8, 69.6, 59.8, 58.7 ms, nothing failed. | `captured/noisy-4cpu.txt` |
| 24 | **Tried: the API in front of the database, 50 ms a query, 40 threads.** Directly (20 connections): 50 a second, 80.9 ms, no errors; 150 a second, 755 of 1,500 answered 503; 300 a second, half failed. Through a pool of 10: 50 a second 56.1 ms; 150 a second 71.2 ms, none failed, `cl_waiting 24`; 190 a second 244.1 ms, `cl_waiting 30`; 300 a second (over capacity) 2.9 s and timeouts. | `captured/pool-api-load.txt` |
| 25 | **Tried:** Gunicorn's access log on stdout reaches the journal one line a request with the server's own time for it (`%(M)s`, milliseconds); 200 requests at 10 a second gave 200 lines, 52, 47, 55, 44 and 2 in successive 5 s. The lab image's journal is on disk (`/var/log/journal`), so it survives the restart trial. | `captured/access-log-evidence.txt` |
| 26 | The Google SRE book is "Licensed under CC BY-NC-ND 4.0": no derivatives, so it is not on `tools/reading_html.py`'s list; linked only. | https://sre.google/sre-book/table-of-contents/ |
| 27 | HikariCP's "About Pool Sizing": an Oracle demonstration in which cutting a pool from 2,048 connections to 96 took response time "from ~100ms to ~2ms"; "connections = ((core_count * 2) + effective_spindle_count)", quoted from the PostgreSQL wiki's "Number Of Database Connections", which says the formula "has held up pretty well across a lot of benchmarks for years". | https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing ; https://wiki.postgresql.org/wiki/Number_Of_Database_Connections |

**Where sources and measurement disagree, and what was chosen.** (a) The formula's S is the configured 50 ms; the service measured one at a time is 50 to 53 ms. The labs make the learner **measure** S and predict from their own number, and every check accepts a service time from 8% under to 25% over the configured one. (b) At 90% utilization the measured mean was 1.4 times the formula's with the nominal S and within 6% with the measured S. No check reads a measurement above 80%. (c) Latency figures in the lesson are this brief's measurements on the lab's own services, labelled as such; no "typical" thread or connection cost from a blog is quoted.

## 6. Resources

| # | Title | URL | Type | Licence | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main, `optional: true`) | "About Pool Sizing" (HikariCP wiki) | https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing | reading | no licence on the page (a GitHub wiki; the repository's Apache-2.0 covers the code). Linked, not copied | 8 | connection-pools, utilization-curve | 2026-12-12 |
| 1 | "Amdahl's law" (Wikipedia): the definition and the examples | https://en.wikipedia.org/wiki/Amdahl%27s_law | reading | CC BY-SA 4.0 (footer). On the importer's list, but not imported: see below | 6 | amdahl | 2026-12-12 |
| 2 | "M/M/1 queue" (Wikipedia): "Stationary analysis" only | https://en.wikipedia.org/wiki/M/M/1_queue | reference | CC BY-SA 4.0 (footer). Linked | 4 | utilization-curve | 2026-12-12 |
| 3 | PgBouncer configuration: `pool_mode`, `max_client_conn`, `default_pool_size` | https://www.pgbouncer.org/config.html | reference | © PgBouncer Authors, no licence shown. Linked | 5 | connection-pools | 2026-12-12 |
| 4 | PostgreSQL 16, "Connection Settings" | https://www.postgresql.org/docs/16/runtime-config-connection.html | reference | PostgreSQL documentation (the PostgreSQL Licence, per the docs' legal notice; the writer confirms on the day). Linked | 3 | connection-pools | 2026-12-12 |
| 5 | "Summary of the Amazon Kinesis Event in the Northern Virginia (US-EAST-1) Region" | https://aws.amazon.com/message/11201/ | reading | © Amazon. Linked (the `<Story>`'s source) | 10 | workers-and-async | 2026-12-12 |
| 6 | Gunicorn, "Design" | https://gunicorn.org/design/ | reference | Gunicorn is MIT; the page shows no licence of its own. Linked | 4 | workers-and-async | 2026-12-12 |
| 7 | "Understanding Lambda function scaling" (AWS): the concurrency formula | https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency.html | reading | © AWS. Linked | 6 | workers-and-async | 2026-12-12 |

**Why nothing is brought into the page.** The only candidates under a licence on the list are the two Wikipedia articles, and neither is a beginner's text: the M/M/1 page is balance equations, and the Amdahl page spends most of its length on derivations and caveats the lesson doesn't need. ADR-0031's third step applies: our own text carries the topic, every page above is `optional: true`, and the lesson says what each adds. **No video is assigned:** none was watched. Rob Pike's talk "Concurrency is not parallelism" is the well-known one; its slides are Go code, which this learner can't read, and it was not opened. Books (Kleppmann's *Designing Data-Intensive Applications*; the SRE book, fact 26) are not excerpted; neither is needed.

## 7. Practice ladder

Every lab here is a systemd lab on the new shared base (`FROM lab-base-ds`, section 10) with `lab: { init: systemd, restart_trial: true }`. Machines are the network base's: the learner types `on office …`, `on app …`. The stories' names: **the shop** for practice (office, `api`, `db`), **the box office** for the build (`front`, `seats`).

**Rules for every load check in this topic** (from facts 21 to 24; the writer keeps them):

- Service times are **waits**, never computing: a noisy runner's CPUs then change little (fact 23).
- Arrivals come from `httperf --period e…` (Poisson, sent on a clock), from the office. A generator that waits for each answer hides the queue.
- A check on a measured time is a **threshold in the middle of a measured gap**, never a value: 150 ms between the fixed system's 58 to 74 ms and the broken ones' 246 ms to 2.6 s.
- No check reads a measurement taken above 80% utilization. A sheet's measured numbers are accepted from 0.6 to 1.9 times the formula's.
- A learner's own numbers are checked for **following from each other** tightly (2 to 3%) and for matching the lab loosely.
- Each load test is 10 s or less, and a lab's checks hold at most three.
- Before a check that needs an empty system, wait for the listen queue to drain (`Recv-Q` 0), or the last check's backlog fails it (seen: `forty-at-once` reported 0 of 40 behind a backlog).

### 7.1 `example-one-worker` (worked example), skills `utilization-curve`, `find-the-queue`

**Scenery.** `office` (10.0.9.2), `api` (10.0.9.10): the shop's API under Gunicorn as `shop-api@api`, one `sync` worker, settings in `/etc/shop/api.conf` (`WORKERS=1`, `THREADS=1`, `WORKER_CLASS=sync`). `/order` waits for a random time that averages 50 ms (it stands for "ask the stock service"). A "Before your first Module 5 lab" note first: the machines, `on`, the two load tools (`hey`, which sends one request after another, and `httperf`, which sends on a clock whether or not answers come back), and that the shop's API is a program you configure and never read.

Labelled steps:

1. **One at a time: the service time.** `on office hey -n 400 -c 1 http://10.0.9.10:8000/order`; read `Average` (about 0.052 s). Nobody waited, so this is the service time S. Write it in `~/example/service.txt`. Flat out, one worker does 1 ÷ S, about 19 a second.
2. **Half busy.** `on office httperf --server 10.0.9.10 --port 8000 --uri /order --period e0.1 --num-conns 400` (the `e` means random gaps averaging 0.1 s: 10 a second, for 40 s). Read `Reply time [ms]: response`. Utilization is 10 × 0.052 = 0.52; the formula says 52 ÷ 0.48 = 108 ms. Save the output as `~/example/at-10.txt`.
3. **80% busy.** The same with `--period e0.0667 --num-conns 600` (15 a second): 0.78 busy; the formula says 236 ms. Save as `~/example/at-15.txt`. Run it twice and compare the two numbers: they differ, and the lesson said they would.
4. **Watch the queue.** Start 30 a second for 15 s in one terminal (`--period e0.0333 --num-conns 450 --timeout 30`) and in another run `on api ss -ltn` three times: `Recv-Q` climbs (47, then 94 in the prototype). More arrives than one worker can do; the queue never stops growing until the load does. Then look at the API's own log, `journalctl -u shop-api@api -n 5`: its last number is the time the **server** spent on each request, still about 50 ms, while the client waited seconds. The difference is the queue, and the server's own timing never shows it.
5. **A second worker.** `on api nano /etc/shop/api.conf`, `WORKERS=2`, `sudo systemctl restart shop-api@api`. Step 3 again (15 a second): each worker is now 39% busy and the mean falls to about 60 ms. Save as `~/example/two-workers.txt`.
6. **A job with a part that can't be split, and `xargs -P`.** `cat /usr/local/bin/nightly-invoices` (seven lines of shell: one 3 s request, then 24 invoices fetched `"$1"` at a time with `xargs -P`). What `xargs -P 4` does, shown on `seq 1 8 | xargs -P 4 -I{} sh -c 'sleep 1; echo {}'`. `time nightly-invoices 1`, then `4`: 9.2 s and 4.6 s. Four workers, twice as fast: the next lab works out why.

**Checks** (end states): `service-saved` (`service.txt` holds a number from 46 to 62.5, as milliseconds, or 0.046 to 0.0625); `curve-saved` (`at-10.txt` and `at-15.txt` are httperf outputs with 400 and 600 replies and a response time inside 0.6 to 1.9 times the formula's); `two-workers` (the API runs two workers, read from `/etc/shop/api.conf` **and** from the running unit's process count, and `two-workers.txt`'s response time is under 120 ms); `queue-drained` (`Recv-Q` on port 8000 is 0). Wrong fixes: `service-from-a-loaded-run.sh` (saves the 15-a-second mean as the service time), `not-restarted.sh` (file edited, API not restarted), `same-file-twice.sh` (copies `at-10.txt` to `at-15.txt`). About 30 minutes; contract about 4 minutes (the solution runs 3 × 40 s of load).

**Tried:** every measurement in the steps (facts 20, 21, 25, 4). **Not tried:** the lab as a lab (its checks and wrong fixes under `labcheck test`).

### 7.2 Recall on concurrency, parallelism and Amdahl

Every multiple-choice item follows content/README.md's length rules; the brief gives the scenario, the right answer and the distractor ideas, and the writer writes each choice out in full and measures before anything else.

| Id | Type | Skill | Scenario and right answer (tolerance; mistakes; variants) |
| --- | --- | --- | --- |
| `mcq-waiting-or-computing` | mcq | concurrent-or-parallel | A report service's CPUs are 8% busy while requests take 4 s each, almost all of it in one database query. What will adding cores to the report service do? Right: nothing; it is waiting, not computing. Distractors: halve the time if cores double; help only above 50% CPU; make it slower. |
| `mcq-one-core-four-jobs` | mcq | concurrent-or-parallel | Four hashing jobs run "at once" on a machine pinned to one core and finish no sooner than one after another. Right: they were concurrent but not parallel; one core executes one of them at any instant. Distractors: the disk was the limit; `xargs` ran them in turn; hashing can't be done in parallel. |
| `typed-cpu-bound` | typed (`kind: text`) | concurrent-or-parallel | "A job whose time goes on computing, so that it gains from more cores, is called what kind of job?" Answers: `CPU-bound`, `cpu bound`, `compute-bound`. Mistake: `I/O-bound` ("that's work that spends its time waiting"). |
| `est-amdahl-speedup` | estimate | amdahl | A nightly job takes 60 minutes on one worker. 45 of those minutes can be split between workers; the rest can't. How many minutes does it take with 5 workers? Exactly. **24** (`(total - split) + split / workers`). Mistakes: 12 (`total / workers`: "that splits all of it; 15 minutes can't be split"), 9 (`split / workers`: "that's the split part alone"). Variants: 90, 60, 4 → **45** (22.5, 15); 40, 32, 8 → **12** (5, 4). |
| `est-amdahl-limit` | estimate | amdahl | 95% of a job's one-worker time can run in parallel. What is the largest speedup any number of workers can give? Exactly. **20** (`100 / (100 - par)`). Mistakes: 95 (`par`: "the share isn't the speedup"), 5 (`100 - par`: "that's the serial share as a percent; the cap is how many times it goes into the whole"). Variants: 75 → **4** (75, 25); 80 → **5** (80, 20). Not 90: its serial share and its answer are both 10. |
| `est-amdahl-eight` | estimate | amdahl | A report is 80% parallel. What speedup does it get on 8 cores? Within 2%. **3.33** (`100 / ((100 - par) + par / cores)`). Mistakes: 8 (`cores`), 6.4 (`par * cores / 100`: "80% of 8 forgets that the serial part still takes its full time"). Variants: 90, 10 → **5.26** (10, 9); 60, 4 → **1.82** (4, 2.4). |
| `est-parallel-share` | estimate | amdahl | A job takes 100 s on 1 core and 40 s on 4 cores. What percent of its one-core time can run in parallel? Exactly. **80** (`(1 - tn / t1) / (1 - 1 / n) * 100`). Mistakes: 60 (`(1 - tn / t1) * 100`: "that's the time saved, which is only three quarters of the parallel part"), 40 (`tn / t1 * 100`). Variants: 120, 45, 6 → **75** (62.5, 37.5); 200, 110, 10 → **50** (45, 55). |
| `mcq-amdahl-what-to-fix` | mcq | amdahl | A job is 50% serial and runs on 16 cores. Which change helps most? Right: make the serial part faster. Distractors: 32 cores (the cap is 2 ×, and it is nearly there); 64 cores; faster cores for the parallel part only. |

### 7.3 `fill-nightly-speedup` (fill-in), skills `amdahl`, `concurrent-or-parallel`

**Scenery.** The worked example's machines; `nightly-invoices` (prototype: `prototypes/amdahl/nightly-invoices`); `shop-api@api` with `WORKER_CLASS=gthread`, `THREADS=40`. `~/speedup.txt` is there with its six lines' names and `...` for each value:

```text
t1 ...          # seconds for the whole job, 1 at a time (measure)
t4 ...          # seconds, 4 at a time (measure)
parallel ...    # the share of t1 that workers can split, from t1 and t4, as a fraction
speedup8 ...    # what you predict for 8 at a time, as a speedup
limit ...       # the speedup no number of workers can beat
t8 ...          # seconds, 8 at a time (measure after predicting)
```

The prompt: measure, fill in, predict, then measure again. It says the file is read by a program, a `...` left in stops the check ("every word after `t1` must be a number"), and gives the lesson's two formulas by name only ("Amdahl's law, both ways round"), since practice may name what proofs may not.

**Checks**, each one part of `conc-check amdahl ~/speedup.txt` with the job's truth passed from the image (prototype: `prototypes/checker/conc-check`; **tried** on six sheets, `captured/conc-check-cases.txt`):

| Check | End state | Refuses |
| --- | --- | --- |
| `times-are-this-jobs` | `t1`, `t4`, `t8` are each from 3% under to 15% over what the job takes (9, 4.5, 3.75 s) | invented timings; a `t8` copied from `t4` |
| `share-follows` | `parallel` is within 0.02 of (1 − t4/t1) ÷ (3/4) from the sheet's own times, and within 0.05 of the job's 2/3 | "half the time gone, so half is parallel" |
| `prediction-follows` | `speedup8` is within 2% of 1 ÷ ((1 − p) + p/8) from the sheet's own p | `speedup8 4` (twice the workers, twice the speedup), `speedup8 8` |
| `limit-follows` | `limit` is within 2% of 1 ÷ (1 − p) | the worker count; "no limit" |
| `job-was-run` | the API's journal shows the job's 24 invoice requests arriving in three stretches since boot: about 6 s (1 at a time), about 1.5 s (4) and about 0.75 s (8), each within 25% | a sheet worked out from reading the script and never measured (**this sheet passes every other check**: `amdahl-wrong-from-the-script-ideal.txt` got `ok`) |
| `job-intact` | `nightly-invoices` matches its checksum (`netlab intact`) | shortening the job |

Wrong fixes: `share-is-time-saved.sh` (p = 0.5), `linear-speedup.sh`, `limit-is-workers.sh`, `t8-not-measured.sh` (t8 = t1 ÷ 2.4, never run), `all-from-the-script.sh` (ideal numbers, job never run: fails only `job-was-run`), `job-shortened.sh`. About 20 minutes; contract about 3 minutes.

**Tried:** the job's timings (fact 4), the checker's four arithmetic rules. **Not tried:** `job-was-run` as written (its mechanism, the access log in the journal, is fact 25).

### 7.4 Recall on workers, threads and async

| Id | Type | Skill | Scenario and right answer |
| --- | --- | --- | --- |
| `predict-recv-q` | predict_shell | find-the-queue | Captured `ss -ltn` output from the prototype, three samples in three files (`ss-1.txt` to `ss-3.txt`, `Recv-Q` 47, 94, 0, with the base's other listeners left in). `awk '$4 ~ /:8000$/ {print FILENAME, $2}' ss-1.txt ss-2.txt ss-3.txt`. Prints the three names and 47, 94, 0. The explanation: connected and unserved. Pin in Git Bash and with mawk. |
| `mcq-why-pool-is-bounded` | mcq | workers-and-async | Why does a server use a fixed pool of 200 threads and not a new thread for each request? Right: every thread costs memory and scheduler time even while it only waits, and the system has a hard limit, so an unbounded count fails all at once. Distractors: threads can't share memory; the kernel allows only 200; a pool makes each request faster. |
| `mcq-async-and-cpu` | mcq | workers-and-async | A service on one event loop handles 2,000 waiting requests well. A new endpoint computes for 800 ms. What do the other requests see? Right: each waits up to 800 ms more whenever it runs, because the one thread can't switch away from computing. Distractors: nothing, async handles it; only that endpoint is slow; the kernel moves it to another core. |
| `mcq-thread-or-async` | mcq | workers-and-async | 20,000 phones each hold a connection open to receive notifications, mostly idle. Which model fits? Right: an event loop (async I/O). Distractors: a thread per connection; 20,000 processes; a pool of 8 threads with the rest queued. |
| `est-in-progress` | estimate | workers-and-async | An API gets 300 requests a second. Each takes 40 ms, nearly all of it waiting for the database. On average, how many requests are in progress at once? Exactly. **12** (`rate * ms / 1000`). Mistakes: 7.5 (`rate / ms`), 12000 (`rate * ms`: "40 ms is 0.04 of a second"). Variants: 500, 30 → **15**; 120, 250 → **30**. |
| `est-workers-at-target` | estimate | workers-and-async | Each worker handles one request at a time. Requests take 50 ms and 150 arrive a second at the peak. The workers must be at most 70% busy. What is the fewest workers? Exactly. **11** (`ceil(rate * ms / 1000 / (limit / 100))`). Mistakes: 8 (`ceil(rate * ms / 1000)`: "always full, so the queue never clears"), 10 (`floor(rate * ms / 1000 / (limit / 100))`: "10 workers would be 75% busy"). Variants: 90, 120, 65 → **17** (11, 16); 400, 16, 75 → **9** (7, 8). |
| `est-thread-stacks` | estimate | workers-and-async | A server starts one thread for each open connection and each thread holds 1 MB. 12,000 phones keep a connection open. How many GB is that (1 GB = 1,000 MB)? Exactly. **12** (`conns * mb / 1000`). Mistake: 12000 (the MB). Variants: 50000, 0.5 → **25**; 8000, 2 → **16**. The prompt says "holds 1 MB": it is a given, not a claim about any runtime. |
| `mcq-lambda-concurrency` | mcq | workers-and-async | A Lambda function takes 200 ms and gets 5,000 requests a second. How many execution environments does it need? Right: 1,000, because each environment handles one request at a time (rate × duration). Distractors: 5,000; 25; 1, since Lambda scales inside one. (AWS's own example, fact 15.) |
| `mcq-cloud-run-concurrency` | mcq | workers-and-async | A Cloud Run service's instances each compute hard for every request. Which setting change protects latency? Right: lower the instance's maximum concurrency towards the vCPU count. Distractors: raise it to 1,000; leave it at 80, it only matters for memory; set minimum instances to 0. |

### 7.5 Recall on connection pools

| Id | Type | Skill | Scenario and right answer |
| --- | --- | --- | --- |
| `est-pool-total` | estimate | connection-pools | 12 API servers each keep a pool of 25 database connections. The database's `max_connections` is 250, and 3 of those are kept for superusers. In a busy hour every pool fills. How many connections are refused? Exactly. **53** (`servers * pool - (limit - kept)`). Mistakes: 50 (`servers * pool - limit`), 0 (`"0"`: "each pool is under 250, but they add up to 300"). Variants: 8, 40, 300, 3 → **23** (20, 0); 20, 10, 160, 3 → **43** (40, 0). |
| `est-pool-per-server` | estimate | connection-pools | A database allows 200 connections: 3 are kept for superusers and 17 for the reporting and admin tools. 9 API servers share the rest equally. What is the largest pool each can have? Exactly. **20** (`floor((limit - kept - tools) / servers)`). Mistakes: 22 (`floor(limit / servers)`), 180 (`limit - kept - tools`). Variants: 500, 3, 47, 30 → **15** (16, 450); 100, 3, 7, 4 → **22** (25, 90). |
| `est-connection-share` | estimate | connection-pools | Opening a database connection takes 20 ms and the query 2 ms. A program opens a new connection for every query. What percent of the time goes on connecting? Within 1 (absolute, unit %). **90.9** (`open / (open + query) * 100`). Mistakes: 10 (`query / open * 100`), 9.09 (`query / (open + query) * 100`). Variants: 15, 5 → **75** (33.3, 25); 30, 1.5 → **95.2** (5, 4.76). |
| `est-pool-busy` | estimate | connection-pools | A pool has 10 connections. Each query holds one for 50 ms, and 150 queries arrive a second. What percent busy is the pool? Exactly. **75** (`rate * ms / 1000 / pool * 100`). Mistakes: 750 (`rate * ms / 1000 * 100`: "that's one connection's worth; there are 10"), 7.5 (`rate * ms / 1000`: "that's how many connections are in use, not a percent"). Variants: 400, 30, 20 → **60** (1200, 12); 272, 25, 8 → **85** (680, 6.8). |
| `est-rds-default` | estimate | connection-pools | An RDS for PostgreSQL instance reports a `DBInstanceClassMemory` of 7,600,000,000 bytes. What does its `max_connections` default to? Within 1%. **797** (`min(floor(mem / 9531392), 5000)`; the divisor is the known number, fact 17). Mistake: 5000 (`"5000"`: "that's the cap, which this instance is far below"). Variants: 16,000,000,000 → **1678**; 30,000,000,000 → **3147**. No `prices_as_of`: it is a documented formula, not a price; the explanation carries the page and the date. |
| `predict-show-pools` | predict_shell | find-the-queue | The prototype's captured `show pools` (psql's `-A -t` form, `|`-separated, in `pools.txt`: `shop|shop|11|14|0|0|10|…|transaction`). `awk -F'|' '$1 == "shop" {print "waiting", $4, "in use", $7}' pools.txt`. Prints `waiting 14 in use 10`. The explanation names `cl_waiting` and `sv_active`. |
| `mcq-refused-or-waiting` | mcq | connection-pools | With no pooler, the 21st client of a database that allows 20 gets what? Right: an error at once. Distractors: it waits for a free connection; the oldest idle connection is closed for it; the database starts a 21st process and slows down. |
| `mcq-session-mode` | mcq | connection-pools | An API keeps 40 connections to PgBouncer open all day. In session mode with a pool of 10, what happens to the 11th? Right: it waits until one of the first ten disconnects, which may be never; transaction mode would hand a connection on after each transaction. Distractors: session mode shares connections between queries; PgBouncer opens an 11th connection; it is refused at once. |
| `typed-pooler-port` | typed (`kind: text`) | connection-pools | "On which port does PgBouncer listen by default, on a server and in Azure's built-in one?" Answers: `"6432"`. Mistake: `"5432"` ("that's PostgreSQL's own port; pointing a program at it goes round the pooler"). |
| `mcq-raise-max-connections` | mcq | connection-pools | A team hits "too many clients" and wants `max_connections` raised from 100 to 2,000. What is the risk? Right: each connection costs the database memory, busy or idle, so the server can run out under load; a pooler in front is the usual answer. Distractors: none, it is only a counter; PostgreSQL caps it at 1,000; queries get slower in proportion. |
| `mcq-cloud-poolers` | mcq | connection-pools | Which pairing is right? Right: AWS, RDS Proxy; Azure Database for PostgreSQL, built-in PgBouncer on port 6432; Cloud SQL, Managed Connection Pooling. Three distractors of the same shape with the names crossed. (A list-shaped item: write four lists of one shape, or split it into an item a cloud.) |

### 7.6 Recall on the curve

| Id | Type | Skill | Scenario and right answer |
| --- | --- | --- | --- |
| `est-utilization` | estimate | utilization-curve | One worker. Each request takes 20 ms and 45 arrive a second. What percent of the time is the worker busy? Exactly. **90** (`rate * ms / 1000 * 100`). Mistakes: 225 (`rate / ms * 100`), 0.9 (`rate * ms / 1000`: "that's the fraction; as a percent it is 90"). Variants: 12, 50 → **60**; 150, 5 → **75**. |
| `est-mm1-at-80` | estimate | utilization-curve | One worker. Requests take 20 ms on average and arrive at random, 40 a second. What is the mean time a request spends, waiting and being served, in ms? Within 2%. **100** (`ms / (1 - rate * ms / 1000)`). Mistakes: 20 (`ms`: "that's with nobody waiting; the worker is 80% busy"), 36 (`ms * (1 + rate * ms / 1000)`: "the wait doesn't grow in step with the load"), 25 (`ms / (rate * ms / 1000)`). Variants: 50, 12 → **125** (50, 80, 83.3); 10, 95 → **200** (10, 19.5, 10.5). |
| `est-multiple-of-service` | estimate | utilization-curve | At 50% busy a request spends 2 times the service time. At 90% busy, how many times the service time? Exactly. **10** (`100 / (100 - busy)`). Mistakes: 3.6 (`2 * busy / 50`: "in step with the load"), 1.9 (`1 + busy / 100`). Variants: 95 → **20** (3.8, 1.95); 80 → **5** (3.2, 1.8). |
| `est-rate-for-target` | estimate | utilization-curve | One worker takes 25 ms a request. The mean time must stay at or under 100 ms. What is the highest arrival rate, a second? Exactly. **30** (`(1 - ms / target) / ms * 1000`). Mistakes: 40 (`1000 / ms`: "that's flat out, where the queue never stops growing"), 10 (`1000 / target`). Variants: 40, 200 → **20** (25, 5); 10, 50 → **80** (100, 20). |
| `est-wait-alone` | estimate | utilization-curve | One worker, 20 ms a request, 45 a second at random. How many ms does a request spend **waiting**, before its own service starts? Within 2%. **180** (`rate * ms / 1000 * ms / (1 - rate * ms / 1000)`). Mistakes: 200 (`ms / (1 - rate * ms / 1000)`: "that's waiting and service together"), 18 (`rate * ms / 1000 * ms`). Variants: 50, 16 → **200** (250, 40); 10, 80 → **40** (50, 8). |
| `est-two-share-a-queue` | estimate | utilization-curve | Two workers share one queue. Each request takes 50 ms and 30 arrive a second. What is the mean time, in ms? Within 2%. **114.3** (`ms / (1 - (rate * ms / 1000 / 2) ** 2)`). Mistake: 200 (`ms / (1 - rate * ms / 1000 / 2)`: "that's two separate lines of 15 a second; a shared queue never leaves a worker idle while someone waits"). Variants: 20, 80 → **55.6** (100); 100, 10 → **133.3** (200). The lesson gives this formula in idea 16; review-only if the writer finds idea 16 too much. |
| `mcq-why-it-bends` | mcq | utilization-curve | Why does a queue form at 80% busy, when the worker is idle a fifth of the time? Right: arrivals and service times vary, so work bunches up, and idle moments between bunches can't be saved for the next one. Distractors: the worker slows down as it warms up; 80% is the kernel's limit for one process; the formula counts the service time twice. |
| `mcq-server-says-fast` | mcq | find-the-queue | The API's own log says each request took 50 ms; clients measure 900 ms. Right: the requests wait before the server starts its clock, in the listen queue. Distractors: the client's clock is wrong; the network adds 850 ms; the log shows the fastest request only. |
| `predict-httperf-mean` | predict_shell | utilization-curve | Two captured `httperf` outputs from the prototype (10 and 16 a second; `Reply time [ms]: response 88.3` and `242.7`). `grep -h '^Reply time' at-10.txt at-16.txt \| awk '{print $5}'`. Prints the two means. The explanation: 60% more load, nearly three times the time. |
| `mcq-which-queue` | mcq | find-the-queue | `ss -ltn` shows `Recv-Q 0` on the API's port; `show pools` shows `cl_waiting 31, sv_active 10`; the database's CPUs are idle. Where are requests waiting, and what is short? Right: at the pooler, for a database connection: the pool is the bottleneck. Distractors: at the API's door, for a worker; inside the database, for CPU; on the network. |
| `mcq-queue-at-the-door` | mcq | find-the-queue | `Recv-Q 212` on the API's port; `cl_waiting 0, sv_active 3` of a pool of 10. Right: at the API's door: it has too few workers to use the connections it has. Distractors: at the pooler; in the database; the pool is too small. |

### 7.7 `write-pool-in-front` (write), skills `connection-pools`, `find-the-queue`

**Scenery.** `office`, `api` (Gunicorn, 40 threads, each order one 50 ms query, opening a connection each time, straight to the database), `db` (PostgreSQL 16, `max_connections = 20`, a `shop` role and a `reports` role). PgBouncer is installed on `api` as `pgbouncer@api`, enabled, with a `pgbouncer.ini` that holds only its `[databases]` line and the listen and auth lines; its pool settings are the learner's to write. The prompt: at 150 orders a second half of them fail (`on office loadtest 150 10` shows it; `loadtest` is the base's wrapper round `httperf`, printing `sent … ok … failed … mean_ms …`); put the pooler in front so that every order is answered. It names the files (`on api nano /etc/pgbouncer/pgbouncer.ini`, `/etc/shop/api.conf`), the three settings by name (this is practice), `sudo systemctl reload pgbouncer@api`, `show pools;` through `on api psql -p 6432 -U shop pgbouncer`, and the rule: the API may use at most 12 of the database's connections, and the pool must be at most 70% busy at 150 a second.

**Checks:** `orders-answered` (150 a second for 10 s: none failed, mean under 150 ms); `through-the-pooler` (during a 4 s load the database's `shop` connections are at most 12 and the pooler holds at least one); `pool-sized` (the running pool, from `show databases`, is 11 or 12: 150 × 0.05 ÷ 0.7 = 10.7); `pool-saved` (the file's `default_pool_size` equals the running one); `handed-on` (`pool_mode` in effect is `transaction`); `reports-get-in` (five `reports` connections succeed during the load); `database-budget` (`max_connections` is still 20). Wrong fixes: `session-mode.sh` (default mode left: the API's connections are short, so this one **passes the load test**; only `handed-on` fails, and the prompt must give the reason the rule exists: the reporting tool's long sessions), `pool-of-20.sh`, `pool-of-8.sh` (94% busy: passes or fails the load test by luck, fails `pool-sized`), `bypass-and-raise.sh` (`max_connections = 500`), `live-only.sh` (`set default_pool_size` on the console), `api-not-moved.sh` (pooler right, API still on 5432). About 30 minutes; contract about 6 minutes.

**Tried:** the whole mechanism on the debug prototype's image (fact 24; `captured/debug-contract-run1.txt`, where the same checks ran). **Not tried:** this lab's own files; `handed-on`; PgBouncer starting from a file with no pool lines.

### 7.8 `write-curve-sheet` (write; also a review lab), skills `utilization-curve`

**Scenery.** `office` and `api` with a **refunds** service, one worker, whose service time is this lab's own (35 ms in this lab; 60 ms in the review variant, section 9), not told. The learner measures the service time one at a time, measures the mean at three named rates (6, 12 and 18 a second: 21%, 42% and 63% busy), predicts each from their own service time, and works out the highest rate that keeps the mean at or under 150 ms. `~/curve.txt`, from blank, in the format `conc-check --help` prints:

```text
service_ms 36.8
capacity 27.2
at 6 0.22 47.2 49.1
at 12 0.44 65.9 71.0
at 18 0.66 109 96.4
limit_rate 20.5
```

**Checks** (parts of `conc-check curve`, **tried** on six sheets):

| Check | End state | Refuses |
| --- | --- | --- |
| `service-measured` | `service_ms` is from 8% under to 25% over the service's own; `capacity` is 1,000 ÷ it, within 2% | a service time taken from a loaded run (`curve-wrong-service-from-loaded-run.txt`) |
| `predictions-follow` | each row's utilization is rate × service time (within 0.02) and its prediction is S ÷ (1 − ρ) (within 3%), from the sheet's own S | a straight-line prediction (`curve-wrong-linear.txt`) |
| `measured-is-real` | each measured time is 0.6 to 1.9 times the formula's for this service, and they rise with the rate | flat or invented measurements (`curve-wrong-measured-flat.txt`) |
| `limit-follows` | `limit_rate` is (1 − S ÷ 150) ÷ S within 3% from the sheet's own S, and within 20% of the service's | the flat-out capacity (`curve-wrong-limit-is-capacity.txt`) |
| `runs-happened` | the service's journal shows, for each of the three rates, at least 20 s in a row with requests arriving within 25% of it | predictions copied into the measured column (**passes every other check**: `curve-copied-prediction.txt` got `ok`) |
| `limit-holds` | the check itself sends the sheet's `limit_rate` for 10 s and the mean is under 2 × 150 ms | a limit that is consistent on paper and wrong for the service |

Wrong fixes: one a row above, plus `one-worker-became-two.sh` (adds a worker to make the numbers better: a `service-intact` check reads the unit's worker count and the sealed config). About 35 minutes; contract about 6 minutes (the solution measures for 3 × 30 s).

**Tried:** the measurements (facts 21 to 23), the checker, the journal count (fact 25). **Not tried:** `limit-holds` and `runs-happened` as checks; the 35 ms and 60 ms service times (20 and 50 were).

### 7.9 Ladder order for `topic.yaml`

`example-one-worker`, `mcq-waiting-or-computing`, `mcq-one-core-four-jobs`, `typed-cpu-bound`, `est-amdahl-speedup`, `est-amdahl-limit`, `est-amdahl-eight`, `est-parallel-share`, `fill-nightly-speedup`, `predict-recv-q`, `mcq-why-pool-is-bounded`, `mcq-async-and-cpu`, `mcq-thread-or-async`, `est-in-progress`, `est-workers-at-target`, `est-pool-total`, `est-pool-per-server`, `est-connection-share`, `est-pool-busy`, `predict-show-pools`, `mcq-refused-or-waiting`, `mcq-session-mode`, `typed-pooler-port`, `write-pool-in-front`, `est-utilization`, `est-mm1-at-80`, `est-multiple-of-service`, `est-rate-for-target`, `mcq-why-it-bends`, `mcq-server-says-fast`, `mcq-which-queue`, `write-curve-sheet`. That is 28 quick items (about 42 minutes), a worked example, a fill-in and two writes. Review-only: `mcq-amdahl-what-to-fix`, `est-thread-stacks`, `mcq-lambda-concurrency`, `mcq-cloud-run-concurrency`, `est-rds-default`, `mcq-raise-max-connections`, `mcq-cloud-poolers`, `est-wait-alone`, `est-two-share-a-queue`, `predict-httperf-mean`, `mcq-queue-at-the-door`, and section 9's two.

Multiple choice: 11 in the ladder, 6 review-only. Estimates: 20 in all, every one with two variants.

**Practised before proven:**

| Skill | Practised in |
| --- | --- |
| amdahl | four estimates, the fill-in (measure, share, predict, limit) |
| concurrent-or-parallel | three items; the lesson's one-core measurement; the fill-in's job is waiting work that still obeys Amdahl |
| workers-and-async | the worked example's second worker; five items; `est-workers-at-target` is the build's sum |
| connection-pools | six items; the write lab writes PgBouncer's settings and moves the API |
| utilization-curve | the worked example (measure, compare); four estimates; the curve sheet |
| find-the-queue | the worked example's step 4; three items on real output; the pool lab's `show pools` |

## 8. Proofs

### 8.1 Build: `build-box-office` (60 minutes), skills: all six but `amdahl` (see 8.4)

**Story.** A theatre's box office goes on sale on Friday. Machines: `office`, `front` (the ticket API under Gunicorn as `tickets-api@front`, and PgBouncer as `pgbouncer@front`), `seats` (PostgreSQL). As delivered: the API has one worker and one thread; PgBouncer has no pool settings and the API doesn't use it; the database has `max_connections = 100`. A second service on `front`, `refunds@front`, is one worker by design (refunds are taken strictly in turn) and is not to be changed.

**The prompt** gives what must be true and no setting's name, command or formula:

1. **The on-sale peak is 200 sales a second.** Each sale is one database query that takes 40 ms. Every sale must be answered, and the mean answer time at the peak must be under 150 ms.
2. **The database server has memory for 30 connections**, and must be set to allow exactly that. Of those, 3 are the database's own reserve, 5 belong to the finance team's reporting tool (the `finance` role), and the rest are the most the API may ever hold. Finance must be able to connect 5 times in the middle of the peak.
3. **Nothing that holds sales in progress may be more than 70% busy at the peak**: neither the API's workers nor the pool.
4. **A burst must wait, not fail:** 400 sales arriving within one second are all answered within 3 seconds.
5. **`~/refunds.txt`, a sheet for the refunds service** in the curve sheet's format without the `at` lines: its service time, its flat-out capacity, and the highest refund rate that keeps the mean at or under 250 ms.
6. Everything lasts a restart.

The prompt lists the machines, the three services and their unit names, where each keeps its configuration (`/etc/tickets/api.conf`, `/etc/pgbouncer/pgbouncer.ini`, `/etc/postgresql/16/main/conf.d/`), `on office loadtest RATE SECONDS`, and that `conc-check --help` prints the sheet's format.

**The sums the learner must produce** (none is in the prompt): in progress at the peak 200 × 0.04 = 8; at 70%, at least 8 ÷ 0.7 = 11.4, so 12 workers or threads and a pool of 12 or more; the API may hold 30 − 3 − 5 = 22, so the pool is 12 to 22; the burst needs the pooler to take 400 clients and the API to hold 400 in progress or queue them at its door (either passes: 400 sales through a pool of 12 take 400 × 0.04 ÷ 12 = 1.3 s); refunds: S measured (45 ms in this lab), limit (1 − 45/250) ÷ 0.045 = 18.2 a second.

**Checks** (descriptions state end states):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `peak-answered` | 200 a second for 10 s from the office: none failed, mean under 150 ms | too few workers; no pooler (direct connections fail or crawl: fact 24) |
| `through-the-pooler` | during a 4 s peak, the database's connections for the API's role are at most 22 and all come from the pooler's address | the API pointed straight at the database |
| `pool-in-range` | the pool in effect (`show databases`) is 12 to 22 and equals the file's | 8 ("in progress is 8": always full); 27 (finance locked out); a console-only change |
| `workers-in-range` | the API's workers × threads, from its file and from the running unit's tasks, is at least 12 | one worker with a big pool behind it |
| `database-limit` | `show max_connections` is 30, and the file says so | leaving 100; raising it to make room |
| `finance-gets-in` | five `finance` connections succeed during a peak | a pool that takes every slot |
| `burst-waits` | 400 requests started within a second (the base's `burst` helper) are all answered inside 3 s | a client limit of 100 at the pooler (the default: the 101st is refused); one worker |
| `refunds-sheet` | `conc-check curve ~/refunds.txt` with this lab's truth: service time, capacity and limit follow from each other and match the service | flat-out capacity as the limit |
| `refunds-measured` | the refunds service's journal shows at least 300 requests arriving one at a time (never two in progress) since boot | the service time read off a config file or guessed |
| `refunds-limit-holds` | the check sends the sheet's limit rate for 10 s: mean under 500 ms | a limit that only looks right |
| `refunds-untouched` | `refunds@front` still has one worker; scenery intact | "fixing" refunds by adding workers |

The restart trial reruns all eleven after `docker restart`.

**Wrong fixes** (each fails at least one check; the writer confirms each fails only its own where the table says so): `pool-of-8.sh`, `pool-of-27.sh`, `no-pooler-big-database.sh` (`max_connections = 300`, API direct), `limit-left-at-100.sh`, `one-worker.sh` (pool right, API still one at a time), `client-limit-default.sh` (no `max_client_conn`: fails `burst-waits`), `pool-on-the-console.sh`, `session-mode.sh` (**check first whether it fails anything here**: the API's connections are short; if it passes everything, the prompt gains "finance's sessions last minutes" and a check like 7.7's `handed-on`), `refunds-capacity-as-limit.sh`, `refunds-sheet-not-measured.sh`, `refunds-two-workers.sh`, `started-by-hand.sh` (PgBouncer run from a shell, unit not enabled: fails after the restart).

**Tried:** the pooler, the database limit, the load thresholds, `finance-gets-in` (as `reports-get-in`), `pool-in-range` with a live-only change, workers × threads by behaviour, all on the debug prototype (8.2), where the same seven checks ran on a different story. **Not tried:** this lab's image and contract; `burst-waits` and its 3 s; `refunds-measured`'s "never two in progress" reading of the journal; a 40 ms query and 200 a second (50 ms and 120 to 190 were).

**CI time.** Boot about 2 s (measured, 956 ms of it systemd's), services settled in 4 s more; the solution about 60 s (it measures refunds); the checks about 55 s (three load tests, one burst, one limit test). Fourteen containers: **about 16 minutes**. To trim: drop `pool-on-the-console.sh` and `started-by-hand.sh` (the restart trial covers both), and run `refunds-limit-holds` for 6 s.

### 8.2 Debug: `debug-slow-at-lunch` (45 minutes), skills `find-the-queue`, `connection-pools`, `workers-and-async`

**Prototype: `prototypes/debug/`, tried whole.**

**Prompt** (purpose, symptoms, count, rules; never what or where). The shop takes orders through its API on `app` (Gunicorn, `shop-api@app`), which keeps its orders in PostgreSQL on `db` (`postgres@db`); a connection pooler, PgBouncer, runs on `app` (`pgbouncer@app`). Each order is one database query that takes 50 ms. At lunchtime 120 orders arrive a second. Since Monday:

- at lunchtime most orders take seconds, and customers give up (`on office loadtest 120 10` sends ten seconds of lunchtime and counts);
- an order placed alone is answered in a fraction of a second.

There are three faults. Fixing one can change what you see. Rules: the database server has memory for 20 connections and must keep that limit; of those, the API may use at most 12, because 3 are the database's reserve and 5 belong to the reporting tool, which must still be able to connect at lunchtime; nothing that holds orders in progress may be more than 70% busy at lunchtime; don't change the shop's programs; everything must last a restart.

**The faults** (in the image; `prototypes/debug/machines/app/`):

1. `/etc/shop/api.conf`: `THREADS=4` with one worker: four orders in progress, where lunchtime needs 6 on average. The queue is at the API's door (`Recv-Q` climbs).
2. The same file's connection line points at the database itself (`host=10.0.1.20 port=5432`), not at the pooler. Hidden while fault 1 stands (four connections never trouble a limit of 20); once the API can hold 40 orders, a quarter of lunchtime's orders get `503` and the database's log says `remaining connection slots are reserved…`.
3. `/etc/pgbouncer/pgbouncer.ini`: `default_pool_size = 2`: 40 orders a second at most. Hidden until the API uses the pooler; then `show pools` reads `cl_waiting 38, sv_active 2` and the database is nearly idle.

**Tried, the chain as the learner meets it** (`captured/debug-contract-run1.txt`): untouched, 408 of 1,200 answered, mean 2.6 s; fault 1 alone fixed, 907 of 1,200, mean 246 ms, the rest refused; faults 1 and 2 fixed, 275 of 1,200, mean 2.6 s again; all three, 1,200 of 1,200, mean 68 ms.

**Checks** (prototype: `prototypes/debug/dbg-checks.sh`):

| Id | End state | Fails on |
| --- | --- | --- |
| `lunch-served` | 120 orders a second for 10 s: none failed, mean under 150 ms | any fault left (2.6 s, 246 ms with failures, 2.6 s) |
| `through-the-pooler` | during a lunchtime load the database's `shop` connections are at most 12 and the pooler holds them | fault 2 left; a pool of 17 or 100 |
| `pool-sized` | the pool in effect is 9 to 12 (120 × 0.05 ÷ 0.7 = 8.6) | fault 3 left; `default_pool_size = 100` |
| `pool-saved` | the running pool equals the file's | a change made on the pooler's console |
| `database-budget` | `max_connections` is 20 | "fixing" fault 2 by raising it (tried: with 500 the lunch test **passes** at 122 ms; only this check and the two above refuse it) |
| `reports-get-in` | five `reports` connections succeed during the load | a pool of 17 or more (tried: 0 of 5 connected) |
| `forty-at-once` | 40 requests that each wait a second are all answered in 1.6 s (the API holds at least 40 in progress), after the listen queue has drained | fault 1 left |
| `programs-intact` | `netlab intact` on the API's program and launcher | a patched API |

**Wrong fixes** (seven written, six run; each failed as the table says): `threads-only.sh`, `four-at-once.sh` (faults 2 and 3 only), `pool-left-small.sh`, `pool-of-100.sh`, `pool-of-17.sh`, `raise-max-connections.sh`, `pool-live-only.sh` (**as written it did not make the change**: `sudo` dropped the password variable, so it ran as "pool left small"; the mechanism was then tried by hand: `set default_pool_size = 5` on the console showed 5 running against 10 in the file, and a reload put it back. Write it as `on app env PGPASSWORD=… psql …`). To add: `async-and-direct.sh` (`WORKER_CLASS=gevent` straight at the database: thousands in progress, hundreds refused), `restart-everything.sh`, `api-edited.sh`.

**The prototype's weaknesses, for the writer.** (a) `forty-at-once` failed with "0 of 40" for a wrong fix whose API did hold 40, because the previous load's backlog was still queued: wait for `Recv-Q` 0 first (section 7's rules). (b) "The API may hold at least 40 in progress" is a number the prompt doesn't give; the learner needs only 9 (6 in progress ÷ 0.7). Lower the check to "12 at once" so that any answer from the 70% rule passes, and rename it. (c) The rule about 70% names no setting but does point at pools; that is as far as a rule can go without the arithmetic becoming a guess.

**CI time.** Measured: eleven containers (pristine, solution, restart, seven wrong, one rerun) in about 7.5 minutes on the owner's PC with other designers' containers running; each check run takes about 35 s. With ten wrong fixes: **about 10 minutes**.

### 8.3 Explain

**Prompt.** "A team tells you their API is slow at busy times and asks for a bigger server. Explain, in your own words, how you would decide whether more cores would help, using the difference between work that computes and work that waits, and what Amdahl's law says about the most they could gain. Then explain where a request can wait on its way through a server and its database, how you would tell which wait is the long one, and why a pooler in front of a database is usually a better answer than raising the database's connection limit. Last, explain why a service that is 90% busy is so much slower than one that is 50% busy, with numbers, and what that means for how busy you let it get. Say one way the three clouds differ in any of this."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `computing-or-waiting` | yes | more cores help only CPU-bound work; a request that waits on a database or another service needs concurrency (workers, threads or an event loop), not cores; concurrency and parallelism told apart correctly |
| `amdahl` | yes | only the part that can be split speeds up; the cap is 1 ÷ (1 − p), with a correct worked number (for example 90% parallel: at most 10 times) |
| `where-it-waits` | yes | at least three of: the listen queue at the server's door, a worker or thread pool, a connection pool or pooler, the database; and how each is seen (`ss -ltn`'s `Recv-Q`, the pooler's waiting clients, the database's connection count or log) |
| `pooler-not-limit` | yes | a connection is costly to open and costs the database memory while open; pools add up across servers; a pooler shares a few connections among many clients and makes the excess wait where raising the limit moves the risk into the database |
| `the-curve` | yes | mean time = service time ÷ (1 − utilization) for one worker, or its numbers (2 × at 50%, 10 × at 90%); the cause is variation in arrivals and service with no way to save idle time; so a target utilization well under 100% (about 70%) is kept |
| `clouds-differ` | no | for example: Lambda runs one request per environment while Cloud Run shares an instance among up to 80 by default; RDS Proxy, Azure's built-in PgBouncer and Cloud SQL's managed pooling; default `max_connections` set from instance memory |

### 8.4 Where Amdahl is proven

The build has no Amdahl part: adding the nightly job to the box office would make it a 75-minute lab with two unrelated halves. `amdahl` is proven in three places: the explain rubric's required `amdahl` line, the review pool's five estimates (with variants, so the numbers can't be remembered), and the review lab `review-export-speedup` (section 9). If the coordinator wants every skill inside the build, the cheapest addition is a seventh requirement, "`~/export.txt`: the nightly seat export's parallel share, its speedup at 8 and its limit", with the fill-in's checker and another job's numbers: about 10 more minutes for the learner and 12 s for the checks.

## 9. Review pool

At least two come-back questions a skill; mostly produced answers.

- amdahl: `est-amdahl-eight`, `est-parallel-share`, `mcq-amdahl-what-to-fix` (review-only), and **`est-next-doubling`** (review-only): a job is 90% parallel and runs on 8 cores; by what percent does its run time fall on 16? Within 1 (absolute). **26.5** (`(1 - ((100 - par) + par / (cores * 2)) / ((100 - par) + par / cores)) * 100`). Mistake: 50 (`"50"`: "twice the cores halves only the parallel part"). Variants: 80, 4 → **25**; 95, 16 → **27.1**.
- concurrent-or-parallel: `mcq-one-core-four-jobs`, `typed-cpu-bound`, and **`mcq-more-threads-cpu-bound`** (review-only): a video encoder uses all 8 cores at 100%; someone raises its thread pool from 8 to 64. Right: no faster, and a little slower from switching; the cores were the limit. Distractors: eight times faster; faster until memory runs out; it now waits on I/O.
- workers-and-async: `est-in-progress`, `est-workers-at-target`, `mcq-async-and-cpu`, `est-thread-stacks`, `mcq-lambda-concurrency`, `mcq-cloud-run-concurrency` (the last three review-only).
- connection-pools: `est-pool-total`, `est-pool-per-server`, `est-pool-busy`, `mcq-session-mode`, `typed-pooler-port`, `est-rds-default`, `mcq-raise-max-connections`, `mcq-cloud-poolers` (the last three review-only).
- utilization-curve: `est-mm1-at-80`, `est-multiple-of-service`, `est-rate-for-target`, `est-wait-alone`, `est-two-share-a-queue`, `predict-httperf-mean` (the last three review-only).
- find-the-queue: `predict-recv-q`, `predict-show-pools`, `mcq-which-queue`, `mcq-queue-at-the-door` (review-only), `mcq-server-says-fast`.

**`review_labs`:** two, each 10 to 15 minutes.

1. **`review-one-queue`** (a debug, `find-the-queue`): the shop of 8.2 with **one** fault, on a service whose numbers differ (80 orders a second, 60 ms a query, a database of 16 connections): the pool is 3. The same checks with the new numbers. One fault, because a three-fault chain is not a 15-minute refresher. Tried only as part of 8.2's chain.
2. **`review-export-speedup`** (a write, `amdahl`): the fill-in's sheet from blank on another job (a 2 s serial request and 30 fetches of 0.2 s: p = 0.75, cap 4, T(1) = 8, T(4) = 3.5, T(8) = 2.75). Not tried with these numbers.

`write-curve-sheet`'s 60 ms variant is a third candidate; it takes 20 minutes because the measuring can't be hurried, so it is left out of `review_labs`.

## 10. Platform work needed first

### 10.1 What this topic asks of `lab-base-ds`

`FROM lab-base-net`, one more `RUN`. Everything is from Ubuntu 24.04's archive: no download from outside it, so no pin by SHA-256 is needed. Versions, licences and sizes read in the prototype image on 2026-12-12 (`dpkg-query`, each package's `copyright` file):

| Package | Version | Licence | Installed size | For |
| --- | --- | --- | --- | --- |
| `postgresql-16` (with `postgresql-client-16`) | 16.16-0ubuntu0.24.04.1 | PostgreSQL | 44.5 + 4.3 MB, **plus `libllvm17t64`, 121 MB**, which the package depends on and no lab uses | the database; `pgbench` and `psql` come with it |
| `pgbouncer` | 1.22.0-1build4 | ISC (upstream's; the package's `copyright` has no `License:` line a grep could read: confirm) | 0.5 MB | the pooler |
| `gunicorn`, `python3-gunicorn` | 20.1.0-6ubuntu0.1 | MIT | 0.3 MB | the application server the scenery APIs run under |
| `python3-gevent` (with `python3-greenlet`) | 24.2.1-0.1ubuntu2 | MIT | 4.0 MB | Gunicorn's event-loop worker class, for the lesson's measurement and one wrong fix |
| `python3-psycopg2` | 2.9.9-1build1 | LGPL-3+ with exceptions (upstream's; confirm in the file) | 0.5 MB | the scenery API's database driver |
| `httperf` | 0.9.0-9build3 | GPL-2+ with an OpenSSL exception | 0.1 MB | the only load generator in the archive that sends **Poisson arrivals on a clock** (`--period eT`) |
| `hey` | 0.1.4-2ubuntu0.24.04.3 | Apache-2.0 | 6.9 MB | "one at a time" (`-c 1`) and "N at a time"; prints percentiles |
| `apache2-utils` (`ab`) | 2.4.58-1ubuntu8.21 | Apache-2.0 | 0.3 MB | optional: a second closed-loop tool; drop it if nobody else asks |

Not needed by this topic: `wrk` (0.1 MB, tried, no advantage over `hey` here), `pigz` and `stress-ng` (prototype only). `vegeta`, `oha`, `k6` and `fortio` are **not in Ubuntu 24.04's archive** (`apt-cache policy`, 2026-12-12).

**Image.** `lab-base-net` plus this `RUN` is 1.31 GB as Docker Desktop reports it, against the net base's 659 MB; about half of the 650 MB added is Docker's accounting of the layer, and LLVM is the largest real part. If another topic's PostgreSQL can live with `postgresql-16` installed `--no-install-recommends` it still brings LLVM (it is a hard dependency); nothing to gain there.

**Running.** A three-machine lab (API, pooler, database) booted to `running` in about 2 s (`systemd-analyze`: 956 ms in userspace) and its services answered 4 s later. Idle memory of the whole container: 66 to 70 MiB (PostgreSQL 45 MiB, the API 28 MiB with one worker, PgBouncer 2 MiB). Under a lunchtime load with 40 threads and 10 backends: under 180 MiB.

**Units and helpers the base should carry** (prototypes in `prototypes/debug/`):

| What | Notes |
| --- | --- |
| `postgres@M.service` | PostgreSQL in machine M through `lab-enter`, run as `postgres` with `setpriv`, with `ExecStartPre` making the machine's `/run/postgresql`. **Tried**: it started first time, listened on the machine's addresses, recovered in under a second after `docker restart`. The prototype used the lab machine's one `/etc/postgresql` and `/var/lib/postgresql`. **For more than one database machine** (replication, topic 56) each needs its own data folder and `/etc/postgresql`: `lab-enter`'s list of per-machine state folders must gain `/var/lib/postgresql`, and `netlab enable` must copy `/etc/postgresql` for a machine that runs it. Not tried; it is topic 56's need more than this one's. Carry the vault base's `recovery_init_sync_method = syncfs`. |
| `pgbouncer@M.service` | through `lab-enter`, as `postgres`; `ExecReload=/bin/kill -HUP $MAINPID` (tried: a reload re-reads the pool size); the machine's own `/etc/pgbouncer/` (so `/etc/pgbouncer` must exist on the lab machine); `unix_socket_dir =` empty and no `logfile` or `pidfile` in a lab's ini, so it logs to the journal. |
| `gunicorn-app@.service` pattern and a launcher | the scenery APIs differ by lab, so the base carries the launcher (`prototypes/base/shop-api`: reads `WORKERS`, `THREADS`, `WORKER_CLASS` from a shell-style file and starts Gunicorn with its access log on stdout) and each lab its own small WSGI file. **The config file is shell-style on purpose**: Gunicorn's own config file is Python, which this learner doesn't read. |
| `loadtest RATE SECONDS [URI]` | the wrapper round `httperf` that prints `sent N ok N failed N mean_ms X` (`prototypes/debug/loadtest`). Learners and checks use the same tool. |
| `burst N URL SECONDS` | N requests started together, how many answered in time (the prototype's `curl` loop; not written as a tool). |
| `conc-check` | the sheet checker (`prototypes/checker/conc-check`, 160 lines, standard library, Python 3.12): mode 755 is fine since it holds no answers; the truth is passed by each check. **Format it for Python 3.12** (BUILD-NOTES). |
| Check helpers | `pool_in_effect M DB` (from `show databases`), `db_connections M ROLE`, `listen_queue M PORT` (`Recv-Q`), `wait_drained M PORT`, `requests_in_journal UNIT SINCE` (counts access-log lines a second). |
| The journal on disk | already so in the net base (`/var/log/journal` exists; tried). `job-was-run`, `runs-happened` and `refunds-measured` depend on it surviving the restart trial. |

**Kernel and runner needs:** nothing new. No `tc netem`, no new module. `httperf` uses a whole CPU while it runs (it spins on `select`): with four labs at once on a four-CPU runner, load tests are the labs' main CPU cost; fact 23 is the evidence that the thresholds hold when all four CPUs are busy. **Nothing here has run on a GitHub runner.** Ask for this topic's debug lab in the module's CI spike.

### 10.2 App and validator

- **Two new figures** (`queue-curve` with `queue.ts` and tests; `where-requests-wait`), built in `web/src/figures/` before the lesson can name them.
- Nothing else. Estimates, variants, typed items and `predict_shell` exist. `predict_shell` items here use `awk` and `grep` only, on captured files.
- No ADR: a new shared base is ADR-0018's third amendment; a checker that reads a learner's sheet follows the threat-model base.

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes** (the lesson's three parts 32; 28 quick items 42; worked example 30; fill-in 20; pool write 30; curve sheet 35; build 60; debug 45; explain 20): **314**. The outline's 240 is too low; `lessonParts.content.test.tsx` will say the least the app accepts.
- **What was timed.** My own hands were not timed as a learner's would be: these are machine times, which are the floor. Worked example: 400 one-at-a-time requests 21 s; three 40 s load runs; the overload watch 27 s; the job at 1 and 4 workers 14 s: **about 3.5 minutes of waiting on tools** inside the 30. Fill-in: three job runs, 18 s. Curve sheet: 20 s and 3 × 30 to 40 s. Build: solution about 60 s of tool time. Debug: each `loadtest 120 10` is 10 s plus up to 5 s of timeouts; a learner will run it six to ten times. The learner estimates above assume a beginner reads, types and thinks for the rest; the writer times a cold run-through of each lab before fixing `estimated_minutes`.
- **Labs and CI:** seven lab folders (worked example, fill-in, two writes, build, debug, plus two review labs that reuse those images' layers). Contract minutes: worked example about 4, fill-in 3, pool write 6, curve sheet 6, build 16, debug 10 (7.5 measured with seven wrong fixes), review labs about 3 each: **about 51 minutes** of container time for the topic, the largest part of it load tests. That is two and a half times the audit topic's 20. The trims in 8.1 and shorter load runs (6 s where the gap allows) bring it to about 40.
- **Image:** 1.31 GB reported for the base as this topic needs it (section 10); each lab adds a few hundred kB.

## 12. Open questions, each with a recommendation

1. **Overlap with `csa.ds.capacity` (64): "in progress = rate × time" is Little's law.** This topic can't size a pool without it, and AWS's Lambda page teaches it as a concurrency formula with no name. **Recommendation:** this topic teaches and practises the sum for workers and pools under the plain name "in progress at once" and says topic 64 names it; topic 64 owns the name, its use on queues and whole systems (L, λ and W for anything), utilization **limits as policy** and headroom. Topic 64's brief should assume the curve is known and never re-derive it.
2. **Overlap with `csa.ds.latency` (51): mean or percentile.** M/M/1's time is exponentially distributed, so its 99th percentile is 4.6 times its mean; one sentence could give the tail a formula. **Recommendation:** leave percentiles to 51 entirely; this topic's checks and items use means. If 51 comes first, its "tail" paragraph can point forward to "why queues make tails" here.
3. **Overlap with `csa.ds.failure` (62) and `csa.ds.messaging` (61): bounded queues, load shedding, backpressure, timeouts.** This topic shows an unbounded queue and a pooler that makes clients wait up to `query_wait_timeout`. **Recommendation:** 62 owns "what to do when the queue is full" and may reuse this base's API, pooler and `loadtest` for its retry-storm lab: a retry storm is this topic's overloaded queue with the arrivals multiplied.
4. **Checkpoint 5.** For the napkin design to be fair, this topic must have taught: workers or pool size from rate, time and a utilization target (part 1's load estimate becomes "how many instances"); "70% busy" as the reason behind N+1 (part 2); and enough about queues to see that a retry storm (part 3) is arrivals rising at a queue already near 100%. Amdahl is not needed by the checkpoint.
5. **Is a scenery API under Gunicorn "real software"?** The server, the pooler, the database and the load tools are real; the 50-line WSGI file that waits or queries is ours. **Recommendation:** accept it; the alternative (nginx in front of PHP-FPM with `pm.max_children` and its status page's "listen queue") is more real and adds PHP to the base for one topic. If another topic wants PHP-FPM, revisit.
6. **Poisson arrivals come only from `httperf`,** a tool last released in 2011, single-threaded, limited to about 1,000 open connections by `select`. It did everything asked at up to 400 a second. **Recommendation:** use it, wrapped as `loadtest`, and keep `hey` for closed-loop runs; if the module's other topics settle on a generator from outside the archive (vegeta has constant-rate pacing only), this topic still needs `httperf` or a Poisson option.
7. **A sheet can be worked out without measuring** (both shortcuts passed the arithmetic checks). **Recommendation:** the journal checks (`job-was-run`, `runs-happened`, `refunds-measured`), which read the service's own access log. A learner with `sudo` could still forge journal entries; that costs more than measuring, and the lab says nothing that invites it.
8. **`amdahl` is not in the build** (8.4). **Recommendation:** leave it out and keep the review lab; the build is already 60 minutes.
9. **314 minutes** is over the 300 line. **Recommendation:** keep one topic. The alternative split is clean (part A: concurrency, Amdahl, workers and async; part B: pools and the curve) but each half would need its own build and debug, and the debug only makes sense with all three queues. Trim instead: `write-curve-sheet` can lose its third rate (5 minutes), and `mcq-cloud-poolers` and `est-two-share-a-queue` are already review-only.
10. **CI time of about 51 minutes.** **Recommendation:** the trims in section 11, and this topic alone in its shard.
11. **Idea 16 (two workers, one queue) adds a second formula.** **Recommendation:** keep the idea and the figure's second line; keep the formula to one sentence and one review-only estimate.

## Not verified

- **No lab's contract was run by `labcheck test`.** The debug lab ran under `prototypes/contract.sh`, which does what `labcheck test` does (pristine, solution, restart, each wrong fix) with one script of checks instead of a `checks.yaml`. The worked example, the fill-in, both writes, the build and both review labs were not built as labs: their mechanics were tried one by one, as each section says.
- **Nothing ran on a GitHub runner.** The four-CPU test (fact 23) is this machine with a cpuset and `stress-ng`, not a runner with four labs.
- **Not tried at all:** `burst-waits`; `limit-holds` and `refunds-limit-holds`; "never two in progress" from the journal; `handed-on` (reading the pool mode in effect); PgBouncer booting from an ini with no pool lines; a second PostgreSQL machine; the service times 35, 45 and 60 ms and the rates 6, 12, 18 and 200; the review labs' numbers; `pool-live-only.sh` as a script (its mechanism was tried by hand).
- **Session mode against a connect-per-request API** was reasoned, not run: it should pass a load test, which is why 7.7 has `handed-on`.
- **Facts not read on a page today:** the Erlang C formula (fact 7's starting point; the c = 2 result agrees with the measurement to within the measured service time's error, and the figure's test will pin it); Gustafson's law (named in idea 3 from memory: the Amdahl page lists it under "See also" and says nothing about it); `epoll` as what event loops use on Linux; that PostgreSQL "checks a password with thousands of hash rounds" (SCRAM's 4,096 iterations appeared only in AWS's RDS Proxy page); PgBouncer's and psycopg2's licences; the PostgreSQL documentation's licence; Gunicorn's sentence about sync workers (fact 11); the default stack size of a thread on Linux (no item uses one: `est-thread-stacks` gives its own number). The writer reads each before the lesson states it, or leaves it out.
- **The Kinesis summary was read through a fetch tool's summary and quotations,** not in a browser; the two sentences quoted in 4.3 are as the tool returned them. The writer opens the page before writing the story.
- **HikariCP's page and the PostgreSQL wiki were read as extracted text** (fact 27's phrases matched); the video the HikariCP page links was not watched.
- **Azure's limits page and the RDS limits page were read in full; Cloud SQL's two pages and Cloud Run's as extracted text.** Cloud Run's page showed no "last updated" date in what was fetched.
- **Multiple-choice lengths were not measured.** Every choice is an idea, not final text.
- **`xargs` and `Recv-Q` "not taught before"** rest on a search of `content/topics/csa.*` lessons and recall items for those words, not on a reading of every lesson.
- **Glossary collisions** were checked only for the words searched (process, context switch, run queue, load average, percentile, headroom, queue depth are taken; "thread", "worker" and "pool" were not found as terms on 2026-12-12).
- **The estimates' arithmetic** was worked by hand and a dozen of the answers re-run in Python; none has been through `tools/validate_content.py` or `tools/make_variant.py`.
