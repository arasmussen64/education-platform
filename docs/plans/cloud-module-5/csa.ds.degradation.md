# Writing brief: `csa.ds.degradation` (topic 63), Graceful degradation and feature flags

Design only; nothing here is in the repository. Sources were read on 2026-12-13, as their own text (fetched with `curl`, stripped of markup by `totext.py`, then searched; copies in `sources/`) unless a row says otherwise. Lab mechanics marked **tried** ran on 2026-12-13 in Docker Desktop 29.10.1 on the owner's PC, in privileged systemd containers built `FROM lab-base-net` and started with the arguments `tools/labcheck.py` uses (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`). Every container and image made (`m5proto-degr-*`) was removed afterwards. Prototype files, beside this brief, under `prototypes/`:

- `shop/`: the scenery image (`Dockerfile`, `topology`, `machines/`, `units/`, `dep-svc`, `shop-web`, `degr-lib.sh`, `www/fallback/`). flagd's 121 MB binary was deleted after the run; the `Dockerfile` names where it came from.
- `build/`, `debug/` and `debug-alt/` (the debug with its other correct fix): each lab's `Dockerfile`, `checks.yaml`, `solution.sh`, `wrong/*.sh` and the `make_wrong.py` that wrote the wrong fixes from the solution.
- `review/`: the paper lab: `design.md`, `words`, `ref.json`, a copy of the fallacies brief's `fal-check` (as the consistency brief left it), 15 cases, `run-tests.sh` and `captured-tests.txt`.
- `contract.py` (the estimation brief's runner, adapted for systemd labs), `start.sh`, and `captured-*.txt`.

## 1. What the learner will be able to do

1. **Sort a page's parts** into those its job can't do without (essential: a hard dependency) and those it can (optional: soft), and put a number on the choice: the page's availability and minutes a year.
2. **Choose what each part does when it is gone** (leave it out, a fixed default, a dated copy, read-only, queue it, refuse at once) and whether it **fails open or closed**: authorization, payment and anything guarding money or data fail closed; a recommendations box fails open.
3. **Build degraded modes with real tools**: nginx serving a stored copy (`proxy_cache_use_stale`) and a static fallback (`error_page`) within a short time limit, with `auth_request` left failing closed; HAProxy's `backup` named as the same idea for a whole server.
4. **Use a feature flag as a resilience tool**: a kill switch in a real flag service (flagd) that pauses a feature or sheds a part's load; say what happens when the flag service itself is gone (the code's default); name each cloud's flag service.
5. **Distrust a fallback nobody has used**: find one that breaks when needed, say why fallbacks rot, spot one that shares the failure or loads something weaker, and say how a fallback is kept honest: exercised in production, on purpose, often.

**The six-month core:**

- A page is as available as all its hard parts multiplied. Four parts at 99.95, 99.5, 99.7 and 99.99% give 99.14%; the two essential ones alone 99.94%, about 70 hours a year back.
- Refuse rather than invent a price, a seat or a permission. Security and money fail closed; decorations fail open, quickly: a fallback that waits 60 seconds is not one.
- When the flag service is gone, the code's default wins; in flagd, DISABLED means "the code's default", not "off".
- A fallback that has never run probably doesn't work. Run it on purpose, in production, often, or don't rely on it.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.availability, csa.ds.failure]` (topics 53 and 62). 53 gives hard and soft dependency and the series sum; 62 gives timeouts, retries and load shedding, which this topic uses as given settings. If the module is walked strictly in order, `[csa.ds.failure]` alone reaches 53 through its chain; the generated outline's `[csa.m3.checkpoint]` is too thin (the sums need 53).

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.ds.availability` (53) | hard and soft dependency, in series, minutes in a year (525,600); its question 6 hands soft dependencies "as a design tool" here |
| `csa.ds.failure` (62), `csa.ds.caching` (60) | timeouts, load shedding, the circuit breaker (the kill switch's automatic cousin); cache and TTL. This topic owns only "serve a stored copy when the source fails" |
| `csa.net.http-semantics`, `csa.sec.zero-trust` | proxy, 502 and 504, `proxy_read_timeout` (60 s by default), `Cache-Control: max-age`; nginx `auth_request` and `error_page` (retrieval; new here: an unanswered check is a 500, so it fails closed) |
| `csa.net.load-balancing`, `csa.sec.pki` | HAProxy; **fail open** (AWS's load balancers); **hard fail** and **soft fail** for revocation |
| `csa.linux.services`, `csa.linux.processes` | `systemctl stop`, `systemctl kill -s SIGSTOP` (a hung process), `journalctl -u` |

**Terms this topic defines** (glossary candidates in bold; searched `content/topics/*/glossary.yaml` on 2026-12-13: none is defined): **graceful degradation**; **degraded mode**; **essential part** (one sentence pointing at hard dependency, no alias, since 53 owns the dependency words); **fallback**; **static fallback**; **stale copy** (served when the source can't answer; 60 owns "stale" for caches in general, so the term is the phrase); **read-only mode**; **fail closed**; **fail-safe** (falls into the state that does least harm, which may be open or closed); **fail fast**; **feature flag** (alias **feature toggle**); **kill switch**; **ops flag** (alias operational toggle); **flag service**; **code default** (the value the program uses when the flag service can't answer); **game day** is in the track spec's "Words used here" but in no glossary: this topic defines it in one line, and Module 22 (`csa.rel.*`) builds on it; **latent bug** (one sentence); **same fate** (a fallback that fails with the thing it stands in for).

**Terms others own, used here:** hard and soft dependency, in series (53); timeout, retry, circuit breaker, load shedding, health check (62, one sentence each; the lab gives time limits as numbers); cache, TTL (60; "stale copy" is this topic's phrase); hard fail and soft fail (`csa.sec.pki`, the first example); canary, staged rollout and release-flag tooling (`csa.rel.safe-change`, `csa.k8s.gitops`; one sentence). **fail open** is `csa.net.load-balancing`'s, defined narrowly ("what AWS's load balancers do when every server fails its health checks"): this topic needs the general meaning, the one disagreement with the first cut (section 12, question 1).

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `essential-or-not` | A page's job and the parts it can't do without; hard against soft as a design choice; the page's availability with every part hard and with only the essential ones, and minutes a year; degraded modes by name; read-only mode; HAProxy `backup`. **Calculation: three estimates.** |
| `open-or-closed` | Fail open and fail closed per part; fail-safe as least harm; fail fast; access, money and data fail closed; the examples met before (AWS's load balancer, OCSP soft fail) and Google's quota check; `auth_request`'s 500. **Doing:** the build's and the debug's sign-in checks. |
| `fallbacks` | Leave out, static default, stale copy, read-only, queue, refuse; never invent what must be true; how old a copy can be; `proxy_cache`, `proxy_cache_use_stale error timeout`, `inactive`, `error_page … =200`, a short `proxy_read_timeout`. **Calculation (three estimates) and doing** (example, fill-in, build, debug). |
| `flags-and-switches` | Flag kinds; a kill switch to pause a feature or shed load; the flag service as a dependency and the code default; flagd's `state`, `variants`, `defaultVariant`; DISABLED and a broken file; how fast a switch arrives; AppConfig, App Configuration, Remote Config. **Calculation (two estimates) and doing.** |
| `exercise-the-fallback` | Why fallbacks rot; same fate; heavier than the primary (Amazon, about 2001); fallback into failover; game days and exercising in production; reading a plan for these flaws. **Calculation (two estimates) and the paper proof** (`fal-check`). |

Five skills, each taught (section 4), practised (7.5), proven (8) and with two or more come-back questions (9).

## 4. Lesson plan

About 4,000 words in three parts of about ten minutes' reading each, cut at their questions. **The lesson stands on its own text**: no reading on the list may be copied (section 6). Its running example is the lab's shop, with the prototype's numbers: the product page at `shop.internal/product/42` is built by `shop-web` from three parts (catalog, recommendations, reviews), asks the flag service two flags, and sits behind nginx, whose **gateway** (127.0.0.1:8080 on `edge`) is where each part's fallback lives. Account pages are behind a sign-in check.

### Puzzle (draft, 38 words; answer 94 words)

```mdx
<Puzzle question="A shop's product page needs four services, and each is up 99.9% of the time. The recommendations service gets worse: now it is up 99%. Must the product page get worse too? By how much, or why not?">

Only if the page fails whenever recommendations fail. As built, every part is needed, so the page is up only while all four are: 99.9% × 99.9% × 99.9% × 99% is about 98.7%, more than four and a half days down a year. If the page shows the product without recommendations when they can't be had, recommendations leave that sum: the other three give 99.7%, whatever recommendations do. A page's availability is set by the parts it can't do without, and which parts those are is a choice you make in the design.

</Puzzle>
```

Arithmetic (exact): 0.999³ × 0.99 = 0.987030… (98.70%; 1.297% of 365 days = 4.73 days); 0.999³ = 0.997003 (99.70%).

### Part 1: what the page needs (about 1,350 words; ideas 1 to 4)

1. **A page has a job.** The product page shows a product and its price and takes an order; the account page shows *this* customer's orders and nobody else's. Each part either serves the job or decorates it. A restaurant whose card machine fails still serves food and takes cash: graceful degradation is a system doing that on purpose.
2. **Hard and soft, as a choice** (53's words, then new). The shop as built treats every part as hard: its page went 502 within 9 ms of recommendations stopping (L1). Catalog 99.95%, recommendations 99.5%, reviews 99.7% and web 99.99% multiply to 99.14%; catalog and web alone give 99.94%, 4,194 minutes (about 70 hours) a year back. More parts with fallbacks can beat fewer parts without. `<Check item="est-only-essential" />`
3. **Degraded modes, by name.** *Leave it out* (no reviews); *a static fallback* ("Popular this week"); *a stale copy* (a price from minutes ago, labelled with its time); *read-only* (browse, no changes, while the database's writer is gone and its copies answer); *queue it* (the email goes later); *refuse at once, clearly* ("ordering is paused; your basket is saved"). The last is **fail fast**: a quick honest refusal beats a 30-second spinner and frees the server for requests that can succeed. HAProxy's `backup` is the idea for a whole server: it gets traffic only when every other server is out (N6), so a small "read-only for now" server can stand behind the real ones. `<Check item="mcq-database-writer-gone" />`
4. **Time is part of the fallback.** nginx waits `proxy_read_timeout`, 60 s by default (N3), for a hung part, while `shop-web` gives up after 5: with a fallback configured, a hung recommendations service still took the page down after 5.02 s, and with a 1 s limit the page came back in 1.02 s (L1, L2). How to choose the number is 62's; that a fallback needs one is this topic's.

`<Figure name="page-parts" …/>` after idea 3.

### Part 2: open or closed, and fallbacks that tell the truth (about 1,350 words; ideas 5 to 8)

5. **Open or closed.** When a check can't answer, a part that **fails open** lets the request through as if it had said yes; one that **fails closed** refuses. A fire door fails open, a vault door fails closed: **fail-safe** means failing into whichever state does least harm. Three met before: AWS's load balancers fail open when every target is unhealthy (Module 3); a soft-fail revocation check fails open and lets through anyone who can block it (Module 4); nginx's `auth_request` answers 500 when sign-in can't answer, so account pages fail closed (N4, L3). Rule of thumb: what guards access, money or data fails closed; what decorates fails open. `<Check item="mcq-permission-service-down" />`
6. **The accidental fail-open.** The dangerous one is added to "keep the page up": an `error_page` on the account location that passes the request on when sign-in fails. In the prototype it opened `/account/` to a request with no cookie at all while sign-in was stopped (L3). Read every fallback on a security check as a hole until proved otherwise.
7. **A fallback must not lie.** Last week's recommendations are harmless; last week's price, a seat that may be gone or yesterday's permission are not. A stale copy is right where an old answer is still true, labelled with its time, and wrong where it isn't. Its oldest is its fresh life plus its stale window: refreshed every 5 minutes, served up to 60 more, a price can be 65 minutes old. In nginx, `proxy_cache` keeps copies; the part's own `Cache-Control: max-age` says how long one is fresh (it outranks `proxy_cache_valid`, N2); `proxy_cache_use_stale error timeout http_500 …` serves an old copy when the part is stopped (`error`) or hung (`timeout`); and `inactive=` (10 minutes by default, N1) is how long an unused copy is kept at all. A product nobody looked at has no copy, and its page should fail: never invent a product. `<Check item="est-stale-age" />`
8. **Where the clouds put it.** CDNs and API gateways do the same (`stale-if-error`, Module 3's word). The architect's question of any managed cache or gateway: does it serve a stale copy on error, for how long, and is that switched on?

**Story** (the lesson's one `<Story>`; source read as text, G1 to G4):

```mdx
<Story title="Google Cloud's global API outage, June 2025" source="https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW" sourceTitle="Multiple GCP products are experiencing Service issues" license="linked, not copied">
```

In our own words, at most 200: every Google Cloud API request passes Service Control, which checks it is authorised and within quota. On May 29, 2025 a new quota check shipped region by region, but its code ran only when a certain policy existed, so the rollout never exercised it; it had no error handling and no feature flag. On June 12 a policy with blank fields was copied to every region within seconds, and Service Control crashed in a loop everywhere. The cause was found in 10 minutes and the "red button" that switched the path off was out by 40, but the largest region took about two hours forty more, because restarting tasks all hit their database at once. Google's promises: changes to critical binaries behind a flag, off by default, and checks that fail open where they can. Keep: a kill switch saved the day, a flag would have prevented it, and a quota check, unlike a permission check, may fail open. (`sourceTitle`: see "Not verified".)

`<Check item="mcq-google-fail-open" />` after the story.

### Part 3: flags, and the fallback nobody ran (about 1,300 words; ideas 9 to 13)

9. **A feature flag** is a setting the running program reads to decide whether a feature is on, changed without a deploy. Hodgson's four kinds (R3): release (Module 22's), experiment, permission and **ops**. The long-lived ops flag is a **kill switch**, used to *pause a feature* whose essential part is gone ("ordering is paused") or to *shed load* from a struggling part by not calling it (L5: the recommendations service's count stops rising when the flag flips). A circuit breaker (62) is the automatic cousin.
10. **The flag service is a dependency too.** When flagd can't answer, `shop-web` uses its **code default**, as OpenFeature requires: evaluation "must always return the default value in the event of abnormal execution" (F3). So the default is a design decision: the state you want when you can't ask. Two flagd facts the labs turn on (L6): `"state": "DISABLED"` is answered with no value, so the code's default wins (if that is "on", DISABLED switches nothing off); and a file with a typo is refused, flagd keeps the last good flags and logs the error. A switch that didn't flip shows in `journalctl`, not on the page. `<Check item="mcq-disabled-flag" />`
11. **How fast a switch arrives.** Clients that poll every 30 s at 600 views a second can serve 18,000 more views on the old value; flagd saw an in-place write in 0.45 s (L6). **AWS AppConfig**: feature flags, validators, deployment strategies that roll a change out over time, automatic rollback on a CloudWatch alarm (C1). **Azure App Configuration** feature management: its "Switch" scenario is an "Instant kill switch" and an "Operational toggle" such as maintenance mode (C2). **Firebase Remote Config**: the app ships "in-app default values", and the client library fetches and caches overrides (C3). Each is a dependency whose loss leaves the program on its defaults or cached values.
12. **The fallback nobody ran.** AWS says Amazon "almost never" uses fallback in distributed systems (A1): it runs only in the worst moments, so it is rarely tested; it can fail itself; it often makes the outage bigger; its bugs wait months. Around 2001, product pages got shipping speeds from a cache on each web server, falling back to the supply-chain database. Months later the caches failed together, every server went to the database, it locked up, and the whole site and the fulfilment centres went down: a missing line of text became a global outage. Two flaw shapes: **heavier** (2,000 views a second × 25 products is 50,000 queries a second at the database the cache protected) and **same fate** (a status page on the servers and region of the site it reports on). `<Check item="est-fallback-load" />`
13. **Keeping a fallback honest.** AWS: improve the primary, let the caller handle the error, push data ahead of need, or **convert the fallback into failover**, running both paths all the time (A2). Google's SRE book: "the code path you never use is the code path that (often) doesn't work"; run a few servers near overload on purpose (S1). In practice: a **game day** (take the part away in production, on a schedule, and watch), a small share of requests served by the fallback every day, a kill switch flipped in a drill. Cloudflare, November 2023: its cluster was tested with each other data centre offline, never with the main one gone whole, and services there depended on it (CF1). `<Check item="mcq-convert-to-failover" />`

### `<Check>` questions (eight)

`est-only-essential` (idea 2), `mcq-database-writer-gone` (3), `mcq-permission-service-down` (5), `est-stale-age` (7), `mcq-google-fail-open` (the story), `mcq-disabled-flag` (10), `est-fallback-load` (12), `mcq-convert-to-failover` (13). Ideas 4, 6, 9 and 11 have ladder items instead (`mcq-hung-not-stopped`, `typed-fails-closed`, `est-shed-by-flag`, `est-switch-delay`).

### Figures

- **`page-parts`** (new drawing): the product page as four stacked blocks (catalog, recommendations, reviews, buy button) and the account page, each with its part's name, a tag (essential or optional) and what happens when it is gone (stale copy, "Popular this week", left out, "ordering is paused", refused). The lesson's own example, so picture and words say one thing. None of the 33 in `web/src/figures/` fits.
- **`soft-parts`** (new, to try): four parts with sliders for availability and a switch each for hard or soft; shows the page's availability and minutes down a year. Sums in `degrade.ts` with tests. The lesson stands without it; build the drawing first.

## 5. Verified facts

Read on 2026-12-13 as the page's own text unless marked. "Tried" rows were measured in the prototype.

| # | Claim | Source |
| --- | --- | --- |
| A1 | "why we almost never use them at Amazon"; distributed fallback is "harder to test", can itself fail, "often make[s] the outage worse" and has "latent bugs". The outage "occurred around 2001": a cache per web server for shipping speeds, falling back to the supply-chain database; "eventually the caches all failed around the same time", "the entire website went down" and "all fulfillment centers worldwide ground to a halt"; pages showed "25 or more products". Jacob Gabrielson; "All rights reserved". The old address redirects (301) to builder.aws.com. | https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/ → https://builder.aws.com/content/3EuS9Sakq7L3VLQIF3qzfMfke1Y/avoiding-fallback-in-distributed-systems |
| A2 | Alternatives: improve the non-fallback case, let the caller handle errors, push data proactively, convert fallback into failover ("A service must run both the fallback and the non-fallback logic continuously"); "If fallback is essential … we exercise it as often as possible in production". | as A1 |
| G1 | Google's incident report: incident "began at 2025-06-12 10:51 and ended at 2025-06-12 18:18 (all times are US/Pacific)"; Service Control does the policy checks "(like quota)" on every API request; the new feature of May 29, 2025 "did not have appropriate error handling nor was it feature flag protected"; "the code path that failed was never exercised during this rollout". | https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW |
| G2 | "Within 10 minutes, the root cause was identified and the red-button (to disable the serving path) was being put in place … Within 40 minutes of the incident, the red-button rollout was completed"; us-central-1 took "up to ~2h 40 mins" because restarting tasks "created a herd effect" with no "randomized exponential backoff". | as G1 |
| G3 | Promises: "We will modularize Service Control's architecture, so the functionality is isolated and fails open"; "We will enforce all changes to critical binaries to be feature flag protected and disabled by default"; "if need be fail open". | as G1 |
| G4 | The status page itself was down: "We posted our first incident report to Cloud Service Health about ~1h after the start of the crashes, due to the Cloud Service Health infrastructure being down due to this outage." (same fate, in passing) | as G1 |
| N1 | nginx `proxy_cache_path … [inactive=time]`: "Cached data that are not accessed during the time specified by the inactive parameter get removed from the cache regardless of their freshness. By default, inactive is set to 10 minutes." | https://nginx.org/en/docs/http/ngx_http_proxy_module.html |
| N2 | `proxy_cache_use_stale` takes `error`, `timeout`, `http_500` … `http_504` and others, default `off`; `stale-if-error` in `Cache-Control` also permits a stale answer. Caching times set "in the response header … [have] higher priority than setting of caching time using the directive." | as N1 |
| N3 | `proxy_read_timeout` default `60s`; `proxy_connect_timeout` default `60s` (the page says it "usually cannot exceed 75 seconds"). | as N1 |
| N4 | `auth_request`: "If the subrequest returns a 2xx response code, the access is allowed. If it returns 401 or 403, the access is denied … Any other response code returned by the subrequest is considered an error." Not built by default; Ubuntu 24.04's nginx 1.24.0-2ubuntu7.19 has `--with-http_auth_request_module` (tried, `nginx -V`). | https://nginx.org/en/docs/http/ngx_http_auth_request_module.html |
| N5 | `error_page code ... [=[response]] uri`; `error_page 404 =200 /empty.gif;` changes the code; "If uri processing leads to an error, the status code of the last occurred error is returned to the client." | https://nginx.org/en/docs/http/ngx_http_core_module.html |
| N6 | HAProxy 2.8: a `backup` server "is only used in load balancing when all other non-backup servers are unavailable"; only the first one unless `allbackups`. | https://www.haproxy.org/download/2.8/doc/configuration.txt |
| F1 | flagd flag definitions: `state` is required, "ENABLED" or "DISABLED"; "When the state is set to "DISABLED", flagd returns a successful evaluation with reason=DISABLED and no value or variant; the SDK surfaces the caller-provided default." If `defaultVariant` is omitted or null, "flagd will gracefully fall back to the code-defined default value." | https://flagd.dev/reference/flag-definitions/ |
| F2 | flagd 0.19.0, released 2026-11-17: Linux x86_64 tarball 49,000,149 bytes, sha256 `63a8a6c7adcb026b76e11f76fdd5c2b9bae74a4df30cbee81c82dac02061df8c` (computed on the download), binary 120,837,658 bytes; repository licence Apache-2.0 (GitHub API). Not in Ubuntu's archive. | https://github.com/open-feature/flagd/releases/tag/flagd%2Fv0.19.0 ; https://api.github.com/repos/open-feature/flagd |
| F3 | OpenFeature specification, Requirement 1.4.10: client methods "MUST NOT throw exceptions, or otherwise abnormally terminate. Flag evaluation calls must always return the default value in the event of abnormal execution." Documentation CC BY 4.0. | https://openfeature.dev/specification/sections/flag-evaluation |
| C1 | AWS AppConfig: feature flags; "Validators"; "Deployment strategies: Gradually roll out changes over a defined period of time"; "If a configuration change triggers an alarm, AWS AppConfig automatically rolls back the change". Agents poll "independently". | https://docs.aws.amazon.com/appconfig/latest/userguide/what-is-appconfig.html ; https://docs.aws.amazon.com/appconfig/latest/userguide/appconfig-agent-how-to-use.html |
| C2 | Azure App Configuration feature management: three scenarios, Switch, Rollout and Experiment; Switch: "Instant kill switch – disable a misbehaving feature or dependency in seconds, without redeploying code" and "Operational toggle – turn a short-lived state, such as maintenance mode, on or off on demand" (ms.date 2026-08-12). | https://learn.microsoft.com/en-us/azure/azure-app-configuration/concept-feature-management |
| C3 | Firebase Remote Config: "you create in-app default values", overridden from the console or APIs; "a client library that handles … fetching parameter values and caching them" (updated 2026-12-09; CC BY 4.0). | https://firebase.google.com/docs/remote-config |
| R3 | Pete Hodgson, "Feature Toggles (aka Feature Flags)", 09 October 2017, on martinfowler.com: Release, Experiment, Ops and Permissioning toggles; "a small number of long-lived "Kill Switches""; long-lived Ops Toggles "could be seen as a manually-managed Circuit Breaker". © Martin Fowler. | https://martinfowler.com/articles/feature-toggles.html |
| S1 | Google SRE book, "Addressing Cascading Failures": "the code path you never use is the code path that (often) doesn't work"; "regularly running a small subset of servers near overload in order to exercise this code path". "Licensed under CC BY-NC-ND 4.0". | https://sre.google/sre-book/addressing-cascading-failures/ |
| CF1 | Cloudflare, "Post mortem on the Cloudflare Control Plane and Analytics Outage" (November 2023): "we had never tested fully taking the entire PDX-04 facility offline"; Kafka and ClickHouse "were only available in PDX-04" with dependants in the high-availability cluster: "Those dependencies shouldn't have been so tight, should have failed more gracefully". | https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/ |
| L1 | **Tried** (pristine shop): all parts up, 200 in 0.030 s; recommendations stopped, 502 in 0.009 s; hung (SIGSTOP), 502 in 5.02 s; catalog stopped, 502; flagd stopped, 200 on the code defaults. | `prototypes/shop/` |
| L2 | **Tried** (build's solution): recommendations stopped, 200 in 0.021 s with the fallback; hung, 200 in 1.017 s; catalog stopped, a product seen before 200 with its old `data-made` stamp, an unseen one 502; catalog up, the stamp renewed after its `max-age`. | `prototypes/build/` |
| L3 | **Tried:** sign-in stopped, `/account/` with a good cookie **500**; with `error_page 500 502 503 504 = @account-anyway`, served with **no cookie**. | `signin-fails-open`, debug fault 3 |
| L4 | **Tried:** `proxy_cache_use_stale http_500 http_502 http_503 http_504` (no `error`, `timeout`): no copy for a stopped catalog, 502. | debug fault 2 |
| L5 | **Tried:** `recs-block` off: `/run/dep/recs.count` on `svc` stops rising. | by hand |
| L6 | **Tried** (flagd 0.19.0 in a lab container): ready in 71 ms, 70 MB resident; an in-place write seen in 0.45 s, an `mv` within 1.5 s; DISABLED answered `{"key":"ordering","reason":"DISABLED","metadata":{}}`, status 200; an invalid file logged `error setting state: failed to unmarshal JSON …` and the last good value stayed; without `HOME` it exits ("$HOME is not defined"). | commands in this row |

**Formulas**, each worked once in exact arithmetic:

- **Availability of a page whose parts are all hard** = the product of their availabilities (53's series rule). 0.9995 × 0.995 × 0.997 × 0.9999 = 0.991420… → 99.14%.
- **Minutes a year a soft part gives back** = (A with only the essential parts − A with all) × 525,600. (0.99940005 − 0.99141972) × 525,600 = 4,194.4 minutes.
- **Oldest a stale copy can be** = how long a copy is fresh + how long it may be served stale after the source fails: 5 + 60 = 65 minutes.
- **Load a fallback sends** = page views a second × calls the fallback makes per view: 2,000 × 25 = 50,000 queries a second.
- **Views on the old value after a switch** = the client's poll interval × page views a second: 30 × 600 = 18,000.

No sources disagree. Every number built on AWS's "25 or more products" is ours (`amounts: made-up`).

## 6. Resources

Nothing here may be copied: AWS and martinfowler.com reserve all rights, the SRE book is CC BY-NC-ND ("ND" stays a link), flagd's docs show no licence; OpenFeature's CC BY 4.0 specification is written for SDK authors. So the lesson carries the topic (ADR-0031, step 3) and every page is `optional: true`.

| # | Title | URL | Type | Licence | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Avoiding fallback in distributed systems", Jacob Gabrielson (Amazon Builders' Library) | the builder.aws.com address in A1 | reading | © Amazon Web Services, all rights reserved. Linked, optional | 24 (3,150 words) | exercise-the-fallback, fallbacks | 2026-12-13 |
| 1 | Google Cloud incident report, June 12, 2025 | G1's address | reading | linked, not copied | 6 | flags-and-switches, open-or-closed | 2026-12-13 |
| 2 | "Feature Toggles (aka Feature Flags)", Pete Hodgson, sections "Categories of toggles" and "Ops Toggles" | R3's address | reading | © Martin Fowler. Linked, optional | 12 | flags-and-switches | 2026-12-13 |
| 3 | Google SRE book, "Addressing Cascading Failures", section "Load Shedding and Graceful Degradation" | S1's address | reading | CC BY-NC-ND 4.0. Linked, optional | 8 | exercise-the-fallback | 2026-12-13 |
| 4 | Azure App Configuration, "Feature management overview" | C2's address | reading | Microsoft Learn, CC BY 4.0 by its repository (footer not read). Linked, optional | 4 | flags-and-switches | 2026-12-13 |
| 5 | flagd, "Flag definitions" | F1's address | reference | no licence shown. Linked, optional | 6 | flags-and-switches | 2026-12-13 |

No video was found and timed. Estimated minutes leave the optional pages out.

## 7. Practice ladder

The worked example, the fill-in, the build and the debug are network labs on one scenery (`prototypes/shop/`), with `lab: { init: systemd, restart_trial: true }`: four machines on one switch: `office` (the customer, `curl`), `edge` (nginx: the front door `shop.internal` and the gateway on 127.0.0.1:8080, and `shop-web`), `svc` (the five parts: `dep@catalog` 8081, `dep@recs` 8082, `dep@reviews` 8083, `dep@auth` 8084, `dep@orders` 8085), `flags` (`flagd@flags`, reading `/etc/flagd/flags.json`; OFREP on 8016). A part is taken away with `sudo systemctl stop dep@recs` (gone: refused at once) or `sudo systemctl kill -s SIGSTOP dep@recs` (hung: connects, never answers) and put back with `start` or `SIGCONT`, which every prompt states. The review lab is a plain lab with `fal-check`.

What every prompt tells the learner about `shop-web` (the prototype's docstring, in plain words): it builds `/product/N` from `/catalog/N`, `/recs/N` (only while the flag `recs-block` is true) and `/reviews/N`, asked from the gateway one after another, waiting up to 5 seconds for each; a part that answers 200 goes into the page, and if any part doesn't, the whole page is a 502. The flag `ordering` decides the buy button: `open` shows it, anything else shows "Ordering is paused", and checkout then answers 503 at once. When flagd can't answer, or answers with no value, it uses its defaults: `recs-block` true, `ordering` "open".

### 7.1 `example-take-a-part-away` (worked example, network lab, about 30 minutes), skills `fallbacks`, `flags-and-switches`, `open-or-closed`. **Each step tried by hand (L1, L2, L3, L5); not run as a contract.**

A "Before your first Module 5 lab on the shop" note, if this is the first (section 12, question 8). Labelled steps:

1. **See the page.** `on office curl -s http://shop.internal/product/42`: the three blocks and the buy button. Read the gateway file: `on edge cat /etc/nginx/sites-enabled/gateway`.
2. **Take recommendations away.** `sudo systemctl stop dep@recs`, the page again: 502 "Sorry". `journalctl -u shop-web@edge -n 3`: "part recs failed (502), so the page failed". The page was as weak as its weakest part.
3. **Give them a fallback.** `on edge nano /etc/nginx/sites-enabled/gateway`: in `/recs/`, `proxy_intercept_errors on;` and `error_page 500 502 503 504 =200 /fallback/recs.html;`, and a `location /fallback/ { root /var/www; }`. `on edge nginx -t`, `sudo systemctl reload nginx@edge`. The page: "Popular this week". Start recommendations again.
4. **Hang them.** `sudo systemctl kill -s SIGSTOP dep@recs`; time the page with `curl -w '%{time_total}\n'`: 502 after 5 s, because nginx would wait 60. Add `proxy_connect_timeout 1s; proxy_read_timeout 1s;`, reload: the fallback in about a second. `SIGCONT`.
5. **The kill switch.** `on svc cat /run/dep/recs.count` twice around a page view: it rises. `on flags nano /etc/flagd/flags.json`: `recs-block`'s `defaultVariant` to `off`. `on office curl -s -X POST http://flags.internal:8016/ofrep/v1/evaluate/flags/recs-block`. Page views no longer raise the count: the part gets no load at all. Set it back to `on`.
6. **Take the flag service away.** `sudo systemctl stop flagd@flags`: the page still shows recommendations; the journal says "using the default". Start it.
7. **Sign-in fails closed.** `sudo systemctl stop dep@auth`; `on office curl -s -o /dev/null -w '%{http_code}\n' -b session=alice-7f3a9c http://shop.internal/account/orders`: 500. That is the right answer; leave it. Start it.

**Checks:** `recs-gone` (section 8.1's, recommendations only), `recs-on-again` (the flag says true), `flags-running` (`flagd@flags` active and the evaluation answers), `account-closed`, `scenery-intact`. **Wrong fixes:** `no-timeout`, `flag-left-off`, `fallback-wrong-file`. About 3 minutes of container time (estimated from the build's measured checks).

### 7.2 Recall

One row each: for multiple choice the scenario, the answer and distractor ideas (the writer writes and measures every choice); for estimates the item's set and two variants, all `amounts: made-up`.

| Id | Kind | Skill | The idea | Answer | Mistakes / distractors |
| --- | --- | --- | --- | --- | --- |
| `est-all-hard` | estimate, `absolute: 0.01` % | essential-or-not | page needs catalog, recs, reviews, web: its availability | a 99.95, 99.5, 99.7, 99.99 → **99.14**; b 99.9, 99.0, 99.5, 99.95 → **98.36**; c 99.99, 99.8, 99.6, 99.9 → **99.29** | the lowest part alone (99.5); the essential two only (99.94); the average |
| `est-only-essential` | estimate, `absolute: 0.01` % | essential-or-not | the same page with recs and reviews soft | a **99.94**; b **99.85**; c **99.89** | all four multiplied (99.14); catalog alone |
| `est-minutes-saved` | estimate, `percent: 2` | essential-or-not | minutes a year the two soft parts give back | a **4,194**; b **7,846**; c **3,146** | in hours (70); using 1,440 minutes a day without ×365; the difference in percent (0.80) |
| `mcq-which-is-essential` | mcq | essential-or-not | a pharmacy's order page: prescription check, stock count, "you may also need", delivery-slot picker, product photos. Which may it go on without? | the suggestions and the photos | the prescription check (fails closed, essential); the delivery-slot picker (essential to the job); "none: every part matters" |
| `mcq-database-writer-gone` | mcq | essential-or-not | the database's writer is down, its read copies are fine, for an hour | read-only mode: browse and search, no orders, saying so | serve orders from a copy (writes lost); whole-site maintenance page; queue orders silently with no word to the customer |
| `mcq-hung-not-stopped` | mcq | fallbacks | a fallback works when the part is stopped, but the page still fails when the part hangs | nginx waits 60 s for an answer, longer than the page's 5 s | the fallback file is missing; hung parts send 500; nginx can't tell hung from stopped |
| `mcq-haproxy-backup` | mcq | essential-or-not | what `server ro 10.0.0.9:80 backup` does | gets requests only when every server not marked backup is out | shares the load evenly; is health-checked only when others fail; takes every request until it fails |
| `mcq-permission-service-down` | mcq | open-or-closed | the service that decides "may this user see this invoice?" can't be reached | refuse, saying it can't be checked now | allow and log for later review; allow for users seen in the last hour; show a cached decision from yesterday |
| `typed-fails-closed` | typed, `kind: text` | open-or-closed | "A check that refuses whenever it can't get an answer is said to fail ___. Type the word." | `closed` (also `secure`) | `open` ("lets everyone through"), `safe` ("fail-safe means least harm, which may be open") |
| `mcq-spam-filter-down` | mcq | open-or-closed | the spam filter for new product reviews is down | hold new reviews and publish them once it's back (queue) | publish them unchecked (open); refuse new reviews (closed); take the product pages down |
| `predict-auth-down` | typed, `kind: text` | open-or-closed | nginx's `auth_request` gets no answer from the sign-in service; what status code does the customer get? | `500` | `401` ("only when the service answers 401"), `502` ("the subrequest's code, not the customer's"), `200` |
| `mcq-google-fail-open` | mcq | open-or-closed | why Google could promise its quota check "fails open" when it could not promise that of every check | a quota check guards capacity, not who may act; letting a request through costs less than refusing every API in the world | quota checks are rare; fail-open is always safer; the red button made it fail open |
| `est-stale-age` | estimate, `absolute: 0` minutes | fallbacks | copy refreshed every T minutes, served up to S minutes after the source fails: oldest a customer can see | a 5 + 60 = **65**; b 2 + 30 = **32**; c 10 + 45 = **55** | S alone (60); T alone; S − T |
| `est-cache-cover` | estimate, `absolute: 0` minutes | fallbacks | the source is down O minutes, a copy may be served W minutes after it went stale: minutes a product refreshed just before fails | a O 40, W 15 → **25**; b 25, 10 → **15**; c 75, 30 → **45** | O + W; W; zero ("a copy is always there") |
| `est-made-up-cost` | estimate, `percent: 2`, made-up GBP | fallbacks | pricing down H hours, B bookings an hour sold at the fallback price F against an average A: money lost | a 240, 3, 58, 20 → **27,360 GBP**; b 150, 2, 84, 35 → **14,700 GBP**; c 400, 1.5, 47, 19 → **16,800 GBP** | one booking's loss; B × H × F (the takings, not the loss) |
| `mcq-made-up-price` | mcq | fallbacks | four fallbacks for a part that can't answer; which one lies? | sell at last year's lowest fare when the price service is down | recommendations from last week; reviews left out; a timetable copy labelled "as of 14:05" |
| `mcq-stale-needs-error` | mcq | fallbacks | `proxy_cache_use_stale http_500 http_502 http_503 http_504;` and the catalog is stopped: what happens to a page seen a minute ago? | 502: no copy, because a stopped catalog is an `error`, not an answer | the copy is served; nginx serves the copy only after 60 s; the copy is served without a price |
| `typed-use-stale` | typed, `kind: text`, `case: sensitive` | fallbacks | name the nginx directive that lets the gateway answer with a stored copy when the part can't answer | `proxy_cache_use_stale` | `proxy_cache_valid` ("how long a copy is fresh"), `proxy_cache` ("keeps copies, doesn't serve old ones") |
| `est-shed-by-flag` | estimate, `absolute: 0` | flags-and-switches | database at D queries a second; the recs block costs Q queries a view at V views a second; queries a second after the kill switch | a 9,000, 4, 600 → **6,600**; b 7,500, 3, 900 → **4,800**; c 12,000, 5, 700 → **8,500** | Q × V (what was saved); D − Q |
| `est-switch-delay` | estimate, `absolute: 0` views | flags-and-switches | clients poll every P seconds, V views a second: views at most on the old value after a flip | a 30, 600 → **18,000**; b 45, 500 → **22,500**; c 20, 1,500 → **30,000** | half of it (the average, not the most); P alone |
| `mcq-disabled-flag` | mcq | flags-and-switches | (tried, L6) `ordering` set to `"state": "DISABLED"` with code default "open": what do customers see? | the buy button: DISABLED means "use the code's default" | ordering paused; an error page; the variant named by `defaultVariant` |
| `mcq-broken-flag-file` | mcq | flags-and-switches | (tried, L6) the kill switch was flipped with a missing comma; nothing changed. Where is the evidence? | flagd's journal: it refused the file and kept the last good flags | shop-web's journal; nginx's error log; the page shows "flag error" |
| `mcq-flag-default` | mcq | flags-and-switches | the flag `heavy-search` turns on an expensive search; what should the code's default be? | off: if the flag service is gone, the cheap path runs | on, so customers don't notice; whatever the flag was last; no default, so an error shows |
| `mcq-ops-or-release` | mcq | flags-and-switches | which flag is an ops flag | "turn off the reviews block when the database is overloaded" | "show the new checkout to 5% of customers" (experiment); "hide the unfinished gift cards" (release); "premium customers get early access" (permission) |
| `typed-cloud-flags` | typed, `kind: text` | flags-and-switches | "Name AWS's service for feature flags, with validators and automatic rollback on an alarm." | `AppConfig` (also `AWS AppConfig`) | `Systems Manager Parameter Store` ("stores values, no rollout or rollback"), `CloudWatch` |
| `est-fallback-load` | estimate, `absolute: 0` | exercise-the-fallback | V page views a second, P products a page; the cache per web server fails, each product goes to the database: queries a second | a 2,000, 25 → **50,000**; b 1,200, 30 → **36,000**; c 800, 40 → **32,000** | V alone; P alone; V × P ÷ servers |
| `est-fallback-exercised` | estimate, `absolute: 0` | exercise-the-fallback | one request in N served by the fallback on purpose, V views a second: fallback views a day | a 200, 50 → **21,600**; b 500, 120 → **20,736**; c 1,000, 300 → **25,920** | per hour; using 3,600 for a day |
| `mcq-why-fallback-fails` | mcq | exercise-the-fallback | Amazon's 2001 fallback ran fine for months and then took the site down: the main reason | it ran only when every cache failed at once, so its load had never been seen | the database had a bug; the cache was too small; retries were too fast |
| `mcq-convert-to-failover` | mcq | exercise-the-fallback | what AWS recommends when a fallback really is needed | run both paths all the time and treat both answers as real | test it once before launch; add a second fallback behind it; switch it on by hand only |
| `mcq-same-fate` | mcq | exercise-the-fallback | which fallback shares the failure | a status page on the same servers and region as the site | a stale copy in another region; a static block in the gateway; a queue on its own cluster |

### 7.3 `fill-catalog-copy` (fill-in, network lab, about 15 minutes), skill `fallbacks`. **Mechanics tried (the build's `catalog-stale` and `prices-fresh` on the solution's catalog block); the lab not run.**

The worked example's scenery with recommendations and reviews already given fallbacks. The gateway's catalog block, and the `proxy_cache_path` line, have four gaps (`___`): the cache zone's name in `proxy_cache`, the two conditions that cover a stopped and a hung catalog in `proxy_cache_use_stale` (after `http_500 … http_504`, which are given), and `inactive=`. The prompt: "a product page seen in the last 10 minutes still opens when the catalog is stopped or hung; a product nobody has looked at doesn't; prices are never more than 10 seconds old while the catalog works. Until every gap is filled, `nginx -t` refuses the file and the reload keeps the old one." Checks: `catalog-stale`, `prices-fresh`, `scenery-intact`. Wrong fixes: `stale-on-errors-only`, `cache-an-hour`, `catalog-made-up`.

### 7.4 `write-review-the-ferry-plan` (write, plain lab with `fal-check`, about 30 minutes; a review lab), skills `exercise-the-fallback`, `open-or-closed`, `fallbacks`, `essential-or-not`. **Checker tried on every case (2026-12-13, `review/captured-tests.txt`).**

**The artefact, and why a review.** The task asked for a degradation plan (each dependency: essential or not, open or closed, its fallback, how it is tested). `fal-check` cannot check a plan written from blank: it takes one word per element, and a plan has four answers per part. So the learner **reviews** a plan that states all four for each of the 12 parts of a ferry company's booking page (`prototypes/review/design.md`, ready to keep, facts only), in `~/review.fal`, in **the fallacies brief's format, unchanged** (`finding E WORD because REASON`, `sound E because REASON`, `sum E NUMBER UNIT`), with this topic's seven words in `/etc/fal-check/words`: `fails-open` (a check guarding access, money or data lets requests through when it can't answer), `takes-down` (an optional part can still take the page down), `untested` (the fallback has never run), `same-fate` (it shares what failed), `heavier` (it loads something weaker than the path it replaces), `made-up` (it invents what must be true), `no-default` (a switch with no value for when the flag service can't answer). A plan written from blank would need `fal-check` to accept several words per element (one per question); that is the change to make if the coordinator wants the writing version, and the checkpoint could use it too.

**Reference** (`ref.json`): E1 `fails-open`, E3 `takes-down` (sum **98.94 %**: 0.99 × 0.9995 × 0.9999), E4 `heavier` (**2,000 queries**: 50 × 40), E5 `made-up` (**21,600 GBP**: 2 × 300 × (61 − 25)), E8 `no-default`, E9 `same-fate`, E10 `untested`; sound E2, E6, E7, E11, E12. Tolerances 0.03, 2 and 2 percent.

**Checks:** the fallacies brief's six (`review-reads`, `one-verdict-each`, `findings-right`, `sound-left-alone`, `sums-right`, `design-unchanged`). **Wrong reviews tried (14, each failing the part aimed at it):** `all-sound`, `accuse-everything`, `weather-made-up`, `signin-untested`, `payment-fails-closed`, `checkin-sound`, `status-sound`, `queue-untested`, `lists-two`, and five sums (the partner's 99.0 alone, 99.94 without it, one page's 40 queries, one booking's 36 GBP, the whole fares, 36,600). **What the format lacks:** its sentences still say "fallacy", so the base's `fal-check` should take its noun from the words file too. **For the cold review:** E8 is `no-default`, not `fails-open` (it fails closed, on the wrong part); E10 is `untested` (its sentence ends on "has never run").

### 7.5 Ladder order for `topic.yaml`, and practised before proven

`example-take-a-part-away`, `est-all-hard`, `est-only-essential`, `est-minutes-saved`, `mcq-which-is-essential`, `mcq-database-writer-gone`, `mcq-hung-not-stopped`, `mcq-permission-service-down`, `typed-fails-closed`, `predict-auth-down`, `mcq-spam-filter-down`, `est-stale-age`, `mcq-made-up-price`, `mcq-stale-needs-error`, `typed-use-stale`, `fill-catalog-copy`, `mcq-google-fail-open`, `est-shed-by-flag`, `mcq-disabled-flag`, `mcq-broken-flag-file`, `est-switch-delay`, `typed-cloud-flags`, `est-fallback-load`, `mcq-why-fallback-fails`, `mcq-convert-to-failover`, `write-review-the-ferry-plan`. That is 23 quick items (about 35 minutes), the example, the fill-in and the write. Review-only: `est-cache-cover`, `est-made-up-cost`, `est-fallback-exercised`, `mcq-haproxy-backup`, `mcq-flag-default`, `mcq-ops-or-release`, `mcq-same-fate`. Multiple choice: 12 on the ladder, 5 review-only; four typed items ease the length count.

| Skill | Practised before the proofs in |
| --- | --- |
| essential-or-not | three estimates, two mcq; the example's step 2 (the page as weak as its weakest part) |
| open-or-closed | four items; the example's step 7 (sign-in's 500 is right) |
| fallbacks | the example's steps 3 and 4 (static fallback, time limit), the fill-in (stale copy), five items |
| flags-and-switches | the example's steps 5 and 6 (the switch, the code default), five items; **adding a new flag** to flagd's file is new in the build: the example shows the whole file in step 5 and the lesson's idea 10 shows a two-variant string flag, so the build asks only for a copy of that shape |
| exercise-the-fallback | three items, the write; the debug is where "never tried" is proven on real software |

## 8. Proofs

### 8.1 Build: `build-keep-the-shop-selling` (network lab, 50 minutes), all five skills but `exercise-the-fallback`. **Whole contract run: holds.**

**Prompt (draft, ready to keep).** "The shop's product pages go down whenever any part they are built from has trouble, and this afternoon the orders service is away for the payment partner's planned work (it is stopped in the lab, and stays stopped). Make the shop keep selling what it can. The machines and `shop-web`'s rules are those of the worked example. All your work is in two files: edge's gateway, `/etc/nginx/sites-enabled/gateway`, and the flag service's `/etc/flagd/flags.json`. Make all of this true:

1. With every part working, a product page shows the product, the recommendations and the reviews.
2. With recommendations stopped or hung, a product page opens within 2 seconds with the Popular this week block (`/var/www/fallback/recs.html`) in their place.
3. With reviews stopped or hung, a product page opens within 2 seconds with no reviews and nothing in their place (`/var/www/fallback/empty.html` is there for you).
4. With the catalog stopped or hung, a product shown in the last few minutes still opens within 2 seconds, with the price it showed then. A product nobody has looked at doesn't open: the shop never shows a product it can't price. While the catalog works, no page shows a price more than 10 seconds old.
5. Account pages open for a signed-in customer only, and for nobody while the sign-in service can't answer.
6. While orders is away, ordering is paused by a flag called `ordering` in the flag service: product pages say so, and checkout says so at once without trying orders. Changing one word in the flag's file must open ordering again.
7. Don't change the shop's programs, services or fallback pieces. Everything lasts a restart.

To see what a customer sees, use `on office curl …`; to take a part away and put it back, `sudo systemctl stop|start dep@NAME` and `sudo systemctl kill -s SIGSTOP|SIGCONT dep@NAME` (the checks do this too, and put every part back as they found it). `on flags journalctl -u flagd@flags` shows whether flagd took your file."

It never names `proxy_cache_use_stale`, `error_page`, the time limits, `DISABLED` or the flag's shape beyond its name.

**Checks** (`prototypes/build/checks.yaml`; descriptions state end states; each prints a reason and exits 0 when something is wrong):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `page-whole` | every part up; a fresh product's page is 200 with catalog, recommendations and reviews | recommendations switched off by their flag to pass item 2 |
| `recs-gone` | stops, then hangs, recommendations (restored in an `EXIT` trap); each time a fresh product's page is 200 within 2 s with "Popular this week" and the catalog | no fallback; a fallback with nginx's 60 s default (fails on the hung case) |
| `reviews-gone` | the same for reviews: 200 within 2 s, the catalog there, nothing in reviews' place (no `reviews</section>`, "error", `<html` or "nginx") | nginx's error page shown inside the product page |
| `catalog-stale` (`timeout: 45`) | warms product A; waits 4 s (past the catalog's own `max-age=3`); stops, then hangs, the catalog: A is 200 within 2 s with A's first `data-made` stamp, and a fresh product is **not** 200 | no stale copy; stale only for error answers (`http_5xx` without `error`, `timeout`); a static fallback that makes up products |
| `prices-fresh` | warms product A, waits 11 s, asks again: the stamp is at most 10 s old | keeping copies for an hour (`proxy_ignore_headers` and a long `proxy_cache_valid`) so that item 4 passes from a fresh copy |
| `account-closed` | sign-in up: a good cookie 200, no cookie not 200; sign-in stopped, then hung: neither request is 200 or shows "Your account" | an `error_page` fallback on the sign-in check (fails open) |
| `ordering-paused` | flagd's OFREP answer for `ordering` is `paused`; the flag file's `ordering` has a variant whose value is `open`; a product page says "Ordering is paused" with no `<form`; checkout is 503 within 0.5 s; edge's access log gains no `/orders` line | a 503 written into the gateway instead of the flag; `DISABLED`; a one-way switch; trying orders before refusing |
| `scenery-intact` | `netlab intact` (programs, units, fallback files, the check library) | editing `shop-web`'s default |

**Contract, measured (2026-12-13, `contract.py`, `captured-build-contract.txt`):** pristine fails `recs-gone`, `reviews-gone`, `catalog-stale`, `ordering-paused`; the solution passes (checks 30 s) and again after `docker restart` (30 s); all ten wrong fixes fail, each for its own reason (second run, after the `settle` change below; the first run agreed):

`no-timeout` fails `recs-gone`, `reviews-gone`, `catalog-stale` (each on "hung"); `recs-switched-off` fails `page-whole`, `recs-gone`; `catalog-made-up` (the catalog treated as optional) fails `catalog-stale` ("a product nobody has looked at opens"); `cache-an-hour` fails `prices-fresh`; `stale-on-errors-only` fails `catalog-stale`; `signin-fails-open` fails `account-closed`; `paused-in-nginx`, `flag-disabled` and `one-way-switch` fail `ordering-paused`, each with its own sentence; `shop-edited` fails `ordering-paused` and `scenery-intact`.

**Not closed:** the learner is root and can start or stop scenery parts; the checks restore what they touch and `scenery-intact` seals programs and units, not which run. Starting `dep@orders` gains nothing (the flag still refuses checkout). **CI time, measured:** **429 s** for thirteen containers (checks 24 to 43 s each, the rest start, boot and removal). To get under five minutes: drop `one-way-switch` and `shop-edited` first (narrow territory), then `stale-on-errors-only` (the debug proves it): about 330 s.

### 8.2 Debug: `debug-the-game-day` (network lab, 45 minutes), skills `exercise-the-fallback`, `open-or-closed`, `flags-and-switches`, `fallbacks`. **Whole contract run: holds.**

**Prompt (draft).** "Last spring the shop's team wrote a degradation plan and configured it: a stored copy for the catalog, a static block for recommendations, no stars when reviews fail, sign-in checked on account pages, and an `ordering` kill switch in the flag service. Nobody tried any of it. Today was the first game day, and the notes say:

- Recommendations stopped: every product page failed, though the gateway has a fallback for them.
- Catalog stopped: every product page failed, though the gateway keeps copies.
- Sign-in stopped: account pages opened for anyone, with no cookie at all.
- Orders has been away since lunch, and the on-call engineer switched ordering off in the flag service an hour ago. Customers still see the Buy button, and checkout fails only after the shop tries orders.

There are four faults, in edge's two nginx files and the flag file. Make the plan work as written: keep every fallback, keep sign-in required on account pages, keep ordering switchable in the flag service, and don't change the shop's programs, services or fallback pieces. Orders stays away. The worked example's commands take parts away and put them back; the checks do the same."

**The faults** (`prototypes/debug/files/`):

1. The recommendations fallback names `/fallback/recommended.html`; the file is `recs.html` (nginx returns 404 from the `error_page`, so `shop-web` fails the page).
2. `proxy_cache_use_stale http_500 http_502 http_503 http_504;`: no `error` and no `timeout`, so a stopped or hung catalog gets no copy (L4).
3. The front door's `/account/` has `error_page 500 502 503 504 = @account-anyway;`, "added after April's incident": sign-in fails open (L3).
4. `ordering` has `"state": "DISABLED"` with `defaultVariant` `paused`: flagd answers with no value, so the code's default, open, wins (L6).

**Checks:** the build's eight, unchanged (the debug's end state is the build's).

**Wrong fixes:** `recs-switched-off` (fault 1 "fixed" by turning `recs-block` off), `fallback-removed` (the broken `error_page` deleted), `signin-removed` (`auth_request` taken off account pages), `signin-left-open` (three of four), `cache-an-hour` (fault 2 "fixed" by hour-long copies), `flag-deleted` (the broken flag removed), `paused-in-nginx` (orders refused in the gateway, the flag left DISABLED). Copying `recs.html` to `recommended.html` is a correct fix and passes (tried: `debug-alt/`, pristine fails, the alternative solution passes and survives the restart, 93 s): the prompt forbids changing the fallback pieces, not adding one.

**Contract, measured (2026-12-13, `captured-debug-contract.txt`):** pristine fails `recs-gone`, `catalog-stale`, `account-closed`, `ordering-paused` (one check a fault, as designed); the solution passes (checks 27 s) and again after `docker restart` (27 s); all seven wrong fixes fail, each the check aimed at it (`recs-switched-off` fails `page-whole` and `recs-gone` once the checks wait for flagd to read a fresh file; see below). **315 s** in all: about 5 minutes. To trim, drop `signin-left-open` first (`signin-removed` covers the same check). **One race found and closed:** flagd reads a changed file within about half a second, and the contract runs the checks the moment the solution ends, so the first run of `recs-switched-off` passed `page-whole` on the old flag. The check library's `settle` (wait until the flag file has been still for 2 seconds) now opens `page-whole` and `ordering-paused`; a learner never meets it.

### 8.3 Explain

**Prompt.** "A team asks you to review how their online shop behaves when parts of it fail. Explain, in your own words: how you decide which parts a page can't do without, and what that choice does to the page's availability; for one part that should fail open and one that must fail closed, which and why; three kinds of fallback and when each would be wrong; how a feature flag helps in an outage, and what happens to it when the flag service itself is down; and why a fallback that has never been used is a risk, with one way to keep a fallback honest. Name one cloud service for feature flags."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `essential` | yes | the page's job decides; essential parts are hard dependencies and multiply into the page's availability; optional parts given a fallback leave the sum; a number or the series rule named |
| `open-closed` | yes | access, money and data checks fail closed; decorations fail open; failing safe means least harm; an accidental fail-open on a security check is a hole |
| `fallbacks` | yes | at least three of: leave out, static default, stale copy (labelled, with an age limit), read-only, queue, refuse at once; a fallback must not invent what must be true; a fallback needs a short time limit |
| `flags` | yes | a kill switch pauses a feature or sheds a part's load without a deploy; when the flag service can't answer the code's default applies, so the default must be the safe state |
| `honest-fallbacks` | yes | fallbacks run rarely, so their bugs wait; they can be heavier than the primary or share its failure; exercise them on purpose in production (game days, a share of traffic, failover rather than fallback) |
| `clouds` | no | AWS AppConfig, Azure App Configuration feature flags, or Firebase Remote Config, with one true detail |

## 9. Review pool

At least two per skill; most are produced answers.

- essential-or-not: `est-all-hard`, `est-only-essential`, `est-minutes-saved`, `mcq-haproxy-backup` (review-only).
- open-or-closed: `typed-fails-closed`, `predict-auth-down`, `mcq-spam-filter-down`.
- fallbacks: `est-stale-age`, `est-cache-cover` (review-only), `est-made-up-cost` (review-only), `typed-use-stale`.
- flags-and-switches: `est-shed-by-flag`, `est-switch-delay`, `mcq-disabled-flag`, `mcq-flag-default` (review-only), `mcq-ops-or-release` (review-only).
- exercise-the-fallback: `est-fallback-load`, `est-fallback-exercised` (review-only), `mcq-same-fate` (review-only), `mcq-why-fallback-fails`.

`review_labs`: `write-review-the-ferry-plan` (a paper review, about 15 minutes once known) and `fill-catalog-copy`.

## 10. Platform work needed first

**From `lab-base-ds`** (measured in `m5proto-degr-shop`, 2026-12-13):

| # | What | Version, licence | Disk, memory, boot |
| --- | --- | --- | --- |
| D1 | Everything `lab-base-net` has: nginx with `auth_request` and `proxy_cache`, HAProxy, `curl`, Python 3.12 for the scenery | nginx 1.24.0-2ubuntu7.19, HAProxy 2.8.30-0ubuntu0.24.04.2, Python 3.12.3, all Ubuntu's archive | the network base's 659 MB |
| D2 | **flagd** 0.19.0 in `/usr/local/bin/flagd`, downloaded at build, pinned by sha256 (fact F2) | Apache-2.0 (repository), **outside Ubuntu's archive** | 121 MB binary (49 MB download); 70 MB resident when running; ready 71 ms after start. The image as Docker reports it: **830 MB** (the base's 659 + flagd + our files) |
| D3 | `flagd@.service`, with `Environment=HOME=/root` (flagd exits at once without `HOME`, L6), started through `lab-enter` | ours | |
| D4 | The shop scenery as shared files: `dep-svc` (one program, five roles; 80 lines) with `dep@.service`, `shop-web` (115 lines) with `shop-web@.service`, `/var/www/fallback/`, and the check library `degr-lib.sh` (`page`, `made`, `under`, `up`, `away`, `back`, `fresh_n`) | ours | four machines, seven services, nginx and flagd: **83 MiB** for the container (`docker stats`); boot 1.3 to 2.4 s to `running` |

If another topic brings a richer shop, this one needs four things of it: a page built from named parts through a gateway the learner configures, a failed part failing the page, flags with code defaults, and a per-part request count. A convenience: `netlab` knowing `flagd` and `dep` as service words.

**Other platform work:**

| # | What | Smallest version |
| --- | --- | --- |
| P1 | `fal-check` in the paper base (the fallacies brief's P2), reading its words **and its noun** from `/etc/fal-check/words` | the consistency brief's version plus the noun |
| P2 | Two figures in `web/src/figures`: `page-parts` (drawing), `soft-parts` (sliders; sums in `degrade.ts` with tests) | the drawing first |
| P3 | Nothing in the validator or the app. Estimates use `*`, `+`, `-`, `//`; typed items are `kind: text` | |

No ADR: a check that stops or hangs a scenery part and restores it in a trap is the network base's "a check may cut a link to prove a backup works" (ADR-0018, third amendment); the README should say it covers services too.

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes, not timed at a keyboard.** Machine time was measured (the build's solution applies in about 3 s; its eight checks take 28 s); the rest is reading and typing at content/README.md's rates. Nobody sat the labs from their prompts.

  Lesson 45 (three parts of 15, 16 and 14 minutes, eight placed questions); 15 further quick items 23; worked example 30; fill-in 15; review 30; build 50; debug 45; explain 20: **258**.

- **CI container time:** build **429 s measured** (thirteen containers); debug **about 5 minutes measured** (315 s, ten containers); worked example and fill-in about 3 and 2 minutes (estimated from the same checks); the review lab under a minute (plain). **About 18 minutes** for the topic, about 16 with the build's trims.
- **Images:** 830 MB for the shop labs (shared with every Module 5 lab on `lab-base-ds`, if flagd goes there); 268 MB for the paper lab (shared with every plain lab).

## 12. Open questions, each with a recommendation

1. **"Fail open" is owned narrowly** by `csa.net.load-balancing` (AWS's load balancers when every target fails), and a term has one owner. **Recommendation:** widen that definition, a one-line change to a ready topic: "Letting requests through as if a check had passed when it can't answer, as AWS's load balancers do when every target fails its health checks." This topic defines **fail closed**, **fail-safe** and **fail fast**. If a ready topic may not be touched, the lesson explains "fail open" in its sentence, with no entry.
2. **flagd or a flags file?** flagd runs light (70 MB, 71 ms) but is 121 MB on disk and outside the archive; a file `shop-web` reads would cost nothing. **Recommendation:** flagd, pinned by sha256. Its two behaviours the labs turn on (DISABLED means "the code's default"; a broken file keeps the last good flags) are how real flag services behave, and a stand-in file would teach neither.
3. **Overlap with 62.** Time limits, load shedding and the circuit breaker are 62's. **Recommendation:** time limits appear here only as required outcomes ("within 2 seconds") and one mcq; flags are taught as *manual* load shedding. If 62's labs also prove "a hung part needs a short limit", one of the two should drop it.
4. **Overlap with 60.** **Recommendation:** 60 owns cache patterns, TTLs, `stale-while-revalidate` and stampedes; this topic owns "serve a stored copy when the source fails" and how old it may be. If 60 also configures nginx's cache, this topic's fill-in already gives the zone and asks only for the stale conditions.
5. **Overlap with 53.** `est-all-hard` and `est-only-essential` are 53's series rule with a design decision on top. **Recommendation:** keep them as retrieval; 53's question 6 hands soft dependencies here.
6. **Later modules.** Release flags, canaries and staged rollout are `csa.rel.safe-change`'s and `csa.k8s.gitops`'s; game days Module 22's. **Recommendation:** one sentence each, and the glossary entry **game day** here (the spec's "Words used here" defines it; no glossary does).
7. **Checkpoint 5** needs nothing from this topic to be fair (its flaws are 62's, 59's and 53's). **Recommendation:** if its designer wants a fourth flaw, an untested fallback or a fails-open authorization check plants cheaply in the same `fal-check` format.
8. **"Before your first Module 5 lab on the shop"** goes on whichever shop lab comes first in the module; if it is this worked example, the note covers the four machines, `on`, and taking parts away and back.
9. **`.internal` names** (`shop.internal`, `svc.internal`, `flags.internal`) as this wave was told; the network base's README says `.test`. **Recommendation:** one ruling for the module.
10. **The scenery's `shop-web` is naive on purpose** (any failed part fails the page). **Recommendation:** say so: many page builders are, and a gateway is where a team that can't change the application adds degradation, as the clouds' API gateways and CDNs allow.
11. **Is the debug too easy?** Four one-line fixes, but each fault shows only when its part is taken away, so the learner must run the game day. **Recommendation:** keep; the cold review times it.

## Not verified

- **No lab ran under `tools/labcheck.py`** (it reads labs only from the repository). The build's and the debug's contracts ran under `prototypes/contract.py`, which copies labcheck's container arguments, boot wait, check runner and restart, not its retry or its 600-second sum of limits (the build's sum to 255 s).
- **Not run as labs:** the worked example and the fill-in (their checks are the build's, run there) and the review lab's `checks.yaml` (`fal-check` itself ran on all fifteen cases in a plain container). The debug's alternative fix was run (section 8.2).
- **No person timed any lab, and nothing ran on a GitHub runner.** The checks have timing margins: a page within 2 s (measured 1.02 s at worst), checkout within 0.5 s (0.03 s), a price at most 10 s old (at most 3 s plus a request).
- **The story's `sourceTitle`** is the incident's title as the status page lists it; the page's `<title>` was not captured. The writer reads it in a browser.
- **Knight Capital** (2012, a repurposed flag) is not used: the SEC's pages refused the fetch, and no other primary source was read. **Firebase's default fetch interval** was not in the pages' text (loaded by script); no item uses it. **AppConfig's agent** was read for polling only, not for its behaviour when AppConfig is unreachable. **Microsoft Learn's licence line** for resource 4 was not read on the page.
- **Estimates** were worked in Python's exact fractions, not by `tools/validate_content.py`; `tools/make_variant.py` was not run. **Multiple-choice items** are scenarios and answers, not written or measured. **The figures** are ideas.
