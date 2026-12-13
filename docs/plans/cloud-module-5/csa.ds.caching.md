# Writing brief: `csa.ds.caching` (topic 60), Caching

Design only; nothing here is in the repository. Written 2026-12-13. Sources were fetched as raw pages with `curl` into `sources/` beside this file and read as text (`totext.py` strips the HTML); each fact says "read as text" or "not read". Lab mechanics marked **tried** ran on 2026-12-13 in Docker Desktop (server 29.10.1, kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in privileged systemd containers started as `labcheck` starts them, `FROM lab-base-net` (rebuilt from the repository that day). Prototype files: `prototypes/shop/` (the image, the scenery, both stories, both labs' checks, solutions and wrong fixes), `prototypes/try/edge-variant.sh` (the stampede measurements), `prototypes/contract.py` (the partitioning designer's copy of `labcheck test`, renamed), `prototypes/runchecks.py`, and `prototypes/captured/` (contract runs and symptoms).

## 1. What the learner will be able to do

1. **Choose a caching pattern** (cache-aside, read-through, write-through, write-around, write-behind, refresh-ahead) for a use, and say what a lost cache node costs under it.
2. **Do the hit-ratio arithmetic**: effective latency, database reads, the factor between two hit ratios, the hit ratio from a cache's counters, the memory a working set needs.
3. **Set TTLs and invalidate**: the TTL as the staleness bound, delete or update on write, layers adding their TTLs, jitter.
4. **Prevent a cache stampede** of each kind (hot key, cold cache, mass expiry) with coalescing, serving stale while one request refreshes, jitter and warm-up, configured for real in nginx; and know nginx's trap: its lock covers only a page it has no copy of.
5. **Read a cache** on a running system (`INFO stats`, `INFO memory`, `TTL`, the catalog's journal, `db-watch`), find the layer that misses, and bound its memory.

**The six-month core**, which the review pool is built around:

- Effective latency = h × t_hit + (1 − h) × t_miss. Database reads = rate × (1 − h). The miss ratio is what the database feels: 95% to 99% is 5% to 1%, five times fewer.
- A TTL bounds staleness; invalidating on write removes most of it; two caches in a row add their TTLs unless the inner one is invalidated.
- A stampede is many requests missing the same key at the same moment; each one is a database query. Coalesce (one fetch, the rest wait), serve stale while one refreshes, jitter the TTLs, warm before traffic. nginx's lock alone protects only a key it has never had.
- A cache that is too small, or whose memory limit is below what it already uses, misses; `evicted_keys` and the hit ratio say so.
- Every cloud sells the store (ElastiCache or MemoryDB, Azure Managed Redis, Memorystore) and the CDN (CloudFront, Front Door, Cloud CDN); the patterns are yours to choose, and CloudFront and Cloud CDN coalesce for you.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.latency, csa.ds.concurrency]` (topics 51 and 52). Latency gives the price of a round trip and of a store in the rack against a database query, and p99 (the herd shows in the tail). Concurrency gives connections and `max_connections` (the herd runs PostgreSQL out of connections in this topic's labs), "in progress at once = rate × time" (the size of a herd), and the unbounded queue. If the module's order changes, `csa.ds.latency` alone, and one sentence here on `max_connections`.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.net.http-semantics` (Module 3) | **cache**, **origin**, **fresh**, **stale**, `max-age`, `Age`, **shared cache** (its glossary), **conditional request**, purge, `Vary`, `private` and `no-store`, the four header patterns, CDNs reading headers differently, the Steam 2015 story, and nginx's `proxy_cache`, `proxy_cache_path`, `X-Cache-Status` and `$upstream_cache_status` in its labs (`example-follow-a-cache`, `fill-cache-policy`, `build-shop-edge`). **Never re-taught here:** this topic points back to it for headers and says one sentence: "the edge obeys the origin's headers when it sends them; this topic's origin sends none for product pages, so the edge's own setting decides". `stale-while-revalidate` and `stale-if-error` (RFC 5861) are not in its lesson (searched 2026-12-13): this topic names them, as the header form of what nginx's `updating` does. |
| `csa.net.dns`, `csa.net.layers`, `csa.net.congestion`, `csa.linux.memory`, `csa.hw.disks` | their glossary terms **negative caching**, **TTL**, **CDN**, **page cache**, **memory hierarchy**, used and never redefined (TTL: question 4) |
| `csa.ds.latency` (51) | the ladder (a store in the rack about 0.5 ms against a database query of tens of ms), p99, `hey`. Its build's `cache` machine is a rung to measure, not a cache: this topic is where a cache earns its name. |
| `csa.ds.concurrency` (52) | `max_connections`, connection per request, "in progress at once = rate × time", `httperf` as a clock-driven load. |
| `csa.ds.consistency` (55) | **stale read**, eventual consistency: a cache is a copy that is eventually consistent with its database; one sentence. |
| `csa.ds.partitioning` (59) | Valkey cluster slots, a node's loss taking its keys: "a cache spread over nodes loses a share of its keys when one goes; topic 59 is about which". Its puzzle is a cache losing 80% of its keys; this topic owns what that costs (a cold-cache herd). |
| `csa.linux.shell`, `csa.linux.scripting` | `awk -F:`, `sort -n | uniq -c | sort -rn`, `grep -c`, `nano`, `sudo systemctl restart`. Nothing new in the shell. |

**Terms this topic defines** (searched `content/topics/*/glossary.yaml` on 2026-12-13; `cache` itself is in bold in `csa.net.http-semantics`' lesson but in no glossary, so it is free; `TTL`, `CDN`, `shared cache`, `negative caching`, `page cache`, `memory hierarchy` and `origin` are taken):

**cache** (a copy of answers kept closer or cheaper than their source; first defined here in the glossary, which marks it on every later page), **cache hit**, **cache miss**, **hit ratio** (alias hit rate), **working set** (the data actually being asked for in a period), **cache-aside** (alias lazy loading), **read-through**, **write-through**, **write-around**, **write-behind** (alias write-back), **refresh-ahead**, **invalidation** (removing or replacing a cached copy when its source changes; http-semantics calls a CDN's version "purge", which stays its word), **eviction** (a cache removing a key to make room), **LRU** (alias least recently used), **cache stampede** (alias thundering herd, dog-piling), **request coalescing** (alias request collapsing), **stale-while-revalidate**, **TTL jitter**, **cache warming** (alias warm-up), **cold cache**. Not glossary terms, plain words in the lesson: LFU, probabilistic early expiration, cache key (one sentence; http-semantics shows it), `maxmemory`.

**Terms left to neighbours,** one sentence each here: network partition and consistency models (55), replica and lag (56), partition, slot and hot key (59), retry and backoff (62), serving stale on error (63), Little's law by name (64).

**Where I disagree with the first cut.** (a) `maxmemory`, LRU and evictions belong here at the depth of "the working set must fit", because the debug needs a cache that is too small; choosing among eviction policies stays with Module 13's `csa.data.cache` (148), as the spec says. (b) "Serve stale on error" is 63's; this topic uses only `updating`.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `choose-a-pattern` | The six patterns by who loads and who writes; which fits a use; what a lost node costs (slower, or lost writes under write-behind); the edge as read-through, the catalog as cache-aside; MemoryDB as a durable store; the clouds' stores and CDNs by name. |
| `hit-ratio-math` | Effective latency; database reads from rate and miss ratio; the factor between two hit ratios; the hit ratio from `keyspace_hits` and `keyspace_misses`; the memory a working set needs. **A calculation skill: five estimates.** |
| `ttl-and-invalidation` | TTL as the staleness bound; delete or update on write, and the order (database first, then the cache); write-through and write-around; layers adding their TTLs; `stale-while-revalidate` adding its window; choosing a TTL between a staleness limit and a database budget; jitter as a range. **A calculation skill: four estimates.** |
| `stop-the-stampede` | The three herds (hot key, cold cache, mass expiry); a herd's size, rate × refill time, against `max_connections`; uncached errors feeding it; coalescing, serve stale while refreshing, refresh-ahead and probabilistic early expiration, jitter, warm-up; nginx's lock against expired copies; CloudFront's and Cloud CDN's collapsing. **Three estimates; proven by the fill-in, the build and the debug.** |
| `read-the-cache` | `INFO stats` and `INFO memory`, `TTL`, the catalog's journal, `db-watch`, `X-Cache-Status`; which layer misses; `maxmemory` too small or below what is used; a limit set live but not saved. **A doing skill: the worked example, the debug and the review lab.** |

Five skills; each is taught in the lesson (section 4), practised (section 7), proven (section 8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in three parts of about 30 minutes each, cut at the `<Check>` items. The main resource is Wikipedia's "Cache stampede" (CC BY-SA 4.0, copied: section 6), placed after part 2; the lesson's own text carries everything the items ask.

**Puzzle** (first inside `<Intro>`; 37 words, answer 112):

> `<Puzzle question="A shop's product page is cached for 5 seconds. 60 customers ask for it every moment. Each time the copy runs out, how many requests reach the database: one, or sixty?">`
>
> Sixty, unless the cache is told otherwise. When the copy runs out, every request that arrives before the first answer comes back finds nothing and asks the database itself. In this topic's lab, with nginx in front of PostgreSQL and a query that takes 0.3 seconds, every expiry sent 57 to 60 queries at once, ran the database out of connections and turned about a hundred customers away. One setting cut it to one query an expiry. That burst is a cache stampede, and preventing it is the third idea of this topic.

(The numbers are the prototype's, `edge-variant.sh`, fact 20.)

**Part 1: what a cache is for, and its arithmetic** (about 1,400 words).

1. **A copy, closer or cheaper.** Cache, hit, miss, hit ratio, with the memory hierarchy, DNS and http-semantics' edge as caches already met; the shop's five machines (`<Figure>` 1). A cache buys speed (lab: hit 1.6 ms, miss over 300 ms, fact 22) and, more often the reason, **load taken off the database**.
2. **The arithmetic.** Effective latency = h × t_hit + (1 − h) × t_miss, derived in two lines (a share h of requests take t_hit, the rest t_miss; the mean is the weighted sum), worked exactly: h = 0.9, 1 ms, 40 ms gives 0.9 + 4 = 4.9 ms. Database reads = rate × (1 − h): 3,000 a second at 94% is 180. **The miss ratio is what the database feels:** 95% to 99% is 5 misses in 100 to 1, five times fewer reads. `<Check item="est-db-reads-saved" />`. The **working set** (2,120 products in the lab's traffic, about 1 KB each in Valkey, fact 23) must fit. Skew (80% of requests to 200 products) is why a small cache serves nearly everything, and why one hot key matters later. `<Check item="est-effective-latency" />`
3. **Reading a cache's own counters.** Valkey's `INFO stats`: `keyspace_hits`, `keyspace_misses`, `evicted_keys`; the hit ratio is hits ÷ (hits + misses). `INFO memory`: `used_memory_human` against `maxmemory_human`. `TTL key`. Counters run since start: difference two readings or `CONFIG RESETSTAT`. `<Check item="info-hit-ratio" />` (predict_shell).

**Part 2: patterns, TTLs and invalidation** (about 1,400 words).

4. **Who loads the cache.** **Cache-aside**: the application asks the cache; on a miss it asks the database and puts the answer in the cache (AWS calls it lazy loading, fact 3; Microsoft's pattern page the same, fact 5). **Read-through**: the application asks only the cache, and the cache fetches what it lacks: a CDN, nginx's proxy cache, DynamoDB's DAX (named, not read; "Not verified"). The shop has both: the edge is read-through, the catalog on Valkey is cache-aside. **Refresh-ahead**: reload a popular key before it expires (taken up again in idea 9).
5. **Who writes.** **Write-through**: every write goes to the database and the cache in one operation, so reads see it at once; the cost is a slower write and a cache full of things nobody reads (AWS's "cache churn"). **Write-around**: write only the database and delete the cached copy (cache-aside's usual write: Microsoft's page, fact 5, says update the store first, then remove the item, and why the order matters). **Write-behind**: write the cache and let it reach the database later, in batches: fast writes, and writes lost if the cache dies first. Use it only for what may be lost (view counters), never for an order. A table: pattern, who reads, who writes, stale after a write?, what a lost cache node costs. `<Check item="mcq-pick-a-pattern" />`
6. **TTL: how stale is allowed.** A key's TTL is how long it may be served without asking again, as with a DNS answer; when it runs out, the next read misses. So the TTL is the **upper bound** on staleness with no invalidation, and the lab shows it: a price changed in the database, the catalog keeps answering the old one until the TTL ends (`shop-admin price`, fact 22). **Invalidation**: on a write, delete the copy (the next read loads the new value) or update it. Delete is the safer default: two writers updating copies can finish in the other order and leave the older value cached; a deleted key can only be reloaded from the database. `<Check item="mcq-delete-or-update" />`
7. **Layers add up.** The edge keeps a page 60 s, the catalog keeps the product 300 s and is not invalidated: a customer can see the old price for up to 360 s, because the edge can fetch a copy from the catalog that is itself nearly 300 s old. Invalidate the inner layer and the worst is the outer TTL. `stale-while-revalidate` (RFC 5861, fact 11) adds its window too. `<Check item="est-worst-stale-layers" />`
8. **Choosing a TTL.** Between two numbers: the staleness the business accepts (a price: seconds; a product description: an hour) and what the database can take (each key costs one read a TTL at least: a key read 50 times a second with a 30-second TTL is 120 reads an hour instead of 180,000). Then **TTL jitter**: give each key a TTL in a range, so keys loaded together don't expire together. `<Check item="est-ttl-reads-per-key" />`

`<Resource index={0} />` sits here: the copied Wikipedia article, introduced as "the stampede, as the people who named it describe it; the boxes of pseudocode sketch a program, and you don't need to read them".

**Part 3: the stampede, and the cloud's caches** (about 1,400 words).

9. **Three herds.** (a) A **hot key expires**: every request that arrives in the time the refill takes misses. Its size is rate × refill time (topic 52's "in progress at once"): 400 requests a second × 0.25 s = 100 queries at once, against PostgreSQL's `max_connections` (60 in the lab). (b) A **cold cache**: after a restart or a new node every key misses at once (AWS's lazy-loading page says a new empty node makes the application "continue to function, though with increased latency", fact 3; the lab shows it is worse than latency when the traffic is high). (c) **Mass expiry**: a warm-up loads 10,000 keys with one TTL, and they all run out in the same second. The lab's three measurements (facts 20 and 21) as a table. `<Figure>` here (below). `<Check item="est-herd-size" />`
10. **Errors feed a herd.** In the lab, a request turned away by the database (`too many clients`) gets a 503 that nobody caches, so the client asks again, and misses again: 99 failed queries on top of 59 in one second (fact 20). The `<Story>` here.
11. **The defences.** **Request coalescing** (a lock): one request fetches, the others wait for its answer. **Serve the stale copy while one request refreshes it** (stale-while-revalidate). **Refresh-ahead**: reload before expiry, by a scheduled job or, per request, with **probabilistic early expiration** (Vattani, Chierichetti and Lowenstein's XFetch: each reader recomputes early with a probability that rises near the expiry; named, from the copied reading). **TTL jitter** against mass expiry. **Warm** a cold cache before traffic, or let it fill behind a lock. Each with its cost.
12. **nginx, for real.** The four lines, and what each one does, measured (fact 20): `proxy_cache_lock on` makes one request fill a page the edge has **no copy of**; nginx's own documentation says "a new cache element" (fact 1), and an **expired** copy is not one: with the lock alone, every expiry still sent 59 or 60 requests. `proxy_cache_use_stale updating` hands out the expired copy while one request updates it, and `proxy_cache_background_update on` makes that update a background request, so no customer waits. With all of them: one request an expiry, no errors. `proxy_cache_lock_timeout` (5 s by default): a request that waits longer goes to the origin itself "however, the response will not be cached" (fact 1); 100 ms against a 300-ms origin let 55 of 60 through (fact 20). `<Check item="mcq-lock-and-expiry" />` and `<Check item="typed-stale-parameter" />`.
13. **The catalog's knobs, said plainly.** The shop's catalog is a small program whose cache-aside, TTL, jitter and invalidation are settings in `/etc/shop/catalog.conf`, as a library's options would be in a real service. That is a stand-in, and the lesson says so in one sentence; everything else in the labs (nginx, Valkey, PostgreSQL, `hey`, `httperf`) is the real software.
14. **Size and memory.** `maxmemory` and what happens at it: Valkey's default policy is `noeviction` (writes refused, fact 8: the package's own `valkey.conf`, tried); a cache uses `allkeys-lru`, which Valkey's page recommends "when you expect a power-law distribution", and its LRU is approximated (fact 7). A limit below what Valkey already uses (1 MB against about 0.9 MB empty) refuses every new key: `OOM command not allowed` in the catalog's journal (fact 24). The other policies in a table, one line each; choosing among them is Module 13's.
15. **The clouds' caches** (facts 12 to 18), side by side in a table with four rows: the managed store (ElastiCache, with MemoryDB as a durable primary database rather than a cache; Azure Managed Redis, with Azure Cache for Redis retiring on 31 March 2027 for Enterprise and 30 September 2028 for Basic, Standard and Premium; Memorystore for Valkey, Redis, Redis Cluster and Memcached); its availability promise (99.99% for ElastiCache Serverless and Multi-AZ and for multi-zone Memorystore for Valkey; Azure's not read); the CDN (CloudFront, Front Door, Cloud CDN); and whether the CDN coalesces a herd (CloudFront for missing and expired objects; Cloud CDN by default; Front Door's page doesn't say). The design point: the stores are where a cache lives; the pattern, the TTL and the miss path are still the architect's. Modules 13 (`csa.data.cache`) and 11 (`csa.cnet.edge`) build on them.

**`<Recap>`:** five bullets, the six-month core of section 1.

**`<Check>` items:** the ten placed inline above; the writer keeps eight, moving `est-ttl-reads-per-key` and `typed-stale-parameter` to the ladder if a part runs long.

**`<Story>`** (after idea 10): **"Facebook's 2.5 hours, 2010"**, `source="https://engineering.fb.com/2010/09/23/uncategorized/more-details-on-today-s-outage/"`, `sourceTitle="More Details on Today's Outage"`, `license="linked, not copied"`. Read as text on 2026-12-13 (fact 10). In our words, at most 200: a configuration value was changed in the database to one that clients read as invalid; every client then deleted its cached copy and asked the database, hundreds of thousands of queries a second; each failed query was itself treated as invalid, so the key was deleted again; the loop kept going after the bad value was fixed; the only way out was to stop all traffic to that database cluster, which meant taking the site down for about two and a half hours. The lesson: a cache's miss path is a load on the database, and errors must not make more misses. (No more detail than the post gives; the writer reads it again.)

**`<Figure>` ideas** (both new; `web/src/figures/` has nothing for caches, checked 2026-12-13):

1. **`cache-layers`** (a drawing): the shop's five machines left to right (office, edge, api with cache beside it, db), the read path, where a hit stops, and each layer's TTL written on it (edge 60 s, catalog 300 s) with the sum "worst stale: 360 s". Pictures ideas 1, 4 and 7.
2. **`stampede`** (to try): requests a second at the database against time, over 20 seconds with a 5-second TTL, with three switches (lock, serve stale while updating, jitter) and two sliders (requests at once, query time). It draws the bursts as the lab measured them: 60 at each expiry with nothing, 60 at the first and 1 after with "updating", 1 each with both. Sums in `stampede.ts` with tests (a burst = min(clients, rate × query time)). Pictures ideas 9 to 12. If the figures batch has room for only one, build this one.

## 5. Verified facts

All read on 2026-12-13 unless marked. Numbers have gaps (2, 6, 26) where facts were merged; references use these numbers. "Read as text": the raw page was fetched with `curl` and searched; the quotation is the page's own.

| # | Claim | Source |
| --- | --- | --- |
| 1 | nginx: `proxy_cache_lock` lets "only one request at a time … populate a new cache element"; the others wait up to `proxy_cache_lock_timeout` (default 5s), after which "the request will be passed to the proxied server, however, the response will not be cached". `proxy_cache_background_update` (1.11.10) updates "an expired cache item, while a stale cached response is returned", and needs stale use to be allowed. `proxy_cache_use_stale`'s `updating` "permits using a stale cached response if it is currently being updated"; the `stale-while-revalidate` and `stale-if-error` extensions are honoured at lower priority. `proxy_cache_valid 5m` with no codes caches 200, 301, 302; a response with `Set-Cookie` is not cached. Footer: "© F5, Inc. All rights reserved." Read as text | https://nginx.org/en/docs/http/ngx_http_proxy_module.html |
| 3 | AWS ElastiCache, "Caching strategies" (Memcached page): lazy loading "loads data into the cache only when necessary"; with a new empty node the application continues "though with increased latency"; data goes stale; write-through means "Data in the cache is never stale", at the cost of "Cache churn"; adding a TTL gives "the advantages of each strategy". Read as text; the Valkey and Redis OSS version of the page was not fetched | https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html |
| 4 | Wikipedia, "Cache stampede": "a type of cascading failure" under very high load, also "dog-piling"; example: 3 s to render at 10 requests a second gives 30 at once; mitigations: locking (including keeping a stale item), external recomputation, probabilistic early expiration (Vattani, Chierichetti, Lowenstein, VLDB 2015); about 750 words of prose and two pseudocode blocks; CC BY-SA 4.0. Read as text (`action=raw`) | https://en.wikipedia.org/wiki/Cache_stampede |
| 5 | Microsoft, "Cache-Aside pattern" (ms.date 2025-09-11): on update, write the store "and then invalidates the corresponding item in the cache"; "Update the data store before removing the item from the cache" and why; too short an expiry makes applications "continually retrieve data"; "Most caches adopt a least-recently-used policy"; priming. Read as text. **Licence not confirmed:** its GitHub repository answered 404 to `gh api` today; link only | https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside |
| 7 | Valkey, "Key eviction": `maxmemory 0` means no limit on 64-bit; eight policies (`noeviction`, `allkeys-lru`, `allkeys-lfu`, `volatile-lru`, `volatile-lfu`, `allkeys-random`, `volatile-random`, `volatile-ttl`); LRU and LFU are "approximated randomized algorithms"; "Use the allkeys-lru policy when you expect a power-law distribution … a good pick if you are unsure." No licence stated; link only. Read as text | https://valkey.io/topics/lru-cache/ |
| 8 | Ubuntu 24.04's `valkey-server` 7.2.14+dfsg1-0ubuntu0.1 ships `/etc/valkey/valkey.conf` with `# maxmemory-policy noeviction` (the default, commented). Tried. | prototype |
| 9 | RFC 5861 (Informational, May 2010): "the stale-while-revalidate Cache-Control extension indicates that caches MAY serve the response in which it appears after it becomes stale, up to the indicated number of seconds"; also `stale-if-error`. Read as text. | https://www.rfc-editor.org/rfc/rfc5861.txt |
| 10 | Facebook, 23 September 2010, Robert Johnson, "More Details on Today's Outage": about 2.5 hours down; a changed configuration value "was interpreted as invalid", so "every single client" tried to fix it from a database cluster "quickly overwhelmed by hundreds of thousands of queries a second"; each failed query was taken as invalid and the cache key deleted again, a feedback loop; "we had to stop all traffic to this database cluster, which meant turning off the site". Read as text | https://engineering.fb.com/2010/09/23/uncategorized/more-details-on-today-s-outage/ |
| 11 | "Scaling Memcache at Facebook" (Nishtala et al., NSDI 2013) introduces **leases** against stale sets and thundering herds. **Downloaded (379 KB PDF), not read**: the writer reads section 3.2.1 before using it; it is an optional resource only. | https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf |
| 12 | Azure Cache for Redis retirement FAQ: Basic, Standard and Premium "will be retired on September 30, 2028", disabled from October 1, 2028; Enterprise and Enterprise Flash "will be retired on March 31, 2027"; Azure Managed Redis "uses the Redis Enterprise software", is clustered by default; ms.date 2025-10-02. Read as text. | https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/retirement-faq |
| 13 | Azure Managed Redis overview: tiers Memory Optimized (8:1 memory to vCPU), Balanced (4:1), Compute Optimized (2:1), Flash Optimized (moves less-used data to NVMe); names cache-aside; ms.date 2026-11-09. Read as text. | https://learn.microsoft.com/en-us/azure/redis/overview |
| 14 | Azure Managed Redis's SLA percentage: **not read.** The overview's table says only "Service Level Agreement (SLA): Yes" for every tier; Microsoft's SLA page loads its text by script and the fetched HTML has no "Redis" in it. The writer reads it in a browser or leaves the cell out. | https://www.microsoft.com/licensing/docs/view/Service-Level-Agreements-SLA-for-Online-Services |
| 15 | ElastiCache SLA (last updated October 16, 2024): five commitments; Serverless and Multi-AZ at 99.99% Monthly Uptime Percentage; Cross-AZ and previous-generation Multi-AZ at 99.9%; Single-AZ at 99.5%. Read as text. | https://aws.amazon.com/elasticache/sla/ |
| 16 | Amazon MemoryDB "is a durable, in-memory database service", "stores data durably across multiple Availability Zones (AZs) using a Multi-AZ transactional log", "can be used as a high-performance primary database". Read as text. | https://docs.aws.amazon.com/memorydb/latest/devguide/what-is-memorydb.html |
| 17 | Memorystore: products for Valkey, Redis, Redis Cluster and Memcached; Memorystore for Valkey supports Cluster Mode Enabled and Disabled and Valkey 7.2, 8.0, 9.0 and 9.1 (last updated 2026-12-03); SLA: Multi-Zone Memorystore for Valkey with HA at ≥99.99% (Stockholm ≥99.95%), Single-Zone with HA ≥99.9%. Google's docs pages: "licensed under the Creative Commons Attribution 4.0 License". Read as text. | https://cloud.google.com/memorystore/docs/valkey/product-overview ; https://cloud.google.com/memorystore/docs ; https://cloud.google.com/memorystore/sla |
| 18 | CloudFront collapses requests with one cache key when "the object isn't in the cache or the cached object is expired" ("request collapsing"; collapsed ones are logged as `Hit`). Cloud CDN: "Request collapsing (also called coalescing)", one origin request per edge node, "enabled by default". Azure Front Door's caching page (ms.date 2025-09-25) mentions neither; it revalidates with `Last-Modified` only. Read as text | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RequestAndResponseBehaviorCustomOrigin.html ; https://cloud.google.com/cdn/docs/caching ; https://learn.microsoft.com/en-us/azure/frontdoor/front-door-caching |
| 19 | The formulas, derived (weighted mean; rate × miss share; rate × refill time; sum of TTLs; period ÷ TTL; keys ÷ (TTL × jitter share)) and worked: 0.9 × 1 + 0.1 × 40 = 4.9 ms; 3,000 × 0.06 = 180; 400 × 0.25 = 100; 60 + 300 = 360 s; 3,600 ÷ 30 = 120; 20,000 ÷ 300 = 66.7 | derived here |
| 20 | **Tried: the edge herd, eight configurations** (`try/edge-variant.sh`): nginx caching `/product/N` 5 s before the catalog (its cache off), PostgreSQL `max_connections = 60`, each query 300 ms, `hey -z 13s -c 60` at one product, origin queries per second from the catalog's journal. Cold start, then each expiry: no defence 57, 59, 58 (223 refused, 223 answers of 503); lock alone **1, 59, 60**; background update alone as none; lock + `use_stale error timeout` + background 1, 60, 58; `updating` alone 56, 1, 1; `updating` + background 58, 1; **lock + `updating` + background 1, 1, 1, no errors**; lock with `proxy_cache_lock_timeout 100ms` 5 + 55 at the cold start, then 1. A cold product with the lock (`hey -n 60 -c 60`): one query, the other 59 answered after about 0.5 s. With no defence, `db-watch` showed 115 to 121 queries in the burst's second, and an uncached 503 sent the same client back at once (99 refused against 59 served in one second). | `prototypes/try/edge-variant.sh` |
| 21 | **Tried: mass expiry.** TTL 15 s, `shop-admin warm` (10,000 products), `app-load` at 200 a second through the expiry, `db-watch` beside it. Jitter 0: a burst (18, **319**, 141 queries a second; the 319 is partly late statistics), then about 85 a second for 9 s; up to 35 connections; 23 errors. Jitter 50%: a ramp peaking at 131; at most 21 connections; no errors. | prototype |
| 22 | **Tried: cache-aside basics.** `X-Catalog-Cache: miss` then `hit`; `TTL product:42` = 60; with `ON_WRITE=none` a price changed by `shop-admin price 42 99.99` left `159.99` in the answers, and the journal said `write product=42 price=99.99 on_write=none`. A miss over 300 ms (the query's sleep); a hit about 1.6 ms (`curl -w`, one sample). nginx 1.24.0 (the network base's) has every directive in fact 1. | prototype |
| 23 | **Tried: memory and hit ratio.** A product is about 1 KB in Valkey (10,000 after a warm-up: 9.66 MB; empty: about 0.9 MB). The app's first 4,000 requests on a cold cache: 75% hits, 56 answers of 5xx (connections ran out); the next 2,000: 99.5%. With `maxmemory 1500kb` and `allkeys-lru`: 106 then 229 evictions and still 89.5 to 91.9% hits, since 80% of requests go to 200 products. | prototype |
| 24 | **Tried: `maxmemory 1mb`** (below an empty Valkey's 0.9 MB): `used_memory_human:1.21M`, 0 hits in 1,041, the catalog's journal full of `cache-error product=N OOM command not allowed when used memory > 'maxmemory'.`; 120 to 321 queries a second at 200 requests, up to 43 connections, 17 answers of 5xx, a mean of 2.5 s. | `captured/debug-symptoms.txt` |
| 25 | **Tried: PostgreSQL keeps connections back for a superuser** (`superuser_reserved_connections`, default 3): the first `db-watch`, signed in as the catalog's role, itself failed during a herd and printed nonsense; signed in as `postgres` it always answered. Recorded for the base (section 10). | prototype |

**Latency numbers.** This topic states every latency in its prompts and never asks the learner to know one; the ladder and the choice between the published tables are topic 51's (its section 5). The lesson quotes only the lab's own measurements (facts 20 to 23).

## 6. Resources

| # | Title | URL | Type | Licence (read on the page) | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Cache stampede" (Wikipedia), whole article | https://en.wikipedia.org/wiki/Cache_stampede | reading | CC BY-SA 4.0. **Copied** with `tools/import_reading.py` (`en.wikipedia.org` is already in its `SITES`); `license_url` https://creativecommons.org/licenses/by-sa/4.0/ | 6 (about 750 words) | stop-the-stampede | 2026-12-13 |
| 1 | "Cache-Aside pattern" (Azure Architecture Center), optional | https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside | reading | Microsoft Learn; the repository's licence could not be read today (fact 5). Linked | 8 | choose-a-pattern, ttl-and-invalidation | 2026-12-13 |
| 2 | "Caching strategies" (Amazon ElastiCache), optional | https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html | reading | © Amazon. Linked | 6 | choose-a-pattern | 2026-12-13 |
| 3 | nginx `ngx_http_proxy_module`: `proxy_cache_lock`, `proxy_cache_use_stale`, `proxy_cache_background_update`, `proxy_cache_valid`, reference, optional | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | reference | "© F5, Inc. All rights reserved." Linked | 4 | stop-the-stampede | 2026-12-13 |
| 4 | "Key eviction" (Valkey), optional | https://valkey.io/topics/lru-cache/ | reading | none stated on the page. Linked | 6 | read-the-cache | 2026-12-13 |
| 5 | "Scaling Memcache at Facebook" (NSDI 2013), section 3.2.1 "Leases", optional, for the curious | https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf | paper | USENIX open access; the paper's own licence not read. Linked | 10 | stop-the-stampede | downloaded, not read |

No video is assigned; none was opened. Books (Kleppmann's *Designing Data-Intensive Applications*, the Google SRE book, whose CC BY-NC-ND licence forbids derivatives and so any copied part) are not needed by any item; the lesson may name the SRE book's "Addressing Cascading Failures" chapter in one line, linked.

## 7. Practice ladder

Network labs on the module's base: `FROM lab-base-ds` (section 10) with `lab: { init: systemd, restart_trial: true }`. One topology for all five labs (fact 22's prototype, `prototypes/shop/topology`): `office` 10.0.5.2, `edge` 10.0.5.10 (nginx, `www.shop.internal`), `api` 10.0.5.20 (the catalog, port 8000, `catalog@api`), `cache` 10.0.5.30 (Valkey, `valkey@cache`), `db` 10.0.5.40 (PostgreSQL, `postgres@db`), on one lan. Each lab's story differs only in the three files the learner works on: the edge's `/etc/nginx/sites-enabled/default`, the catalog's `/etc/shop/catalog.conf`, the cache's `/etc/valkey/valkey.conf` (the prototype picks them with `ARG STORY`). Helpers on the lab machine: `db-watch [SECONDS]`, `app-load RATE SECONDS` (the mobile app's traffic straight to the API, `httperf` over a fixed mix: 80% of requests to 200 products, 2,120 products in 10,000 requests), `shop-admin price ID PRICE`, `shop-admin warm`. **Lab scale, said in every prompt:** the edge's 5 s stands for 5 minutes; the catalog's 60 to 90 s for an hour; 200 requests a second for a sale's thousands.

### 7.1 `example-follow-a-read` (worked example), 25 minutes, skills `read-the-cache`, `ttl-and-invalidation`, `hit-ratio-math`

Story `example` (catalog `CACHE=on`, `TTL=60`, `ON_WRITE=none`; the edge passes everything on). Steps: (1) a miss then a hit at the API (`curl -D -`, `X-Catalog-Cache`, `-w '%{time_total}'`: about 0.3 s against 0.002 s); (2) `valkey-cli GET` and `TTL` on the key; (3) the catalog's journal shows one `db product=42`; (4) `CONFIG RESETSTAT`, `app-load 200 10` twice, the hit ratio from `INFO stats` each time (the second is higher: a warm cache), saved to `~/hit-ratio.txt`, with `db-watch 12` in a second shell; (5) `shop-admin price 42 99.99`: the old price stays for the key's `TTL`; (6) `ON_WRITE=delete` in `catalog.conf`, restart, change the price again: fresh. Checks: `invalidates-on-write`, `setting-saved` (the catalog's newest start line matches the file), `ratio-saved` (a number from 90 to 100). Wrong fix: `not-restarted.sh`; `ON_WRITE=update` passes, and the page says why both work. **Mechanics tried** (facts 22, 23); contract not run.

### 7.2 Recall on hit-ratio arithmetic (calculation skill, five estimates)

| Id | Type | Skill | The idea, the answer | Mistakes (value: why) | Variants (numbers, answer) |
| --- | --- | --- | --- | --- | --- |
| `est-effective-latency` | estimate, ms, within 5% | hit-ratio-math | The catalog answers a hit in 1 ms and a miss (cache, then database, then cache) in 40 ms; 90% hits. Mean response time? `hit * hr / 100 + miss * (100 - hr) / 100` = **4.9** | 4 (the misses' share only); 36.1 (the shares swapped); 20.5 (the plain average of the two times) | b: 95%, 0.5 ms, 60 ms → 3.475; c: 80%, 2 ms, 25 ms → 6.6 |
| `est-db-reads-saved` | estimate, queries a second, exactly | hit-ratio-math | 3,000 product reads a second, 94% hits: queries a second on the database? `rate * (100 - hr) / 100` = **180** | 2820 (the hits); 3000 (as if nothing were cached) | b: 5,000 at 98% → 100; c: 1,200 at 90% → 120 |
| `est-95-to-99` | estimate, times, exactly | hit-ratio-math | The hit ratio goes from 95% to 99%. By what factor do database reads fall? `(100 - a) / (100 - b)` = **5** | 1.04 (99 ÷ 95: the hits' ratio); 4 (the percentage points) | b: 90% to 99% → 10; c: 96% to 99% → 4 (the "4 points" mistake of c is then 3) |
| `est-hit-ratio-from-info` | estimate, %, within 0.1 | hit-ratio-math | `keyspace_hits:45600`, `keyspace_misses:2400`: the hit ratio? `hits * 100 / (hits + misses)` = **95** | 94.7 (100 − misses ÷ hits × 100); 5 (the miss ratio) | b: 18,800 and 1,200 → 94; c: 97,000 and 3,000 → 97 |
| `est-working-set-memory` | estimate, MB, within 10% | hit-ratio-math | 40,000 products are viewed in a day; each takes 1.5 KB in the cache (1 KB = 1,000 bytes, 1 MB = 1,000 KB). Memory to hold the day's working set? `n * kb / 1000` = **60** | 60000 (KB, not MB); 0.06 (GB) | b: 250,000 at 2 KB → 500; c: 8,000 at 3 KB → 24 |
| `info-hit-ratio` | predict_shell | read-the-cache | A captured `stats.txt` (the prototype's `INFO stats` from the warm run of fact 23, `keyspace_hits:1989`, `keyspace_misses:11`, carriage returns removed; the writer captures the whole section again from the built lab) and `awk -F: '/^keyspace_hits/ {h = $2} /^keyspace_misses/ {m = $2} END {printf "%.1f\n", 100 * h / (h + m)}' stats.txt` → **99.5** | | pinned in Git Bash and mawk |
| `typed-info-section` | typed, text | read-the-cache | "Which section of Valkey's `INFO` holds `keyspace_hits`?" → `stats` | `memory` ("holds used and maximum memory"); `keyspace` ("lists keys a database, not hits") | |

### 7.3 Recall on patterns

Every multiple-choice item follows content/README.md's length rules; the writer writes each choice in full, in one shape, and measures before anything else.

| Id | Type | Skill | Scenario and right answer | Distractor ideas |
| --- | --- | --- | --- | --- |
| `mcq-pick-a-pattern` | mcq | choose-a-pattern | Product pages, read 500 times for each change, where a few seconds of staleness is fine: cache-aside with delete on write. | write-behind (risks the price itself); write-through for every product (fills the cache with what nobody reads); no cache, read replicas only (topic 56: right for some, but it isn't a cache pattern) |
| `mcq-write-behind-risk` | mcq | choose-a-pattern | A view counter is written to the cache and flushed to the database every minute. The cache node dies: the last minute's views are lost, and that is acceptable for a counter, never for an order. | the database is now stale for a TTL; the views are counted twice; the next read is slower but nothing is lost (that is cache-aside's loss) |
| `mcq-read-through-which` | mcq | choose-a-pattern | Which of the shop's caches is read-through? The edge: customers ask only it, and it fetches what it lacks. | the catalog on Valkey (that is cache-aside: the catalog asks the database itself); both; neither |
| `mcq-memorydb` | mcq | choose-a-pattern | A team wants Valkey's speed and no separate database for its sessions, and can't lose a write: MemoryDB (durable across zones) rather than ElastiCache. | ElastiCache with a TTL; ElastiCache with write-behind; a CDN |
| `typed-cache-aside` | typed, text | choose-a-pattern | "The pattern in which the application looks in the cache, reads the database on a miss, then stores the answer." → `cache-aside`, `lazy loading` | `read-through` ("the cache would fetch it itself"); `write-through` |
| `mcq-azure-redis-now` | mcq | choose-a-pattern | Choosing Azure's managed Redis for a new system in 2027: Azure Managed Redis, because Azure Cache for Redis's tiers retire (Enterprise 31 March 2027; Basic, Standard and Premium 30 September 2028). | Azure Cache for Redis Premium; Memorystore; Front Door |
| `mcq-cdn-collapse` | mcq | stop-the-stampede | Which edge needs a second setting before it protects an expired copy from a herd? nginx (its lock covers only a page it has no copy of); CloudFront collapses for missing and expired objects; Cloud CDN coalesces by default. | CloudFront; Cloud CDN; none of them |

### 7.4 Recall on TTLs and invalidation (calculation skill, four estimates)

| Id | Type | Skill | The idea, the answer | Mistakes | Variants |
| --- | --- | --- | --- | --- | --- |
| `est-worst-stale-layers` | estimate, s, exactly | ttl-and-invalidation | The edge keeps a page 60 s; the catalog keeps the product 300 s and does nothing on a write. Longest a customer can see an old price? `edge + inner` = **360** | 300 (the inner cache only); 60 (as if the catalog were invalidated) | b: 120 and 600 → 720; c: 30 and 90 → 120 |
| `est-worst-stale-swr` | estimate, s, exactly | ttl-and-invalidation | The catalog deletes its copy on every write. The edge keeps pages 60 s and may serve an expired copy for up to 30 s more while it refreshes. Longest stale? `edge + swr` = **90** | 60 (forgets the stale window); 30 | b: 300 and 60 → 360; c: 10 and 5 → 15 |
| `est-ttl-reads-per-key` | estimate, reads an hour, exactly | ttl-and-invalidation | One product is read 50 times a second; its TTL is 30 s and the cache lets one request refill it. Database reads an hour for it? `3600 / ttl` = **120** | 180000 (every read); 1 | b: TTL 120 → 30; c: TTL 10 → 360 |
| `est-ttl-from-limits` | estimate, s, exactly | ttl-and-invalidation | The database team allows each popular product to be read from the database at most 4 times an hour, and the cache refills a key once an expiry. The shortest TTL that keeps to it, in seconds? `3600 / reads` = **900**. The explanation adds: any TTL from 900 s up to the staleness the business accepts will do. | 4 ("reads, not seconds"); 14400 (3,600 × 4) | b: 6 reads → 600; c: 12 reads → 300 |
| `mcq-delete-or-update` | mcq | ttl-and-invalidation | Why delete the copy on a write rather than write the new value into it? Two writers can update the copy in the other order and leave the older value there until the TTL; a deleted key is reloaded from the database. | deleting is faster; an update can't carry a TTL; Valkey can't overwrite a key that is being read |
| `mcq-order-of-steps` | mcq | ttl-and-invalidation | Delete the cached copy, then update the database: what can go wrong? A read between the two loads the old value and caches it for a whole TTL (Microsoft's page, fact 5). | nothing: the order doesn't matter; the update is lost; the next read fails |
| `mcq-replica-as-cache` | mcq, review-only | ttl-and-invalidation | A read replica and a cache both serve stale data. Which one goes stale by an amount you set yourself? The cache (its TTL); the replica's staleness is its lag (topic 56). | the replica; both are set by you; neither is ever stale |

### 7.5 Recall on the stampede (three estimates)

| Id | Type | Skill | The idea, the answer | Mistakes | Variants |
| --- | --- | --- | --- | --- | --- |
| `est-herd-size` | estimate, queries at once, within 10% | stop-the-stampede | A page is asked for 400 times a second; refilling it takes 250 ms; no defence. Queries at once on the database when it expires? `rate * ms / 1000` = **100** | 400 (a whole second's requests); 1600 (divided by the time) | b: 1,200 a second, 150 ms → 180; c: 60 a second, 2,000 ms → 120 |
| `est-jitter-spread` | estimate, keys a second, within 5% | stop-the-stampede | 20,000 keys loaded at 03:00 with a TTL of 600 s and up to 50% jitter. Keys expiring a second, on average, from 03:10? `keys / (ttl * jitter / 100)` = **66.7** | 20000 (no jitter: all in one second); 33.3 (spread over the whole TTL) | b: 12,000 keys, 300 s, 20% → 200; c: 50,000 keys, 900 s, 10% → 555.6 |
| `est-cold-start` | estimate, queries at once, within 10%, review-only | stop-the-stampede | After a cache node is replaced, 2,000 requests a second all miss; each miss holds a database connection 200 ms; `max_connections` is 100. How many over the limit? `rate * ms / 1000 - max` = **300** | 400 (forgets the limit); 1900 | b: 600 a second, 300 ms, 100 → 80; c: 5,000, 50 ms, 200 → 50 |
| `mcq-lock-and-expiry` | mcq | stop-the-stampede | `proxy_cache_lock on` is set, yet every expiry sends 60 requests to the API. Why? The lock covers only a page the edge has no copy of; an expired copy needs `proxy_cache_use_stale updating`. | the lock's 5-second timeout is too short; the lock works only with `proxy_cache_background_update`; the lock is per worker process |
| `typed-stale-parameter` | typed, text | stop-the-stampede | "Which parameter of `proxy_cache_use_stale` lets nginx hand out an expired copy while one request refreshes it?" → `updating` | `error` ("only when the origin fails"); `timeout` |
| `typed-lock-directive` | typed, command, review-only | stop-the-stampede | "The nginx directive that lets one request at a time fill a page the cache has no copy of." → `proxy_cache_lock on`, `proxy_cache_lock` | `proxy_cache_lock_timeout` ("how long the others wait") |
| `mcq-errors-feed-herd` | mcq | stop-the-stampede | In the lab, refused queries made the herd bigger. Why? A 503 is not cached, so the same customers ask again at once and miss again (Facebook's 2010 loop on a small scale). | 503s are cached for 5 s; the database retries by itself; nginx doubles every request |
| `mcq-which-herd` | mcq | stop-the-stampede | A burst every night at 03:10, ten minutes after a warm-up, lasting a few seconds: a mass expiry; the cure is jitter. | a hot key expiring (that would repeat every TTL); a cold cache (that is at 03:00); a retry storm (topic 62) |
| `ttl-buckets` | predict_shell | stop-the-stampede | A file of 12 TTLs (constructed) and `sort -n ttls.txt \| uniq -c \| sort -rn \| head -1`: prints the largest group and its TTL (`5 60`): the second in which the most keys expire. | | pinned in Git Bash and mawk |

### 7.6 `fill-stop-the-herd` (fill-in), 25 minutes, skills `stop-the-stampede`, `read-the-cache`

Story `fill`: the catalog's own cache is off (`CACHE=off`), so a herd at the edge goes straight to the database and `db-watch` shows it. The edge's site file is the solution's with four gaps:

```nginx
    location /product/ {
        proxy_pass http://10.0.5.20:8000;
        proxy_cache shop;
        proxy_cache_valid 200 ...;
        proxy_cache_lock ...;
        proxy_cache_use_stale ...;
        proxy_cache_background_update ...;
        add_header X-Cache-Status $upstream_cache_status always;
    }
```

The prompt says in plain words what each gap is for and how to see the herd first (`db-watch 20` beside `on office hey -z 15s -c 60 http://www.shop.internal/product/7`). Checks: the build's four edge checks, `no-gaps-left` (no `...`, and `nginx -t` passes) and `scenery-intact`. Wrong fixes: `lock-only.sh`, `stale-only.sh`, `error-not-updating.sh`, `not-reloaded.sh`. **Every mechanic tried** (fact 20); the contract is the build's edge half, which ran.

### 7.7 `write-after-the-warm-up` (write), 20 minutes, skills `ttl-and-invalidation`, `stop-the-stampede`

Story `write`: after `shop-admin warm` the database has a burst when everything expires at once. The learner writes `catalog.conf` from a policy (lab-scaled): at most 150 s stale, each product read from the database at most once in 120 s, no second with more than a twentieth of the products expiring: TTL 120 with jitter 25, or anything spreading 120 to 150 s over 20 s or more. Checks: `expiries-spread` with these numbers, `catalog-restarted`, `cache-on`. Wrong fixes: `no-jitter.sh`, `jitter-too-small.sh` (10%: about 8% a second), `ttl-150-jitter-20.sh` (to 180 s), `not-restarted.sh`. Contract not run; its main check is the build's, which ran.

### 7.8 Ladder order for `topic.yaml`

`example-follow-a-read`, `est-db-reads-saved`, `est-effective-latency`, `est-95-to-99`, `info-hit-ratio`, `est-hit-ratio-from-info`, `typed-info-section`, `est-working-set-memory`, `mcq-pick-a-pattern`, `typed-cache-aside`, `mcq-read-through-which`, `mcq-write-behind-risk`, `mcq-delete-or-update`, `mcq-order-of-steps`, `est-worst-stale-layers`, `est-worst-stale-swr`, `est-ttl-reads-per-key`, `est-ttl-from-limits`, `est-herd-size`, `mcq-errors-feed-herd`, `mcq-lock-and-expiry`, `typed-stale-parameter`, `fill-stop-the-herd`, `mcq-which-herd`, `est-jitter-spread`, `ttl-buckets`, `write-after-the-warm-up`, `mcq-cdn-collapse`, `mcq-memorydb`, `mcq-azure-redis-now`. That is 28 quick items (about 42 minutes), a worked example, a fill-in and a write. Review-only: `mcq-replica-as-cache`, `est-cold-start`, `typed-lock-directive`. Multiple choice: 11 in the ladder, 1 review-only; typed: 4; estimates: 12 (each with two variants, 24 sets); predict_shell: 2.

**Practised before proven:** every skill has at least four ladder items and a lab before a proof asks for it. **Gap:** no practice item sets `maxmemory`, which the debug needs; add `mcq-oom-in-the-journal` to the ladder (the catalog's journal says `OOM command not allowed`; right: the limit is below what Valkey already uses; distractors: the machine's RAM is full; the key is too big; the policy is `allkeys-lru`).

## 8. Proofs

### 8.1 Build: `build-ready-for-the-sale` (systemd network lab), 50 minutes, skills `stop-the-stampede`, `ttl-and-invalidation`, `hit-ratio-math`, `choose-a-pattern`

**Story and prompt** (what must be true, never the directive or the setting's value beyond the policy's numbers). Friday's sale. Customers reach `www.shop.internal` (the edge, nginx, passing everything to the catalog); the mobile app calls the catalog directly at `api.shop.internal:8000`; the catalog has a cache machine it doesn't use yet, and its settings file lists what it can do (the file's own comments: `CACHE`, `TTL`, `TTL_JITTER`, `ON_WRITE`). The database (`db`) can take about 15 queries a second for the catalog, and has 60 connections. The policy, lab-scaled:

1. Product pages (`/product/N`) are answered by the edge from its own copy, kept 5 seconds (the lab's stand-in for 5 minutes). A customer's own pages, such as `/account`, are never kept.
2. When a page's copy runs out while many customers are asking, or many customers ask at once for a page the edge has no copy of, at most 2 requests reach the catalog.
3. The app's traffic (`app-load 200 10`) puts fewer than 15 queries a second on the database once the catalog has been running a few seconds.
4. A price change (`shop-admin price`) shows in the catalog's answers within 2 seconds, and to customers through the edge within 8.
5. After the nightly warm-up (`shop-admin warm`), every product stays in the cache machine at least 60 and at most 90 seconds, and no single second sees more than a tenth of them expire.
6. Don't change the programs or the database; everything lasts a restart of the lab.

**Checks** (`prototypes/shop/build/checks.yaml`; each picks its own product from 9000 to 9999, never twice):

| Id | What it does | The shortcut it refuses |
| --- | --- | --- |
| `edge-keeps-copies` | edge request at 0 s, again at 3 s: the catalog's own counter (`/admin/stats?id=N`, scenery) rose by 1; again at 6.5 s and 7.5 s: it rose again | an edge kept an hour (dodges every herd and fails freshness); no edge cache |
| `account-never-kept` | `/account` with two random cookies; the second answer names the second | caching everything with `proxy_ignore_headers` to look fast |
| `one-fetch-when-a-copy-runs-out` | one request, wait 6.5 s, `hey -n 240 -c 60`; the counter rose by at most 2 | the lock alone (fact 20: 59 to 60) |
| `one-fetch-when-cold` | `hey -n 240 -c 60` at a product never asked; at most 2 | serve-stale alone (fact 20: 56 to 58) |
| `app-traffic-within-budget` | `app-load 200 10` to warm, `app-load 200 10` measured; database queries (catalog's counter) ÷ 10 < 15 | the edge alone; settings edited but the catalog not restarted; a TTL cut to seconds |
| `price-change-shows` | warms the product at both layers, changes its price at random, polls the catalog for 2 s and the edge for 8 s | no invalidation with a long TTL; an edge kept too long |
| `expiries-spread` | `shop-admin warm`, then one `EVAL` returns all 10,000 TTLs: at least 9,000 keys, min ≥ 58, max ≤ 90, the fullest second ≤ 10% | no jitter; too little; a TTL outside the window |
| `scenery-intact` | `netlab intact` over the catalog, the helpers and the topology | editing the catalog to cache harder, or a helper to report less |

**Solution** (`prototypes/shop/build/solution.sh`): the edge file with `proxy_cache_path`, `proxy_cache shop`, `proxy_cache_valid 200 5s`, `proxy_cache_lock on`, `proxy_cache_use_stale updating`, `proxy_cache_background_update on` in `location /product/` only; `systemctl reload nginx@edge`; `catalog.conf`: `CACHE=on`, `TTL=60`, `TTL_JITTER=50`, `ON_WRITE=delete`; `systemctl restart catalog@api`. `ON_WRITE=update` passes too, and the explanation after a pass says why delete is still the default.

**Wrong fixes** (eight, each refusing a different shortcut): `lock-only.sh`, `stale-only.sh`, `cache-everything.sh` (server-level cache, `proxy_cache_valid any`, `proxy_ignore_headers Cache-Control Set-Cookie`), `edge-for-an-hour.sh` (`1h` with the lock), `no-invalidation.sh` (`ON_WRITE=none`, TTL 60), `short-ttl-instead.sh` (TTL 2, no invalidation: fresh but expensive and unspread), `no-jitter.sh`, `catalog-not-restarted.sh`. **Drop first if CI time is short:** `catalog-not-restarted.sh` (the restart trial and the budget check cover a running/file mismatch), then `short-ttl-instead.sh`.

**Tried: the whole contract holds** (`captured/contract-build.txt`, 2026-12-13, 602 s): the pristine lab fails five checks (188 queries a second; 240 requests at each herd; all 10,000 keys in one second); the solution passes, and again after `docker restart`; each of the eight wrong fixes fails for its own reason (`lock-only` 60 at an expiry, `stale-only` 68 when cold, `short-ttl-instead` 89 queries a second and TTLs of 2 s, `catalog-not-restarted` 166 a second, and so on). A first run failed the reference on the budget (20 a second): it warmed with half the traffic it measured, since `httperf` reads its list from the top each run; the check now warms with the same 10 s (`captured/contract-build-run1-warmup-too-short.txt`). Two findings: count at scenery the learner doesn't configure (the catalog's counter), never at the learner's nginx log; and `pick` never reuses a product, because the edge's copies survive the restart trial on disk.

### 8.2 Debug: `debug-the-sale-hangover` (systemd network lab), 45 minutes, skills `read-the-cache`, `stop-the-stampede`, `ttl-and-invalidation`

**Prompt** (purpose, symptoms, count, rules; never what or where). Every part described: the edge (nginx, keeps product pages 5 s, `X-Cache-Status` on its answers, `journalctl -u nginx@edge`), the catalog (`catalog@api`, settings in `/etc/shop/catalog.conf`, its journal says each database query and each cache error), the cache machine (Valkey, `/etc/valkey/valkey.conf`, `valkey-cli` on it), the database (`db-watch`), and the helpers. Since the sale:

- the database is as busy under the app's traffic as before the cache machine was bought, and the app's answers are slow (`app-load 200 10` beside `db-watch 12`);
- a price change took more than ten minutes to reach customers;
- several times a minute the edge sends a burst of requests for a popular product to the catalog, although "only one request at a time fetches a page" (the file's own comment).

There are three faults; fixing one can change what you see. Rules: the catalog keeps products at least 5 minutes in the cache machine (the database team's request); Valkey may use at most 32 MB on that machine; the edge keeps product pages 5 s; don't change the programs or the database; fixes last a restart of the lab.

**Faults** (`prototypes/shop/stories/debug/`): (1) `maxmemory 1mb` (copied from a test machine): every new key refused, `OOM command not allowed` in the catalog's journal, 0 hits (fact 24); (2) `TTL=600`, `ON_WRITE=none` (the TTL was raised to spare the database and nothing invalidates); (3) `proxy_cache_lock on` with `proxy_cache_use_stale error timeout http_500 http_502 http_503` and `proxy_cache_background_update on`: everything but `updating`.

**Checks** (`prototypes/shop/debug/checks.yaml`): `app-traffic-within-budget`, `cache-memory-capped` (live `CONFIG GET maxmemory` > 0, ≤ 32 MB, and equal to the file's value converted from its unit), `catalog-ttl-kept` (a fresh product read at the API has `TTL` ≥ 295), `price-change-shows`, `one-fetch-when-a-copy-runs-out`, `one-fetch-when-cold`, `edge-keeps-copies`, `account-never-kept`, `scenery-intact`.

**Solution**: `maxmemory 16mb` and a restart of `valkey@cache`; `ON_WRITE=delete` and a restart of `catalog@api`; `updating` added and a reload of `nginx@edge`.

**Wrong fixes** (eight): `memory-unlimited.sh` (`maxmemory 0`), `memory-live-only.sh` (`CONFIG SET maxmemory 16mb`, file unchanged), `ttl-cut.sh` (TTL 5, no invalidation: fresh prices, the database team's rule broken), `lock-timeout-raised.sh` (`proxy_cache_lock_timeout 30s`: the plausible wrong theory), `edge-cache-off.sh` (no herd at the edge because no edge cache: the catalog gets 240), `memory-left.sh`, `stale-left.sh`, `herd-left.sh` (each fixes two of three). **Drop first:** `memory-unlimited.sh` (32 MB cap and the file check overlap), then `herd-left.sh` (`lock-timeout-raised.sh` fails the same check).

**Tried: the whole contract holds** (`captured/contract-debug.txt`, 555 s): the pristine lab fails three checks (171 queries a second, `TTL` −2, 65 requests at an expiry; `price-change-shows` passes, because fault 1 keeps every key out of the cache and so hides fault 2, which is why the prompt says fixing one can change what you see); the solution passes, and again after `docker restart`; each wrong fix fails for its own reason (`lock-timeout-raised` and `herd-left` 60 at an expiry, `memory-live-only` "not the one in its file", `edge-cache-off` 240, `stale-left` the old price after 2 s).

### 8.3 Explain

**Prompt.** "The shop's catalog is getting slow and its database is near its limit. Explain to the team, in your own words: which caching pattern you would put in front of the database and why, and what each of two other patterns would cost here; how you would choose the TTL, what invalidating on a write changes, and how stale a customer's price can be with an edge cache in front; what a cache stampede is, the three ways one starts, and how you would prevent each, saying what each defence costs; and how you would tell from the cache's own numbers whether it is working. Name each cloud's managed cache and say one way their CDNs differ."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `pattern` | yes | cache-aside (or read-through at the edge) for a read-heavy catalogue; write-through costs every write and fills the cache with what nobody reads; write-behind loses writes when the cache dies; hit ratio and database reads given as a sum |
| `ttl-invalidation` | yes | the TTL bounds staleness and costs one database read an expiry per key; delete (or update) on write, database first; two layers add their TTLs unless the inner one is invalidated |
| `stampede` | yes | many requests missing one key at once, each a query; hot key expiring, cold cache, mass expiry; coalescing or a lock, serve stale while one request refreshes, jitter, warm-up or refresh-ahead; errors must not make more misses |
| `measure` | yes | hits, misses, the hit ratio, evictions and memory against the limit, the database's queries a second |
| `clouds` | no | ElastiCache (or MemoryDB as a durable store), Azure Managed Redis (Azure Cache for Redis retiring), Memorystore; CloudFront and Cloud CDN collapse requests for an object they're fetching, where an nginx edge needs its lock and `updating` |

## 9. Review pool

At least two per skill, mostly produced answers.

- choose-a-pattern: `typed-cache-aside`, `mcq-write-behind-risk`, `mcq-read-through-which`, `mcq-memorydb`.
- hit-ratio-math: `est-95-to-99`, `est-hit-ratio-from-info`, `est-working-set-memory`, `est-effective-latency` (variants).
- ttl-and-invalidation: `est-worst-stale-layers`, `est-ttl-from-limits`, `mcq-order-of-steps`, `mcq-replica-as-cache` (review-only).
- stop-the-stampede: `est-herd-size`, `est-jitter-spread`, `est-cold-start` (review-only), `typed-lock-directive` (review-only), `mcq-lock-and-expiry`.
- read-the-cache: `info-hit-ratio`, `typed-info-section`, `mcq-oom-in-the-journal`.

`review_labs`: `write-after-the-warm-up` (20 minutes, checks about 5 s), and `fill-stop-the-herd` (25 minutes) as the second.

## 10. Platform work needed first

**From `lab-base-ds`** (all from Ubuntu 24.04's archive, so no pins; measured in `m5proto-cach-shop` on 2026-12-13):

| What | Package and version | Licence | Disk | Running | Asked by others? |
| --- | --- | --- | --- | --- | --- |
| PostgreSQL | `postgresql-16` 16.16-0ubuntu0.24.04.1 | PostgreSQL | as 52, 55, 56 measured (with `libllvm17t64`) | about 45 MiB idle, one database | yes |
| Valkey and its CLI | `valkey-server`, `valkey-tools` 7.2.14+dfsg1-0ubuntu0.1, under `eatmydata` 131-1ubuntu1 | BSD-3-Clause; GPL-3 | small | 10 MB with the whole catalog | yes (51, 59) |
| Load | `hey` 0.1.4-2ubuntu0.24.04.3; `httperf` 0.9.0-9build3 (`--wlog` replays a list of paths) | Apache-2.0; GPL-2+ | small | while running | yes (51, 52) |
| The catalog's two libraries | `python3-psycopg2` 2.9.9-1build1; **`python3-redis` 4.3.4-3 (new)** | LGPL-3+ with exceptions; MIT (upstream's; the package's `copyright` file not read) | 0.5 MB; about 1 MB (not measured alone) | the catalog: not measured alone | psycopg2 yes; redis new |
| nginx | the network base's 1.24 | | | | |

The prototype image is **1.07 GB** as Docker reports it (the network base 659 MB). The five-machine lab boots in **1.1 s** of userspace (`systemd-analyze`), the catalog answers about 2 s later. Memory of the whole container was not measured with `docker stats` (see "Not verified").

**Pieces the base should carry** (prototypes in `prototypes/shop/`):

| # | What | Why |
| --- | --- | --- |
| K1 | `postgres@.service` as `Type=notify` (the consistency brief's C1; used here unchanged) | a check run at once after boot must find the database answering |
| K2 | `valkey@.service` that runs `/etc/valkey/valkey.conf` from the machine's own `/etc/valkey/` folder, as user `valkey`, under `eatmydata` | the learner edits `on cache nano /etc/valkey/valkey.conf`, the real path; the partitioning prototype's unit reads `/etc/valkey-lab/`, which a learner would not look for. Both work through `lab-enter`; one unit for the module, taking the config path from the machine's own folder |
| K3 | `db-watch` (queries and connections a second, from `pg_stat_database` and `pg_stat_activity`), signing in as `postgres` | fact 25: as the application's role it fails exactly when it matters. Every Module 5 topic with PostgreSQL under load can use it (52, 56, 62, 64) |
| K4 | The **catalog** (`catalog`, `catalog@.service`, `/etc/shop/catalog.conf`), about 200 lines of Python: cache-aside on Valkey with TTL, jitter and invalidation as settings; per-product counters at `/admin/stats`; one journal line per database query; `LogRateLimitIntervalSec=0` | this topic's scenery; topic 62 (failure) could reuse its miss path for a retry storm and 63 for "serve stale on error". If no other topic wants it, it stays in this topic's labs |
| K5 | `app-load` (`httperf --wlog` over a fixed path list made at build with arithmetic) and `shop-admin` | the mixed traffic and the writes |
| K6 | `checklib-cach.sh` helpers (`asked`, `dbq`, `edge_get`, `pick`, `price_at`), to fold into the base's `checklib.sh` if the base's builder takes the catalog | |
| K7 | A README line: **a check counts at scenery the learner doesn't configure** (the catalog's counter), never at a log the learner's configuration controls | the edge's access log can be switched off |
| K8 | A README line: **`/var/lib/nginx` survives a restart**, so the edge's copies do; checks must never reuse a key | found in the build's contract |

**Hosts:** five `machines/<m>/hosts` files until the base has the latency brief's B2.

**In the app:** two figures (`cache-layers`, a drawing; `stampede`, to try, with `stampede.ts` and tests). **In the validator:** nothing; every working uses arithmetic only. **`tools/import_reading.py`:** nothing (Wikipedia is in its `SITES`). **No ADR.**

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes** (estimates; nobody timed a learner, see below): lesson 32 (4,200 words at 130 a minute), reading 6, 28 quick items 42, worked example 25, fill-in 25, write 20, build 50, debug 45, explain 20: **265**.
- **Timed by machine:** the build's reference solution applies in 2 s and its eight checks take 46 to 49 s; the debug's nine, 47 s. I did not do either lab as a learner from the prompt: the learner minutes above are guesses, and the first cold review should time them.
- **CI container time, measured:** the build's contract 602 s, the debug's 555 s (each: pristine, solution, restart, eight wrong fixes; 36 to 58 s a container). **About twice the five-minute aim.** The budget check is half of each run. To bring each near five minutes: (a) warm and measure with `app-load 400 5` (10 s instead of 20; untried), (b) drop the two wrong fixes named in each proof, (c) the edge's 5 s to 3 s (each timed check about 4 s shorter). With all three, about 6 minutes each, estimated. The fill-in's contract would be about 4 minutes (its checks about 20 s), the write's about 2, the example's about 2.
- **Image:** 1.07 GB, the same layer the PostgreSQL topics already ask for, plus `python3-redis`.

## 12. Open questions, each with a recommendation

1. **The catalog's knobs are ours** (TTL, jitter, invalidation are settings of a scenery program; no real product does cache-aside for an application). **Recommendation:** keep it and say so in one sentence (idea 13); the stampede defences proven on the edge are nginx's own, and the choices tested at the catalog are the ones a real library's options ask for.
2. **Overlap with Module 13's `csa.data.cache` (148) and `csa.app.caching` (189),** which re-teaches stampedes and write-behind. **Recommendation:** 60 owns the mechanics; 148 the choice among eviction policies, cluster mode and failover on the clouds' products; 189 the whole hierarchy, materialized views and load-test design, assuming this topic. The spec's line for 189 could say "at the scale of a whole application".
3. **Overlap with `csa.net.http-semantics`** (an nginx edge cache in four labs, `est-origin-load`). **Recommendation:** this topic's estimates are one cache's miss path and its layers, not CDN locations; its labs add the lock and `updating`, which that topic never used.
4. **"TTL" is `csa.net.layers`' glossary term,** defined for IP and DNS. A cache key's TTL is the DNS meaning. **Recommendation:** don't define it again; ask the owner of `csa.net.layers` to add "or a cached copy" to its DNS clause, a one-word change, at the writer's next pass on Module 3.
5. **`.internal` or `.test`.** This brief uses `shop.internal` as section 9 of the designers' brief says; Modules 3 and 4 and the network base use `shop.test`. **Recommendation:** one ruling for the module (the earlier briefs asked the same); the prototype's names are in five `hosts` files and the helpers, a one-line `sed`.
6. **Overlaps with neighbours** (all handled by one sentence here, as section 2 lists): 51's `cache` machine is a rung, not a pattern; 52's "in progress at once" sizes a herd, Little's law unnamed; 55 and 56: a cache's staleness is its TTL, a replica's its lag; 59's puzzle (a cache losing 80% of its keys) is a cold-cache herd here, as its question 3 agreed; 62 owns retries (an uncached error feeding a herd is a retry storm's start; "jitter" there is the same idea in time); 63 owns `stale-if-error`; 64 owns capacity, this topic only sizes memory for a working set.
7. **What Checkpoint 5 needs from this topic.** Part 1's load estimate may include a cache: the learner must turn a hit ratio into database reads (`rate × (1 − h)`), which `est-db-reads-saved` and the build practise. Part 3's flaws are a retry storm, a hot partition and a single point of failure; a cache is a classic single point of failure in disguise (a cache everyone relies on, with no warm-up and no coalescing, whose loss is a cold-cache herd). **Recommendation:** if the checkpoint's design has a cache, plant "a cache with no plan for its own loss" as a single point of failure (the `fal-check` word `spof`), and say in the checkpoint brief that its sums may use the hit ratio. No sheet is needed from this topic: `sheet-check` and `fal-check` are not used here.
8. **The Story.** Facebook 2010 is a configuration cache, not a page cache, and the post is short. **Recommendation:** keep it; the NSDI 2013 paper's leases are the alternative, read first.
9. **A learner with `sudo`** can reset the catalog's counters (a restart mid-check makes its delta fail) or edit scenery (`scenery-intact`). **Recommendation:** accept, as the earlier briefs do.
10. **265 minutes**, under the 300 line: one topic.

## Not verified

- **No lab was done by a person from its prompt;** every learner minute is a guess.
- The build's and the debug's contracts ran whole and hold. The worked example's, the fill-in's and the write lab's contracts were not run as wholes; their mechanics were (facts 20 to 23), and their checks are the build's with other numbers.
- The fill-in's and the write's checks with their own numbers (`min ≥ 118`, 5% buckets) were not run.
- Memory of the running lab under `docker stats`; the catalog's own memory; `python3-redis`'s installed size and its `copyright` file.
- Azure Managed Redis's SLA percentage (fact 14); DynamoDB DAX as read-through and write-through (named from memory, not read); whether Azure Front Door coalesces requests (fact 18 says only that its caching page doesn't mention it).
- The NSDI 2013 Memcache paper was downloaded, not read (fact 11).
- AWS's caching-strategies page for Valkey and Redis OSS (only the Memcached one was read); the architecture-center page's licence (its repository answered 404).
- Nothing here has run on a GitHub runner. `hey -c 60` and `httperf` at 200 a second with four labs at once on four CPUs are the risk: the herd checks count at most 2 (no timing), but the budget check depends on the catalog keeping up; the debug's pristine 182 against the threshold of 15 leaves a wide gap, the reference's 0 likewise.
- `edge-keeps-copies` brackets the edge's lifetime between about 3 and 6.5 seconds, not exactly 5: a learner who sets 4 s passes.
