# Module 5's CI spike (P5): five heavy labs on GitHub's runners

Step P5 of [the module's plan](MODULE-5-BRIEF.md) (section 7), run on 2026-12-14 in draft pull request #441, which is not merged. It settles what section 4.4 left "untried" and what section 9's budget assumed: how long Module 5's heaviest contracts take on a GitHub runner with four labs at once (each three times or more), and how far each measured value sits from its threshold there.

## What ran

Five probe labs under a draft topic, `content/topics/csa.ds.base-probes/` (in no track, so CI's content check reports "isn't in any track's modules" on purpose: no topic status keeps a topic off the map while it is listed in a track, and leaving it out of every track was the only way to keep it off without changing the app). Each is a designer's prototype rebased on the merged `lab-base-ds` (#439, #440), with its topic's scenery in its own folder, every wrong fix starting `# fails: CHECK-ID` (ADR-0018, fifth amendment), and every measuring check printing the value it read:

| Probe | From | Wrong fixes kept |
| --- | --- | --- |
| `build-probe-consensus` | the base designer's rebase of consensus's build (`cnss-build`) | 8 of 9: the ready key and its wrong fix dropped (section 5); `survives-two-machines` not yet folded |
| `debug-probe-messaging` | the base designer's rebase of messaging's debug (`msg-debug`) | all 8 |
| `debug-probe-time` | the base designer's rebase of the time debug (`time-debug`) | 8 of 12 (section 5's "keeps eight") |
| `build-probe-failure` | failure's `storm/` prototype, version 2 (still the stock numbers, 100 orders a second), its `checks.sh` turned into `checks.yaml` | 6 of 8 (`more-stock-workers`, `not-reloaded` dropped as section 8.1 of its brief says); `chk-measure`'s calm wait cut from 40 to 15 s |
| `build-probe-caching` | caching's `shop/` prototype and its build story, moved from its own units to the base's `postgres@`, `valkey@` and `ds-pg` | 7 of 8 (`catalog-not-restarted` dropped: `short-ttl-instead` refuses the same check) |

**`tools/labcheck.py` was changed on this branch only,** to print what a passing check read (after the solution and the restart), what a named check printed when it refused a wrong fix, how long each container took to start and boot, a probe's memory after its checks, and the runner's disk and memory before and after the shard. Without it a CI log shows only pass or fail. It is not proposed for `main` as is; a smaller version (the named check's answer and the boot time) would help every Module 5 writer.

**How it ran.** The Labs job as it is (eight shards, `--jobs 4`). A topic's labs stay on one shard, so all five ran on shard 6 among 32 other labs, four at once. Four pushes gave four full runs (49207386630, 49210810585, 49214398135, 49217770535); the second to fourth carried more diagnosis for the time probe, and each reran every probe, so the other four have four runs each. Rerunning one job was not needed. Before CI, each contract held once alone on the owner's PC (Docker Desktop 29.10.1, 8 CPUs), and four of them held again run four at once there.

## Contract times

Seconds. "Designer" is the prototype's own contract on the owner's PC before the amendment (every check after every wrong fix); "PC" is this probe alone with the amendment; "PC x4" the same four started together on the PC; "runner" the four CI runs.

| Probe | Designer | PC | PC x4 | Runner 1 to 4 | Runner ÷ PC | Plan's cap |
| --- | --- | --- | --- | --- | --- | --- |
| consensus build | 582 | 313 | 376 | 321, 334, 311, 301 | 0.96 to 1.07 | 8 min (480) |
| messaging debug | 368 | 269 | | 204, 194, 183, 196 | 0.68 to 0.76 | 5 min (300) |
| time debug | 577 | 280 | 306 | **broken** (187, 183, 172, 180) | | 5 min (300) |
| failure build | about 450 (version 1, estimated) | 486 | 508 | 483, 482, 471, 479 (**broken**: below) | 0.97 to 0.99 | 5 min (300): **over** |
| caching build | 602 | 308 | 335 | 299, 299, 281, 295 | 0.91 to 0.97 | 5 min (300): at it |

- **A runner is as fast as the owner's PC for these labs,** four at once on its four CPUs: 0.68 to 1.07, against the plan's assumed 1.0 to 1.6. Messaging, which mostly waits on timers, was faster; the load labs the same. The run-to-run spread was under 5%.
- **The amendment roughly halved consensus, messaging and caching** (582 to 313, 368 to 269, 602 to 308), as the plan expected.
- **It made failure's build slower, not faster.** Every one of its measuring checks reads one 40-second measurement (`chk-measure`). Run in order, the measurement happens once; but the amendment runs each named check first and alone on a fresh solved lab, so each of the five named checks measures again (five extra containers of about 45 s), and each wrong fix measures once. Thirteen containers, nearly all measuring: 8 minutes. See "Per-lab caps", below.

## Boots, restarts, memory and disk

| | Owner's PC | Runner |
| --- | --- | --- |
| First boot (start to `running`), median and longest | 2.3 to 2.4 s, at most 5.0; time probe 3.7 | 1.4 to 2.3 s, at most 3.4; time probe 2.0 to 3.9, at most 4.8 |
| Restart trial (`docker restart`, then the boot) | 4.9 to 5.0 s | **10.7 to 11.5 s** |
| A probe's memory after its checks (`docker stats`) | consensus 130 MiB, caching 108, time 115, failure 87, messaging 70 | consensus 136 to 171 MiB, caching 102 to 103, time 118, failure 92 to 93, messaging 67 to 68 |
| The machine | 8 CPUs, 15.5 GiB | 4 CPUs, 15.3 to 15.6 GiB, about 14.9 to 15.2 GB available before and after the shard; kernel 7.0.0-1020-azure |
| Disk | | **82 to 85 GB free of 144 GB** before the shard, 0.7 GB less after it |

- **Boots are not a cost.** Every probe booted in under 5 s, four at once.
- **The restart trial costs about 6 s more on a runner** (systemd ignores `docker restart`'s SIGTERM, so Docker waits its 10 s before the kill; on Docker Desktop it came back in 5 s). One restart a lab: about 15 labs, 1.5 minutes in all.
- **Memory is not a constraint:** the largest probe held 171 MiB, four at once well under 1 GB. Memory was read only at the start and end of the shard and after each probe's checks, not at its peak during a load run.
- **Disk is not a constraint either.** Section 4.4 assumed 14 GB a runner; today's `ubuntu-latest` has about 82 GB free. `lab-base-ds` and `lab-base-id` together (about 2.8 GB) are 3% of it.

## The time probe fails on a runner

Its solution fails `clocks-right`, `later-change-wins` and `replication-kept` on all four runs (and `bad-server-outvoted` once, run 3), while it held on the owner's PC alone, with three other labs at once, and in the twenty boots of PR N2. Its wrong fixes are all refused by their named checks, but for nothing: the solution must pass first.

**What the logs show** (the probe's checks say why, after two rounds of added diagnosis):

- On every command run on a machine with a clock of its own, the loader refuses the first preload: `ERROR: ld.so: object '/usr/local/lib/netlab/faketime-noshm.so' from LD_PRELOAD cannot be preloaded (cannot open shared object file): ignored.`
- The file is there and readable, inside the machine as outside (`-rw-r--r-- root root 15760`, the same size as the PC's), the container is not confined by AppArmor (`unconfined` inside and out), and libfaketime itself loads: `on ams date` is 5 s behind, as its hardware clock says.
- So the machines' clocks start wrong (ams -5 s, nyc -2 s, from their `clock/hwclock`), chronyd reports itself synchronised within 2 s with a correction of microseconds, and `clock-follow@ams` (active) never moves the clock: the offsets stay at -5 and -2 against a 50 ms limit. chronyd without `daemon-timestamps.so` measures the kernel's real clock, which is right, so it sees nothing to correct.
- The same loader error is printed into every `psql` answer read on ams and nyc (the checks run `psql … 2>&1`), so `replication-kept` reads `ERROR: ld.so…` instead of `last_update_wins`, and `later-change-wins` reads the error instead of a price. The database and the replication themselves were up (`shop-db-wire` and `postgres@ams` active).

- The fourth run narrowed it to the machine. In the container's own namespace, `LD_PRELOAD=/usr/local/lib/netlab/faketime-noshm.so /bin/true` loads it without a word, and so does libfaketime alone; inside ams (through `on`, so `ip netns exec` and `lab-enter`) the same file is visible but refused. It is not the loader's secure mode (`AT_SECURE` 0 inside and out), not missing capabilities (`CapEff 000001ffffffffff`, no `NoNewPrivs`, no seccomp), not AppArmor, and no mount covers `/usr` inside the machine. `LD_PRELOAD` there holds both paths as `lab-enter` sets them. The runner's kernel is 7.0.0-1020-azure. The `.so` built on the runner differs byte for byte from the PC's (SHA-256 `2c82a7dc…` against `5b4e6499…`), though both are 15,760 bytes from the same source.

**What this means.** The clock kit moved into the network base in PR N2 (#440) was proven on CI only by the identity labs, whose checks may not read anything libfaketime changes on a machine that runs `chrony@` with a hardware clock offset; the time debug's twenty boots were on the owner's PC. **The time topic's labs cannot be written for CI until the preload loads on a runner.** This is a network-base problem, not the probe's, and it is not fixed here. Next steps for whoever takes it: inside a machine on a runner, read the file's bytes (`on ams sha256sum …`) and trace the loader's `openat` (`strace` is not in the base; `LD_DEBUG=files` printed nothing through `on`); try the preload through `ip netns exec` alone and through `lab-enter` alone, to find which step loses it; and check whether the identity labs' commands print the same error, since they are the network base's other users of the kit. A check that reads command output on such a machine should read stdout only (`2>/dev/null`), so a loader warning can never be its answer.

## Thresholds: the gap on a runner

Every value below is from the four runner runs: "passing" is what the solution read (after it, after the restart, and alone), "failing" what the named check read from its wrong fix. The PC's values were the same within the spread shown unless a line says so.

| Lab, check | Threshold | Passing | Failing | Recommendation |
| --- | --- | --- | --- | --- |
| failure, `survives-blips` | ≥ 98.5% worked | 100.0% every time | `no-retries-anywhere` 96.1, 95.5, 94.8, 94.8% (PC 94.6) | **Change.** The failing value is set by the blip rate: 5% of lookups fail, so no retries means about 95% worked, and once it came within 2.4 points. Either lower the threshold to the gap's middle, **97.5%**, or make the blip 10% (failing near 90%) and keep 98.5. |
| failure, `apps-retry-share` | ≤ 0.5 retries an order | 0.16 every time | `shed-only` 1.23, 1.23, 1.16, 1.17 | Keep. |
| failure, `not-flooded` | ≤ 1.6 tries an order, at the API and at stock | API 1.17 to 1.26, stock 0.48 to 0.56 | `backoff-without-budget` 2.69 to 2.87 (both); `budget-but-proxies-retry` API 4.03 to 4.32, stock 7.77 to 8.43 | **Widen to 2.0.** The passing API value is 0.34 under the line and the nearest failing one 1.1 over: 2.0 is the middle. |
| failure, `front-page-stays` | every probe 200 | 21 or 22 of 21 or 22 | `deep-readiness`: 4 failed of 21 or 22 on runs 1 to 3 and on the PC; **0 of 21 on run 4**, so the wrong fix passed its named check and the contract broke | **Change the measurement.** The refusal rests on chance: at a stutter of +300 ms, stock's `/health` sometimes answers inside the deep check's 1 s (the debug's brief, 8.2, saw the same and moved its stutter to +2,000 ms). Stutter by +2,000 ms in `chk-measure` (re-measure the other gaps after), or make the probe window longer than one check interval. |
| failure, `comes-back` | ≥ 95% worked 6 to 11 s after | 100% | (no wrong fix names it here; the pristine lab is 0%) | Keep. |
| caching, `one-fetch-when-a-copy-runs-out` | ≤ 2 requests reach the API | 1 | `lock-only` 60, 60, 59, 60 | Keep. |
| caching, `one-fetch-when-cold` | ≤ 2 | 1 | `stale-only` 69 or 70 | Keep. |
| caching, `app-traffic-within-budget` | < 15 queries a second | 0 | `short-ttl-instead` 89, 88, 87, 87 | Keep (the gap is wide; the plan's `app-load 400 5` can shorten it). |
| caching, `price-change-shows` | API within 2 s, edge within 8 s | API 0.3 to 0.4 s; edge 5.6 to 6.8 s | `no-invalidation`: the API still old at 2 s | Keep 8 s while the edge keeps a copy 5 s. With the plan's 3 s copy (section 5) the edge should show by about 4.5 s: set **6 s** then, and measure again. |
| caching, `expiries-spread` | no second holds over a tenth of the products | at most 347 to 388 of 10,000 in a second (under 4%) | `no-jitter` 10,000 of 10,000 | Keep. |
| caching, `edge-keeps-copies` | one fetch by 3 s, two by 7.5 s | 1 and 2 | `edge-for-an-hour`: 1 by 7.5 s | Keep (timers, not load). |
| consensus, `survives-a-site` | a write within 15 s of each cut; whole again within 40 s | writes 0.2 to 2.4 s; whole again 1.2 to 12.3 s | `slow-election`, `three-two`: no write; the check gave up after 17.5 to 19.5 s | Keep. Its 15 s is measured by the clock between tries of 2 s each, so a refusal takes up to 19.5 s: inside the plan's 20 s, only just. Cut `--command-timeout` to 1 s if the check gains any work. |
| consensus, `survives-two-machines` | a write within 15 s | 2.3 to 5.0 s | (no wrong fix names it here) | Keep. |
| messaging, `crash-picked-up` | taken up again within 13 s | 6 to 7 s | `ack-wait-hour`, `deliver-once`: not taken up | Keep. |
| messaging, `one-charge-one-receipt` | six orders done within 30 s | 4 to 5 s | (refusals are by count) | Keep; 30 s could be 15. |
| messaging, `backlog-bounded-not-lost` | ≤ 100 waiting, at least one refused | 100 waiting, 11 of 110 refused, every time | `unbounded` 111 waiting; `old-left` none refused | Keep (exact). |
| time, `time-sync-running` | synchronised within 20 s | 5 to 6 s on the PC; 2 s on the runner, but see above | `clock-by-hand`, `firewall-left`: 20 to 21 s, not synchronised | Not settled on a runner. |
| time, `clocks-right` | within 50 ms | 0.07 to 0.12 ms on the PC | | **Not measurable on a runner** until the preload loads. |

No count-based check (caching's, messaging's) moved between the PC and the runner, and no load-measuring check came near its line on a passing run. The three that need changing are all failure's: two because a wrong fix's value sits closer to the line than the gap's middle, and one (`front-page-stays`) because its refusal of `deep-readiness` is chance, which the fourth run caught. Section 3.3's rule ("by its answer, every time") is the right one: three runs would have missed it.

What was **not** measured ten times, as section 3.3 asks before a lab is `ready`: each gap here is four runner runs (plus the PC's one or two). The section's ten runs stay the writer's.

## What it means for section 9

**The budget holds, at its low end.** The plan converted 180 minutes measured on the owner's PC into 3 to 4.8 hours of CI at a ratio of 1.0 to 1.6; the runner's ratio is 0.7 to 1.07, so 180 PC-minutes are about 3 CI-hours. Spread over eight shards at four at once that is about 5.6 minutes a shard on top of today's 22: about 28 minutes, as the shard that carried these five probes (about 24 minutes of contracts) showed: 27.4 to 29.4 minutes, against 22 to 28.5 for the other seven (shard 4 is that long without them). P9 (ten shards) is not needed for Module 5 on these numbers.

**Per-lab caps.** The rule (one cap a lab, measured on the PC) works, since a runner is no slower. Two probes are at or over theirs:

- **Failure's build, 8 minutes against a cap of 5.** Under the amendment a lab whose checks all read one shared measurement pays for that measurement once per named check, alone. Ways down, in the order I'd try them: name fewer distinct measuring checks (each wrong fix names the one check that refuses it, but `survives-blips`, `apps-retry-share`, `not-flooded` and `comes-back` could become two checks: one for the blips, one for the stutter), which removes two or three 45 s stand-alone runs; drop `fewer-orders` (its check reads a file, so it is cheap, but its container is a boot); and cut `chk-measure`'s calm wait and window where the gap allows. About 5.5 minutes is reachable without losing a refusal; under 5 needs the fold. A labcheck change that runs the named checks' stand-alone pass in one solved container (each first in turn, a fresh container only when a check changes something) would also do it, but it is an amendment matter.
- **Caching's build, 4.7 to 5.0 minutes against 5.** Section 5's trims (`app-load 400 5`, the edge's copy 3 s) take about 30 s off each of its 16 containers' slower checks; do them.
- Consensus's build (5.2 to 5.6 minutes) is well inside its 8; messaging's debug (3.1 to 3.4) inside its 5.

**Section 4.4's rows, settled:**

| Need | Runner |
| --- | --- |
| Load tests four at once (`httperf --hog`, `hey`) | works; no threshold moved (caching, failure) |
| `sch_netem` delays (consensus's 60 ms legs) | works; elections and writes as on the PC |
| libfaketime with `daemon-timestamps.so` and `clock-follow` | **fails**: the `faketime-noshm.so` preload is refused (above) |
| `eatmydata` under `lab-enter` (caching's Valkey) | works |
| `@ih` matching in nftables (failure's request counter) | works: 1.2 requests an order counted at the API, as on the PC |
| Elections timed against a round trip | works (consensus) |
| Disk | 82 GB free, not 14: no constraint |

**`tools/lab-seconds.json`** was not refreshed: the probes are not on `main`, and their times would mislead the shard balancer once the real labs replace them. The plan's refresh after wave 1 stands.

## Not verified

- The time debug on a runner: neither its times nor its thresholds, since its solution never passed there; and the cause of the refused preload, beyond what the logs above show.
- Ten runs of any gap (four here).
- Memory at its peak during a load run (only after each probe's checks).
- Failure's build with the search numbers (80 a second at 120): the probe ran the prototype's stock numbers, as did its brief's measurements.
- Whether the identity labs' commands also print the loader error on a runner.
