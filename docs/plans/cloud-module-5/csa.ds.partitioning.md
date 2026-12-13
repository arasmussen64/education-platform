# Writing brief: `csa.ds.partitioning` (topic 59), Partitioning

Design only; nothing here is in the repository. Sources were fetched with `curl` on 2026-12-12 into `sources/` beside this file and searched as text (`totext.py` strips the tags); each fact in section 5 says "text" or what it rests on instead. Lab mechanics marked **tried** ran on 2026-12-12 and 2026-12-13 in Docker 29.10.1 (kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in privileged systemd containers `FROM lab-base-net`, started as `labcheck` starts them. Other designers' containers ran beside mine (load average 5 to 8), so times are upper ends. Every container and image was removed afterwards.

Prototype files, under `prototypes/`:

- `kv/`: the basket store. `topology` (five machines), `valkey.conf`, `units/`, the scenery program `shop-baskets` (330 lines of Python, standard library, with its own small cluster client), `seed.sh`, three stories (`stories/build`, `debug`, `example`), `checklib-part.sh`, `checks-build.yaml`, `checks-debug.yaml`, both solutions, `wrong-build/` (12) and `wrong-debug/` (12).
- `contract.py`: stands in for `labcheck test` on a systemd lab (the estimation prototype's, with the boot wait). `captured/contract-build.txt` and `contract-debug.txt`: **both whole contracts, holding**.
- `captured/example-trial.txt`, `debug-symptoms.txt`: what the worked example's commands print; what the debug's symptoms look like.
- `pg/`: a PostgreSQL 16 image, `seed.sql`, `try.sql` (range, hash and list partitioning, pruning, the default-partition trap).
- `review/`: `design-check` (the fallacies brief's `fal-check` with one change), `words`, `ref.json`, a reference review and 14 wrong ones; `captured/design-check-cases.txt`.
- `sheet/`: a resharding plan in the estimation brief's sheet format, run through its `sheet-check`.

## 1. What the learner will be able to do

1. Say why data is split (one machine's disk, memory or write rate runs out), what a **partition key** is, and judge a key by three tests: many distinct values, load spread evenly over them, and the common question names the key.
2. Choose a strategy for a workload: **range** (keeps order, prunes by range, risks a hot end), **hash** (spreads, loses order), **list or directory** (a lookup table, flexible, one more thing to keep), and **consistent hashing or fixed slots** for data that must move little when machines come and go. Read a PostgreSQL plan to see whether a query was pruned to one partition or scattered to all.
3. Work out on a napkin what share of keys moves when a node is added: nearly all with `hash mod N`, about 1/(N+1) with a ring or with slots; what virtual nodes are for; a weighted share of slots.
4. Spot a hot partition three ways: in a design on paper (a skewed key, a single hot key, a key that only grows), in numbers (one node's share against the even share, a cloud's per-partition limit), and on a running cluster with real tools. Say which of the three no rebalancing can fix.
5. Plan and carry out a resharding: add a node to a live cluster, move slots without losing a key, repair a half-finished move, give a smaller node a smaller share, and change a key's name with a backfill. Say what each cloud does for you (splits) and what it never does (choose a better key).

**The six-month core**, which the review pool is built around:

- A good partition key has many values, even load across them, and is in the question you ask most. `status`, `country` and "today's date" fail the first or second test; a random id fails the third.
- Hash spreads and forgets order; range keeps order and makes the newest range hot; a key that only grows (a timestamp, a counter) sends every write to one partition.
- `hash mod N` moves N/(N+1) of the keys when one node is added. A ring or fixed slots move about 1/(N+1). Valkey: 16,384 slots, CRC16 of the key, or of what is between `{` and `}`.
- A hot partition is one key value (or one range) taking far more than 1/N. Rebalancing moves partitions; it cannot split one key. The fixes are a better key, a compound key, or spreading one hot key over several (write sharding).
- The clouds' limits per partition (read 2026-12-12): DynamoDB 3,000 read units and 1,000 write units a second; Cosmos DB 20 GB and 10,000 RU/s for one logical partition; Bigtable and Spanner split by size and load, and say never to start a key with a timestamp.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.estimation, csa.ds.fallacies]`. Estimation gives requests a second and the unit habits every sum here uses; fallacies gives the review-file format the write lab reuses. Not `csa.ds.replication`: this topic's cluster has no replicas (section 12, question 2).

**Builds on (for the writer):**

| Topic | What this topic uses |
| --- | --- |
| `csa.sec.crypto` | **hash** (its glossary): a fixed-size fingerprint of any input, changing wholly when the input changes. This topic adds "used here to scatter, not to secure" in one sentence. |
| `csa.net.load-balancing` | **sticky sessions**, a balancer choosing a server per request; the lesson's first picture of "which machine gets this key". Its lesson does not teach HAProxy's hashing (searched 2026-12-12). |
| `csa.sec.secrets` | `psql` was run in its labs; the fill-in lab leans on that and on nothing else of SQL. |
| `csa.ds.latency` | Valkey as "a key-value store", `valkey-cli` (its worked example). |
| `csa.ds.fallacies` | The review file (`finding`, `sound`, `sum`), reused with other words. |

**Terms this topic defines** (searched `content/topics/*/glossary.yaml` on 2026-12-12: none is taken): partition (alias shard); partition key (alias shard key); range partitioning; hash partitioning; list partitioning; directory partitioning (a lookup table from key to partition); partition pruning; scatter-gather (alias cross-partition query); cardinality; skew; hot partition (alias hotspot); hot key; monotonic key; consistent hashing; hash ring; virtual node (alias vnode); hash slot; hash tag; rebalancing; resharding; write sharding (alias salting); backfill; compound key (alias composite key); logical partition; split (of a partition, in a managed database).

**Terms it needs and leaves to others:**

| Term | Owner | How this topic uses it |
| --- | --- | --- |
| replica, leader, failover | 56 | One sentence: "each partition is itself copied to other machines; topic 56 is about those copies". The labs' nodes have no replicas, and the lesson says so. |
| network partition | 55 or 57 | **A clash of words**: a "network partition" is a broken network, a "partition" here is a piece of the data. The lesson says so in its first paragraph. This topic owns plain `partition`; the other owns the phrase. |
| cache | 60 | The puzzle's story, in plain words. |
| quorum, gossip | 57 | "Gossip" in one sentence: nodes tell each other what they know every second or so, which is why a new node takes a few seconds to be known (seen in the lab). |
| request unit, read and write capacity unit | Module 13 | Defined in one line each, as "the unit a cloud database counts work in", for the limits. |

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `choose-the-key` | The three tests of a key (many values, even load, in the common question); compound keys; what a hash tag or a partition key keeps together; each cloud's limit on one key's partition. |
| `choose-the-strategy` | Range, hash, list, directory, consistent hashing, fixed slots: what each keeps and loses; pruning against scatter-gather; reading a PostgreSQL plan; which strategy DynamoDB, Cosmos DB, Bigtable, Spanner and Valkey use. |
| `rehash-arithmetic` | Share of keys that move under `mod N`, a ring and slots; virtual nodes and weights; slots per node; time to move. **A calculation skill: five estimates.** |
| `spot-the-hot-partition` | Skew, a hot key, a monotonic key, on paper and on a live cluster (keys per node, commands per node, keys in a slot, the hottest key); the hot node's share; a cloud's per-partition limit; what rebalancing cannot fix. |
| `plan-resharding` | Adding a node and moving slots live; waiting for the nodes to agree; a half-moved slot and its repair; weights; renaming keys with a backfill; write sharding; what the clouds' automatic splits do. |

Five skills. Each is taught in the lesson, practised (section 7.8), proven (section 8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in three parts of about 30 minutes each, cut at its questions. The lesson stands on its own text; the main resource (the Valkey cluster tutorial's sharding sections, CC BY-SA 4.0) is copied into the page after part 2.

### Puzzle (draft, 49 words; answer 97 words)

> A shop keeps its product pages in four cache servers. Each page's server is chosen by turning the page's name into a number and taking the remainder after dividing by 4. Sales are coming, so a fifth server is added. About what share of pages are now looked for on the wrong server?

Answer: "About four in five. A page stays put only if its number leaves the same remainder divided by 4 and by 5, which is true for 4 numbers in every 20. So adding one server to help with load empties 80% of the cache at the worst moment. This lesson is about splitting data across machines so that this does not happen: a way of placing keys where a new machine takes only its fair share, about one fifth here, and everything else stays where it was."

### Part 1: why split, the key, and three ways to cut (about 1,400 words)

1. **One machine is not enough.** The shop's orders table from estimation: when the disk, the memory or the writes a second outgrow one machine, the data is cut into **partitions** (also **shards**), each on its own machine. Say at once what the word is not: a *network partition* (a later topic) is a broken network. And what this topic leaves out: each partition is also copied (topic 56).
2. **The partition key.** One field of each record decides its partition. Picture a library that has outgrown one building: which book goes to which building is decided by one thing about the book. Three tests of a key, each with the shop's example: **many values** (cardinality: `status` has four), **even load** (skew: `country` has many values and one of them is most of the shop), **named in the common question** (a random order id spreads perfectly and "this customer's orders" must then ask every partition).
3. **Range.** Cut by ranges of the key (orders by month). Keeps order: "November's orders" reads one partition, which PostgreSQL calls **partition pruning**; old data leaves by dropping a partition (fact 27). The cost: the newest range takes every write.
4. **Hash.** Cut by a hash of the key: even, and order is gone, so a range question asks everyone (**scatter-gather**). Hashing does not rescue a bad key: four values hash to at most four places, and a key with one giant value still puts the giant in one place (the fill-in shows `HASH (country)` put 60% of customers in one partition).
5. **List and directory.** A list names values per partition (`GB` here, the rest there). A **directory** is the general form: a lookup table from key (or bucket of keys) to partition, changed one entry at a time. It costs one more lookup, and one more thing that must never be wrong or down.
6. **A compound key** passes two tests at once: partition by customer, sort by time inside it (DynamoDB's partition key and sort key; Bigtable's device before timestamp).

`<Figure name="partition-strategies">` after idea 5. 

### Part 2: when machines come and go (about 1,400 words)

7. **`hash mod N` and the puzzle.** Work 4 to 5 on a table of the numbers 0 to 19: four stay. In general N/(N+1) move when one is added (fact 31). Doubling is the gentlest case and still moves half.
8. **Consistent hashing.** Put the hash's whole range on a circle, the **hash ring**. Each node sits at a point; a key belongs to the first node clockwise from its own point. A new node takes over only the arc behind it: about 1/(N+1) of the keys move, all of them to the newcomer. From Karger and others (1997), made famous by Amazon's Dynamo (fact 23).
9. **Virtual nodes.** With one point each, arcs are uneven by luck and a new node relieves only one neighbour; Dynamo's paper names both problems (fact 23). Give each node many points (**virtual nodes**): shares even out, a newcomer takes a little from everyone, and a bigger machine gets more points.
10. **Fixed slots: the directory version.** Valkey Cluster "does not use consistent hashing" (its own words, fact 20): it cuts the key space once into 16,384 **hash slots**, slot = CRC16(key) mod 16,384, and keeps a small directory of which node holds which slot. Adding a node moves slots, never rehashes keys: three nodes to four moved exactly 4,096 slots and 25.4% of the keys in the lab, against 74.6% under `mod N` (fact 28). A client that asks the wrong node is told `MOVED` and where to go. **Hash tags**: only what is between `{` and `}` is hashed, so `basket:{42}` and `items:{42}` share a slot and one command may touch both; without the tag it is refused with `CROSSSLOT`. A tag is a partition key you choose by hand, and it passes or fails the same three tests.
11. **Resharding.** Moving partitions while serving: copy, switch, delete. What the lab shows about it: nodes hear of a newcomer by gossip, and a move started before every node says the cluster is whole stops half way and leaves a slot open (fact 29); a half-moved slot is found and closed with the cluster's own tools; a smaller node gets a smaller weight. Changing the *key* is harder than moving partitions: every record gets a new name, so it is a **backfill** (copy to the new name, switch readers, delete the old), and Cosmos DB says outright that a partition key cannot be changed in place (fact 12).
12. **Where the clouds differ** (facts 5 to 19). DynamoDB hashes the partition key and splits partitions itself; Cosmos DB hashes it into **logical partitions** that live on physical ones it splits itself; Bigtable and Spanner keep rows in key order (range) and split by size and load. In all four you never run a rebalance; in all four the key is still yours to get right.

`<Figure name="hash-ring">` (to try) after idea 9. `<Resource index={0} />` after idea 10.

### Part 3: hot partitions (about 1,400 words)

13. **What "hot" means.** One partition asked for far more than 1/N of the work, while the rest idle. The whole system's speed limit becomes one machine's. Three causes, each with its sign:
    - **Skew**: one value of the key is much bigger than the rest (the online store, the big tenant). Sign: one node holds far more keys.
    - **A hot key**: a single record everyone touches (a counter, a celebrity). Sign: one node answers far more commands and holds no more keys.
    - **A monotonic key** under range partitioning: a timestamp or a counter as the first part of the key. Sign: all writes on the newest partition, moving on as it splits (Spanner's and Bigtable's pages, facts 15 to 18).
14. **The sum.** If one value is a share *b* of the load and the rest spreads over N nodes, its node carries b + (1 − b)/N. With b = 50% and four nodes: 62.5%.
15. **What rebalancing can and cannot do.** Moving partitions evens out *many* middling partitions. It cannot split one key value: the lab's slot with 2,400 of 4,800 keys makes its node the big one wherever it goes (fact 28). DynamoDB's adaptive capacity is the managed form of the same thing: it can isolate a hot item on a partition of its own, and that partition still tops out at 3,000 read units and 1,000 write units a second (fact 7).
16. **The fixes.** A better key (tag by customer, not by store). A compound key (customer, then time). **Write sharding**: spread one hot key over k keys by a suffix, and add them up on reading; AWS documents it with suffixes 1 to 200 on a date key and says what it costs: a read must ask every suffix (fact 9). Reverse or scatter a growing id (Bigtable: a reversed user id; Spanner: a version 4 UUID, never version 1, which starts with the time; facts 16 and 18).
17. **Seeing it.** On the lab's cluster: keys and slots per node, commands a second per node, keys in one slot, the hottest key. In the clouds, by name only (Bigtable's Key Visualizer; the writer reads each cloud's page for its tool, section 13).
18. **The limits, as a table** (facts 5 to 14): DynamoDB, Cosmos DB, Bigtable, Spanner, by what one partition may hold and serve, and what happens beyond it (throttling; a refused write at 20 GB).

`<Story>` after idea 15.

### Story (source read as text)

`<Story title="Discord's hot partitions, 2017 to 2022" source="https://discord.com/blog/how-discord-stores-trillions-of-messages" sourceTitle="How Discord Stores Trillions of Messages" license="linked, not copied">`. Draft: "Discord kept its messages in a Cassandra cluster that grew from 12 nodes in 2017 to 177 by early 2022. The partition key was the channel plus a fixed window of time. A small group of friends and a server of hundreds of thousands of people each got one partition per window. When a big server made an announcement and everyone opened the app, that one partition was read so hard that its nodes fell behind, and other queries on those nodes slowed too. On-call engineers were paged again and again. A faster database helped, and so did a service in front that limited requests to one partition. The key was the cause: even by count of channels, wildly uneven by load." Every fact in it is on the page (fact 24); the writer reads the source again before keeping it.

### `<Check>` questions

`mcq-three-tests`, `mcq-range-newest`, `mcq-hash-low-cardinality` (part 1); `est-modulo-move`, `est-ring-move`, `typed-crossslot` (part 2); `mcq-which-sign`, `est-hot-share`, `mcq-rebalance-cannot` (part 3). Nine.

### Figures (both new; none of the 33 in `web/src/figures/` fits)

- **`partition-strategies`** (a drawing): the same twelve orders cut three ways into three boxes: by month (range: December's box marked "every new order"), by hash of the order id (even, months mixed), by country (list: one box holds eight of twelve).
- **`hash-ring`** (to try; sums in `ring.ts` with tests): a slider for nodes (3 to 8) and three ways of placing keys (`hash mod N`; a ring, one point per node; a ring, 64 points per node). It shows each node's share of 1,000 sample keys and, after each step, "N of 1,000 keys changed node". The hash is fixed, so every learner sees the same numbers, and the lesson quotes them for 4 to 5.

## 5. Verified facts

Fetched 2026-12-12 with `curl`; "text" means the words are in the page's text as saved in `sources/`.

| # | Claim | Source and how read |
| --- | --- | --- |
| 1 | PostgreSQL 16 declarative partitioning "only supports range, list and hash partitioning". | https://www.postgresql.org/docs/16/ddl-partitioning.html (text) |
| 2 | Hash partitioning: "specifying a modulus and a remainder for each partition. Each partition will hold the rows for which the hash value of the partition key divided by the specified modulus will produce the specified remainder." | same (text) |
| 3 | "Partition pruning is a query optimization technique that improves performance for declaratively partitioned tables"; it "is driven only by the constraints defined implicitly by the partition keys, not by the presence of indexes"; "the best choice will be to partition by the column or set of columns which most commonly appear in WHERE clauses". | same (text) |
| 4 | The planner handles "up to a few thousand partitions fairly well" when queries prune to a few. | same (text) |
| 5 | DynamoDB hashes the partition key with "an internal hash function", whose output decides the partition; items with one partition key value are an "item collection", kept in sort-key order. | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.Partitions.html (text) |
| 6 | "Every partition in a DynamoDB table is designed to deliver a maximum capacity of 3,000 read units per second and 1,000 write units per second." One read unit: one strongly consistent read a second of an item up to 4 KB; one write unit: one write a second of an item up to 1 KB. AWS's own example: a 20 KB item costs 5 read units, so 600 consistent reads a second of that one item. | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html (text). Worked: 20 ÷ 4 = 5; 3,000 ÷ 5 = 600. |
| 7 | Adaptive capacity is "enabled automatically for every DynamoDB table, at no additional cost"; it lets a hot partition go on "provided that traffic does not exceed your table's total provisioned capacity or the partition maximum capacity"; it may "rebalance your data so that a partition contains only that single, frequently accessed item", which then gets "up to the partition maximum of 3,000 RCUs and 1,000 WCUs". Burst capacity keeps "up to five minutes (300 seconds)" of unused capacity. | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/burst-adaptive-capacity.html (text) |
| 8 | AWS's table of keys: user ID with many users, good; status code with few values, bad; creation date rounded to a period, bad; device ID where one device is far more popular, bad. | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-uniform-load.html (text) |
| 9 | Write sharding: "add a random number to the end of the partition key values", example suffixes 1 to 200 on a date; to read a day "you would have to query the items for all the suffixes and then merge the results"; a calculated suffix (from the order id) lets one item be found again. | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-sharding.html (text) |
| 10 | Cosmos DB: "Each logical partition can store up to 20 GB of data"; "each individual physical partition can provide a throughput of up to 10,000 request units per second", which "implies that logical partitions also have a 10,000 RU/s limit"; a physical partition "can store up to 50 gigabytes". | https://learn.microsoft.com/en-us/azure/cosmos-db/partitioning-overview (text; ms.date 2026-02-02, updated 2026-10-05) |
| 11 | Cosmos DB: "Provisioned throughput for a container divides evenly among physical partitions"; an uneven key makes "hot" partitions, "rate limiting and higher costs"; a key should "have a high cardinality"; `status`, `type` or `country` "often leads to uneven RU and storage distribution"; a cross-partition query costs "2-3 RU/s extra charge for every physical partition that exists". | same (text) |
| 12 | Cosmos DB: "Partition key values are immutable"; to move an item "you must create a new item with the new partition key value and delete the original". Hierarchical partition keys (up to three levels) are the documented way past 20 GB. | same, and https://learn.microsoft.com/en-us/azure/cosmos-db/concepts-limits (text; ms.date 2025-09-03) |
| 13 | Cosmos DB splits physical partitions itself as throughput or data grows; "Physical partition splits don't affect your application". | partitioning-overview (text; the sentence's end was cut in my search: the writer reads it) |
| 14 | Bigtable: "hotspots in one table can affect the latency of other tables in the same instance". | https://cloud.google.com/bigtable/docs/schema-design (text; last updated 2026-12-10) |
| 15 | Bigtable, row keys to avoid: "Row keys that start with a timestamp. This pattern causes sequential writes to be pushed onto a single node, creating a hotspot"; put "a high-cardinality value like a user ID" first. | same (text) |
| 16 | Bigtable: sequential numeric ids push "most of your traffic to a small number of nodes"; "a safer approach is to use a reversed version of the user's numeric ID". Key Visualizer is its tool for seeing hot ranges. | same (text; Key Visualizer by its name in the page's menu only) |
| 17 | Spanner: "Do not choose a column whose value monotonically increases or decreases as the first key part for a high write rate table"; such a key "directs all insert traffic to a single" server. | https://cloud.google.com/spanner/docs/schema-design (text; last updated 2026-12-09) |
| 18 | Spanner recommends "UUID Version 4 ... because it uses random values"; "We don't recommend Version 1 UUIDs because they store the timestamp in the high order bits." | same (text) |
| 19 | Spanner divides data into "splits", each "a range of contiguous rows", and "automatically adds and removes split boundaries based on size and load"; a single row cannot be split further. | https://cloud.google.com/spanner/docs/schema-and-data-model (text) |
| 20 | "Valkey Cluster does not use consistent hashing, but a different form of sharding where every key is conceptually part of what we call a hash slot. There are 16384 hash slots". | https://valkey.io/topics/cluster-tutorial/ (text) |
| 21 | `HASH_SLOT = CRC16(key) mod 16384`; hash tags: when a key holds `{...}`, "only the substring" between the first `{` and the next `}` is hashed, if it is not empty; redirections `-MOVED` and `-ASK`; 16,384 slots cap the cluster at 16,384 primaries, "the suggested max size of nodes is on the order of ~ 1000". | https://valkey.io/topics/cluster-spec/ (text) |
| 22 | Valkey's documentation is CC BY-SA 4.0. | https://raw.githubusercontent.com/valkey-io/valkey-doc/main/LICENSE (text: "Creative Commons Attribution-ShareAlike 4.0 International Public License") |
| 23 | Dynamo: with consistent hashing "departure or arrival of a node only affects its immediate neighbors"; the basic scheme's random placement "leads to non-uniform data and load distribution"; so each node gets "multiple positions (henceforth, 'tokens')", the "virtual nodes"; more capable machines get more. | https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html (text; the SOSP 2007 paper as its author posted it) |
| 24 | Discord: 12 Cassandra nodes in 2017, 177 at the start of 2022; messages partitioned by channel and a time bucket; a hot partition "frequently affected latency across our entire database cluster"; after the move, 72 ScyllaDB nodes; the post is dated March 6, 2023. | https://discord.com/blog/how-discord-stores-trillions-of-messages (text) |
| 25 | Ubuntu 24.04 has `valkey-server` and `valkey-tools` 7.2.14+dfsg1-0ubuntu0.1, `postgresql-16` 16.16-0ubuntu0.24.04.1, `eatmydata` 131-1ubuntu1. | `dpkg-query`, `apt-cache policy` in the prototypes |
| 26 | **Tried:** in cluster mode a command on two keys in different slots is refused, `CROSSSLOT Keys in request don't hash to the same slot`, even when one node holds every slot. `cluster keyslot basket:{17}`, `items:{17}` and `{17}` all give 12304; `basket:17` gives 13323. A plain `get` on the wrong node answers `MOVED 12304 10.0.5.13:6379`; `valkey-cli -c` follows it. | `captured/example-trial.txt` |
| 27 | **Tried (PostgreSQL 16.16):** a November query on the range table scans `orders_2026_11` alone; a query by `customer_id` scans all four partitions (`Append`). `HASH (id)` over four partitions: 4,972, 5,048, 5,051 and 4,929 of 20,000. A list on country: 12,000 and 8,000. A January 2027 row lands in the DEFAULT partition, and creating January's partition then fails (`updated partition constraint for default partition ... would be violated by some row`). The docs: dropping or detaching a partition "is far faster than a bulk operation". | `pg/try.sql`; fact 1's page (text) |
| 28 | **Tried:** three nodes to four with `--cluster rebalance --cluster-use-empty-masters`: 4,096 slots each afterwards, **1,220 of 4,808 keys (25.4%) changed node**, in 7 s on a quiet machine, with the shop's traffic running and no failed view. The same keys under `cksum mod 3` against `mod 4`: 3,585 of 4,808 (74.6%). With baskets tagged by store, slot 9842 held 2,400 of 4,800 keys (`cluster countkeysinslot`). | `captured/example-trial.txt`, `debug-symptoms.txt` |
| 29 | **Tried:** a rebalance started too soon after `--cluster add-node` fails three ways, by how soon: at once, it does nothing and exits 0; a second later, `[ERR] Nodes don't agree about configuration!`; after every node knows the newcomer but before the newcomer says `cluster_state:ok`, `CLUSTERDOWN The cluster is down` from the target, **leaving a slot open** (`[WARNING] ... slots in migrating state`). Waiting until all four nodes report `cluster_state:ok` and `cluster_known_nodes:4` (5 s) made it reliable. `--cluster fix` closes an open slot. | `captured/example-trial.txt` |
| 30 | **Tried:** on Docker Desktop each slot's move makes every node save and `fsync` its `nodes.conf`: 15 slots a second, nine minutes for 8,400 slots. Under `eatmydata` (fsync does nothing): 80 to 585 slots a second. The cluster's layout and its data still survived `docker restart` in both contracts. | section 10 |
| 31 | Formula, derived: a key with hash h stays under a change from N to M nodes when h mod N = h mod M. In each run of lcm(N, M) hashes that holds for exactly min(N, M) of them (the common remainder v must be below both, and each v picks one h), so the share that stays is min(N, M) ÷ lcm(N, M). For M = N + 1: N ÷ (N(N+1)) = 1/(N+1), so N/(N+1) move. Worked: 4 to 5, lcm 20, 4 stay, 16 of 20 move, 80%. 8 to 10: lcm 40, 8 stay, 80% move. 4 to 8: lcm 8, 4 stay, 50% move. | derivation; fact 28's 74.6% for 3 to 4 (expected 75%) |
| 32 | Formula, cited: a ring or slots move about K/(N+1) of K keys when one node joins N, the least that can leave the newcomer its share (Karger and others, 1997; Dynamo, fact 23). Worked in the lab: 4,096 of 16,384 slots, exactly 1/4. | fact 28. Karger's paper was fetched as a PDF and not read as text (section 13) |

**Where sources disagree.** DynamoDB's adaptive-capacity page says "3000 read operation or ... 1000 write operations"; the design page says read and write *units* (a 20 KB read is 5). The lesson uses units.

## 6. Resources

| # | Title | URL | Type | Licence | Minutes | Skills |
| --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | Valkey cluster tutorial: "Valkey Cluster data sharding" and "Valkey Cluster hash tags" only | https://valkey.io/topics/cluster-tutorial/ | reading | CC BY-SA 4.0 (the docs repository's LICENSE, fact 22). On the list in `tools/reading_html.py`, so **copied** with `import_reading.py` (`use: embed`); the importer needs a `SITES` line for valkey.io | 4 (about 450 words) | choose-the-strategy, rehash-arithmetic |
| 1 | "Designing partition keys to distribute your workload" (AWS) | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-uniform-load.html | reading, optional | © AWS. Linked | 4 | choose-the-key |
| 2 | "Partitioning and horizontal scaling in Azure Cosmos DB" | https://learn.microsoft.com/en-us/azure/cosmos-db/partitioning-overview | reading, optional | Microsoft Learn; licence not read by me. Linked | 12 | choose-the-key, spot-the-hot-partition |
| 3 | "Schema design best practices" (Bigtable), "Row keys to avoid" | https://cloud.google.com/bigtable/docs/schema-design | reading, optional | Google Cloud docs; licence name not captured: the writer reads the footer. Linked | 5 | spot-the-hot-partition |
| 4 | "Schema design best practices" (Spanner), "Choose a primary key to prevent hotspots" | https://cloud.google.com/spanner/docs/schema-design | reading, optional | as 3 | 6 | spot-the-hot-partition |
| 5 | PostgreSQL 16, "Table Partitioning", 5.11.1 and 5.11.4 | https://www.postgresql.org/docs/16/ddl-partitioning.html | reference | The PostgreSQL Licence (not on the importer's list by name). Linked | 8 | choose-the-strategy |
| 6 | "Dynamo: Amazon's Highly Available Key-value Store", section 4.2 | https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html | reading, optional | © ACM and the authors. Linked | 6 | rehash-arithmetic |
| 7 | *Designing Data-Intensive Applications* (Kleppmann), chapter 6 | https://dataintensive.net/ | book, optional | All rights reserved. Linked, never excerpted. **Not read for this brief** | 0 | all |

No video is assigned; none was opened.

## 7. Practice ladder

Five labs. Three run the basket store (network labs with the restart trial), one runs PostgreSQL, one is a plain paper lab.

**The basket store** (`prototypes/kv/`). On one lan: `app` (10.0.5.10), `kv1` to `kv4` (10.0.5.11 to .14, port 6379), each node `valkey@kvN` in cluster mode with no replicas. On `app`, `shop-baskets@app` (scenery, sealed) serves about 150 basket views a second. A basket is two keys, a hash of totals and a set of items, named by two lines of app's `/etc/shop/baskets.conf` in which `<store>` and `<customer>` are filled in:

```text
basket_key = basket:{<store>}:<customer>
items_key = items:{<store>}:<customer>
visit_counters = 1
nodes = 10.0.5.11:6379,10.0.5.12:6379,10.0.5.13:6379,10.0.5.14:6379
```

A view is one command on both keys (`EXISTS`, refused with `CROSSSLOT` when they are in different slots), one on the totals, and an `INCR` of a visit counter, which is one key or is spread over `visit_counters` keys in turn. There are 2,400 customers and 40 stores; **store 1, the online store, has half the customers**, by arithmetic on the customer number, so every check works the truth out. What the learner may run: `shop-baskets show C`, `names C`, `visits`, `rekey` (moves every basket from the names it was last written under to the names the file gives now, and the visit count to the new counters) and, in the build only, `import`. The service reads the file again when it changes and logs each failing view's reason. The learner edits the file with `nano`; nothing is programmed.

### 7.1 `example-three-nodes-and-a-fourth` (worked example, network lab, 35 minutes). **Mechanics tried; not run as a contract.**

Story `example`: kv1 to kv3 are a cluster with a third of the slots each; kv4 runs alone; baskets are tagged by customer. Steps, each with its real output (`captured/example-trial.txt`):

1. **Look.** `netlab show`; `on kv1 valkey-cli cluster nodes`; `on kv1 valkey-cli --cluster info 10.0.5.11:6379` (keys and slots per node).
2. **Where does a key live?** `cluster keyslot basket:{17}` (12304); a plain `get` on kv1 answers `MOVED 12304 10.0.5.13:6379`; `-c` follows it.
3. **Tags.** `cluster keyslot` of `items:{17}`, `{17}` and `basket:17`; `exists basket:17 items:17` gives `CROSSSLOT`.
4. **Who is busy?** `info stats` on each node (`instantaneous_ops_per_sec`), `--cluster info`, `cluster countkeysinslot`, `--hotkeys`. All four are even here; the step says what uneven would look like, and that a scan such as `--hotkeys` itself makes a node look busy for a few seconds (seen: 674 against 248).
5. **Save where every key is** (`--scan` on each node into a file).
6. **Add kv4.** `--cluster add-node`, then **wait until every node says the cluster is whole** (`cluster info` on each; fact 29 says what happens otherwise), then `--cluster rebalance ... --cluster-use-empty-masters`, with `journalctl -fu shop-baskets@app` in view: no failed view.
7. **Count what moved.** The saved file against a new one: 1,220 of 4,808 keys. Then the same keys by `cksum` and `% 3` against `% 4` in a given one-liner: 3,585.
8. **A bigger share.** `--cluster rebalance` with `--cluster-weight` for kv4 at 1.5, and read the new slot counts (**not tried with 1.5**; a weight of 0.5 and of 0.3 ran in the contracts).

Checks: the cluster is whole with four nodes; kv4 holds between 5,000 and 5,700 slots and the others between 3,300 and 4,000; `baskets-safe`; the learner's saved before-file exists and lists 4,808 keys. Wrong fixes: `not-waited.sh` (rebalance at once: an open slot), `no-weight.sh`, `node-not-added.sh`.

### 7.2 `fill-orders-by-month` (fill-in, systemd lab with PostgreSQL 16, 20 minutes), skills `choose-the-strategy`, `choose-the-key`. **SQL tried (`pg/try.sql`); not run as a lab.**

The shop's database: `orders` (120,000 rows over 2026, more each month) and `customers` (20,000; six in ten in `GB`). `~/partition.sql` is given with seven gaps (`___`): the strategy word after `PARTITION BY` for orders; two bounds of the monthly partitions; the word that makes `orders_older` take everything else; the column to hash customers by (the comment above it says lookups are by id and that countries are few); a modulus and a remainder. The prompt holds the commands (`nano`, `psql -d shop -f ~/partition.sql`, `psql -d shop -c "EXPLAIN ..."`) and two plans to compare afterwards.

| Check | End state | The shortcut it refuses |
| --- | --- | --- |
| `no-gaps` | no `___` left in the file | |
| `orders-by-range` | the catalog (`pg_partitioned_table`) says `orders_p` is partitioned by range on `placed_at` | a plain table or a view of that name |
| `months-meet` | `pg_get_expr(relpartbound)` gives exactly October, November and December 2026, and a default partition | a bound of `2026-11-30` (a day falls into the default) |
| `rows-all-there` | count and sum of `total_pence` equal the old table's; the default holds exactly the rows before October, counted from `orders` | rows left out; rows inserted twice |
| `one-month-one-partition` | `EXPLAIN (FORMAT JSON)` of the November question names one relation | list or hash on the date |
| `customers-even` | four hash partitions, modulus 4, remainders 0 to 3, each holding 20% to 30% of the rows | hash on `country` (one partition takes 60% or more) |
| `lookup-pruned` | the plan for one customer id names one partition | hash on `email` |

Wrong fixes: one per gap filled wrongly (`list-for-orders`, `month-ends-on-the-30th`, `no-default`, `hash-on-country`, `hash-on-email`, `modulus-3`, `remainder-twice`). A check description never holds a gap's word.

### 7.3 `write-review-the-ticket-seller` (write, plain lab, 25 minutes; the review lab), skills `spot-the-hot-partition`, `choose-the-key`, `rehash-arithmetic`. **Checker tried on the host's Python 3.12 against a reference and 14 wrong reviews; not in a container.**

The fallacies brief's review file, unchanged in format, with six other words. `prototypes/review/design-check` is `fal-check` with one change: the words come from `/etc/design-check/words`. Its sentences still say "fallacy"; the builder makes them say "flaw" (section 10).

```text
finding ELEMENT WORD because REASON     WORD is one of: hot-key low-cardinality monotonic scatter modulo oversize
sound ELEMENT because REASON
sum ELEMENT NUMBER UNIT
```

`~/design.md`, Ticketline's data design in twelve elements (facts, two or three sentences each; the limits are stated in the design, so nothing is recalled):

| E | The element says | Reference |
| --- | --- | --- |
| E1 | *(sum, x)* Orders are partitioned by event. One partition takes 1,000 writes a second. The biggest sale brings 9,000 orders a second for one event. | hot-key; **9 x** the limit |
| E2 | Door scans are range-partitioned by scan time over 12 nodes, "spread evenly, since time passes evenly". | monotonic |
| E3 | Profiles are keyed by a random user id and read by it. | sound |
| E4 | *(sum, %)* Sessions go to cache node `hash(session) mod 8`. Two nodes will be added on the sale morning: "a fifth of sessions will move". | modulo; **80 %** move |
| E5 | Tickets are partitioned by status: available, held, sold, refunded. | low-cardinality |
| E6 | "My tickets" asks for one customer's tickets; tickets are partitioned by event over 48 partitions. | scatter |
| E7 | Seat maps are keyed by venue: 4,000 venues read about equally, 30 KB each. | sound |
| E8 | *(sum, GB)* The audit trail is partitioned by organiser, kept 12 months. The biggest organiser writes 3 GB a month. One key's partition may hold 20 GB. | oversize; **36 GB** |
| E9 | Orders are also stored by hash of order id, and looked up by it. | sound |
| E10 | `tickets_sold_today` is one key, incremented on every sale. | hot-key |
| E11 | The ticket cache uses a hash ring with 150 points per node; a tenth node will be added to nine. | sound |
| E12 | Gate sensors' readings are keyed by sensor, then time. | sound |

Seven findings (hot-key twice), five sound, three sums at 2%. Checks: the checker's six parts and `design-unchanged`, as in the fallacies build. The 14 wrong reviews tried (`captured/design-check-cases.txt`): `accuse-everything`, `all-sound`, `monotonic-missed`, `counter-as-low-cardinality`, `status-as-hot-key`, `ring-accused`, `sensor-key-accused`, `sum-20-percent`, `sum-one-month`, `sum-9000`, `no-sums`, `lists-all`, `element-left-out`, `word-not-in-list`: each fails at least one part, eleven of them exactly one. **For the cold reviewer:** is E5 fairly `low-cardinality` and not `hot-key`; is E1 `hot-key` and not `oversize`. Recommendation: one word each.

### 7.4 Recall: the estimates

Ten items; `rehash-arithmetic` has five. Tolerance exact (absolute 0) unless said. V1 and V2 are the variants' givens and answers.

| Id | Skill | Prompt's givens and the idea | Working = answer | Mistakes (value: why) | V1; V2 |
| --- | --- | --- | --- | --- | --- |
| `est-modulo-move` | rehash | `old` 4 servers, `new` 5, server chosen by hash mod the count; % of keys that change server | `100 * old / new` = 80 | 20: that is the share that stays, or a ring's answer; 25: one new server is a quarter of the old four | 9, 10: 90; 19, 20: 95 |
| `est-ring-move` | rehash | A hash ring of `old` 4 nodes with many points each; one joins, `new` 5; % of keys that move | `100 / new` = 20 | 80: `hash mod N`'s answer; 25: divided by the old count | 9, 10: 10; 7, 8: 12.5 |
| `est-weighted-slots` | rehash | `slots` 16384 over `full` 3 nodes and one of `half` 0.5 a share; slots for the small node, within 1% | `slots * half / (full + half)` = 2340.57 | 2048: an equal quarter, halved; 4096: an equal quarter | full 5: 1489.45; full 7: 1092.27 |
| `est-new-node-points` | rehash | A ring of `nodes` 3 with `points` 100 each; a bigger machine joins with `add` 200; its % of the keys | `100 * add / (nodes * points + add)` = 40 | 66.67: against the old points only; 25: one node in four | 4, 50, 50: 20; 5, 100, 300: 37.5 |
| `est-move-time` | plan | `keys` 60000000 on a ring; a sixth node joins (`new` 6); the copy runs at `rate` 20000 keys a second; seconds to move its share | `keys / new / rate` = 500 | 3000: every key; 2500: five sixths, the `mod N` share | 90000000, 10, 15000: 600; 24000000, 8, 10000: 300 |
| `est-hot-share` | spot | One store is `big` 50% of baskets, keys tagged by store; the rest spread evenly over `nodes` 4; % on the big store's node | `big + (100 - big) / nodes` = 62.5 | 50: forgets its even share of the rest; 25: an even quarter | 30, 4: 47.5; 20, 10: 28 |
| `est-write-shards` | spot | One key gets `writes` 9500 one-unit writes a second; a partition takes `limit` 1000 write units a second; fewest suffixes that keep each under the limit | `ceil(writes / limit)` = 10 | 9: rounded down, so each still gets 1,056; 9.5: a count of keys is whole | 4200: 5; 12500: 13 |
| `est-reads-of-one-item` | key | An item of `size` 20 KB; a read unit covers `unit` 4 KB; a partition gives `limit` 3000 read units a second; consistent reads a second of that item | `limit / (size / unit)` = 600 | 3000: one unit a read; 150: divided by the size | 8: 1500; 40: 300 |
| `est-months-to-full` | key | A tenant writes `rate` 1.5 GB a month under one partition key; one key's partition holds `limit` 20 GB; months until writes are refused, within 5% | `limit / rate` = 13.33 | 33.33: the 50 GB of a physical partition; 30: multiplied | 2.5: 8; 0.4: 50 |
| `est-partitions-needed` | strategy | `data` 1200 GB at `size` 50 GB a partition; `ru` 300000 request units a second at `per` 10000 a partition; partitions needed | `max(ceil(data / size), ceil(ru / per))` = 30 | 24: by size alone; 54: the two added | 2000, 50, 150000, 10000: 40; 300, 50, 90000, 10000: 9 |

The cloud limits in `est-write-shards`, `est-reads-of-one-item`, `est-months-to-full` and `est-partitions-needed` are stated in each prompt, with "as documented on 2026-12-12" in the explanation; they are not prices, so the items may have variants.

### 7.5 Recall: judgement and naming

| Id | Kind | Skill | The idea | Answer | Distractors or mistakes |
| --- | --- | --- | --- | --- | --- |
| `mcq-three-tests` | mcq | key | Orders partitioned by `status`: which test fails first | too few values | uneven load; not in the question; too many values |
| `mcq-key-for-chat` | mcq | key | A chat app reads "the last 50 messages in this channel": pick the key | channel, then time inside it | message id; time alone; user |
| `mcq-tenant-key` | mcq | key | 2,000 tenants, one of them 40% of traffic, key = tenant | skewed: one partition carries the giant; make the key tenant plus something | fine, many values; too few values; monotonic |
| `typed-compound-key` | typed (text) | key | Name the kind of key made of two fields, one to place and one to order | compound key (composite key) | sort key: "that is its second half" |
| `mcq-range-newest` | mcq | strategy | Orders by month over 12 nodes: where do today's writes go | one partition | spread over 12; over 2; nowhere until split |
| `mcq-hash-low-cardinality` | mcq | strategy | `HASH (country)`, six in ten customers in one country | one partition gets at least 60% | even quarters; an error; it becomes range |
| `mcq-read-the-plan` | mcq | strategy | A plan with `Append` over four partitions for `customer_id = 42` on a table ranged by date | not pruned: the question does not name the key | pruned to four; an index is missing; a bug |
| `mcq-which-store-does-what` | mcq | strategy | Match: Bigtable and Spanner keep key order; DynamoDB and Cosmos DB hash the partition key | that pairing | the reverse; all hash; all range |
| `typed-directory` | typed (text) | strategy | Name the strategy that keeps a lookup table from key to partition | directory (lookup) | list: "a list names values in the table's definition" |
| `typed-slots` | typed (text) | rehash | How many hash slots has a Valkey cluster? | "16384" | "16383": the highest slot's number; "65536": CRC16's range |
| `mcq-why-vnodes` | mcq | rehash | What many points per node buy | even shares, and a newcomer takes a little from every node | fewer keys moved; faster hashing; ordered keys |
| `typed-crossslot` | typed (text) | key | The error word when one command names keys in two slots | CROSSSLOT | MOVED: "that is one key on the wrong node" |
| `mcq-tag-choice` | mcq | key | Which name keeps a basket's two keys together and spreads customers | the customer in braces in both names | the store in braces; a fixed word in braces; no braces |
| `mcq-which-sign` | mcq | spot | A node answers twice the commands of the others and holds no more keys | a hot key | skew; too many slots; a monotonic key |
| `mcq-sign-skew` | mcq | spot | A node holds 60% of keys with a quarter of the slots | one slot is huge: a key value with too much under it | uneven slots; a hot key; hashing is broken |
| `mcq-rebalance-cannot` | mcq | spot | Which is not fixed by moving partitions | one key value taking half the load | a node with twice the slots; a new empty node; a half-moved slot |
| `mcq-timestamp-first` | mcq | spot | Readings keyed `time#sensor` in a store that keeps key order | every write lands at the end, on one node | spread by sensor; rejected; sorted by sensor |
| `mcq-adaptive-limit` | mcq | spot | DynamoDB isolates a hot item on its own partition: then what | it still gets at most one partition's 3,000 and 1,000 units | unlimited; the table's whole capacity; it is split further |
| `typed-open-slot` | typed (command) | plan | Type the `valkey-cli` cluster command that repairs a half-moved slot, for the node at 10.0.5.11:6379 | `valkey-cli --cluster fix 10.0.5.11:6379` | `--cluster check ...`: "reports and repairs nothing" |
| `mcq-wait-for-gossip` | mcq | plan | A rebalance right after adding a node stops with `CLUSTERDOWN` | the newcomer had not yet heard the whole cluster; wait, repair, run again | the data is lost; the node is too small; restart every node |
| `mcq-change-the-key` | mcq | plan | Cosmos DB: move items to a new partition key | write each under the new key and delete the old: a backfill | edit the key in place; rebalance; wait for a split |
| `mcq-write-sharding-cost` | mcq | plan | A counter spread over 32 keys: what got harder | reading the total asks all 32 | writing; nothing; ordering by time |

Twenty-two; with the ten estimates, 32 quick questions.

### 7.6 Ladder order for `topic.yaml`

`example-three-nodes-and-a-fourth`; `mcq-three-tests`\*, `mcq-range-newest`\*, `mcq-hash-low-cardinality`\*, `mcq-key-for-chat`, `mcq-read-the-plan`, `typed-directory`; `fill-orders-by-month`; `est-modulo-move`\*, `est-ring-move`\*, `typed-crossslot`\*, `typed-slots`, `mcq-why-vnodes`, `est-weighted-slots`, `est-new-node-points`, `mcq-tag-choice`; `mcq-which-sign`\*, `est-hot-share`\*, `mcq-rebalance-cannot`\*, `mcq-sign-skew`, `est-write-shards`, `est-reads-of-one-item`, `mcq-timestamp-first`, `typed-open-slot`, `mcq-wait-for-gossip`, `est-move-time`; `write-review-the-ticket-seller`. (\* placed in the lesson as a `<Check>`.) The rest are review-only (section 9).

### 7.7 Practised before proven

Everything the proofs need is met first: adding a node, waiting, rebalancing and weights (idea 11, example steps 6 and 8, `mcq-wait-for-gossip`); tags and `CROSSSLOT` (idea 10, example step 3, `typed-crossslot`, `mcq-tag-choice`); finding the busy node, the big slot and the hot key (example step 4, `mcq-which-sign`, `mcq-sign-skew`); a half-moved slot (`typed-open-slot`); write sharding (idea 16, `est-write-shards`); the 40% line (`est-hot-share`). **Two gaps for the writer to close:** `--cluster create` is in neither the lesson nor the worked example yet (add a step that shows how the example's cluster was made), and `rekey` needs a sentence and a `shop-baskets names 17` in the worked example.

## 8. Proofs

### 8.1 Build: `build-baskets-on-four-nodes` (network lab, 50 minutes), all five skills. **Whole contract run: holds.**

**Prompt (draft, ready to keep).**

> The shop's baskets are moving off one old server onto a store of four nodes, and you set the store up. `netlab show` lists the machines. `app` (10.0.5.10) runs the basket service, `shop-baskets@app`, whose log is `journalctl -u shop-baskets@app`. `kv1` to `kv4` (10.0.5.11 to 10.0.5.14, port 6379) each run Valkey in cluster mode (`valkey@kv1` and so on). So far each node stands alone and holds nothing. kv4 is half the size of the other three.
>
> A basket is two keys, its totals and its items, and the service reads both in one command. It names them by two lines of app's `/etc/shop/baskets.conf` (`on app nano /etc/shop/baskets.conf`), where `<store>` and `<customer>` are filled in for each basket; the file has no names yet. The old server's 2,400 baskets are in an export on `app`: `on app shop-baskets import` copies them into the store under the names the file gives at that moment, and `on app shop-baskets rekey` moves baskets already in the store to the names the file gives now. `on app shop-baskets show 7` reads customer 7's basket as the service does.
>
> What you know about the shop: there are 40 stores, and half of all customers shop at store 1, the online store. Every customer looks at their basket about equally often.
>
> Make all of this true:
>
> 1. **One cluster of the four nodes**, every slot held, with the slots shared by size: kv4 holds half as many as each of the others.
> 2. **Every customer has their own basket, and its two keys always live in the same slot.**
> 3. **All 2,400 baskets are in the store, once**, and nothing else is.
> 4. **No node holds more than 40% of the keys or answers more than 40% of the shop's commands.**
> 5. **The basket service runs and its views succeed**, and everything lasts a restart of the lab.
>
> Change nothing in the shop's program or in the nodes' own settings. `valkey-cli --cluster help` lists the cluster commands.

**Checks** (`prototypes/kv/checks-build.yaml`; each prints `ok` or one sentence that names no node, slot or key):

| Id | What it reads | The cheapest shortcut it refuses |
| --- | --- | --- |
| `cluster-whole` | waits up to 25 s for all four nodes to say `cluster_state:ok` (the run's one wait); then on **every** node: four known nodes, `cluster_size:4`, 16,384 slots assigned, no `[` (a half-moved slot), no replica, failed or half-joined node, and the same slot table on all four | three nodes; kv4 added as a replica; a move left open; a node that was told and never agreed |
| `slots-by-size` | each node's own table: kv1 to kv3 hold 4,300 to 5,100 slots, kv4 2,000 to 2,700 (the exact shares are 4,681 and 2,341) | equal quarters; giving one node few slots to hide a big slot |
| `baskets-safe` | `shop-baskets verify` (sealed): every one of the 2,400 baskets read through the cluster under the file's names, its contents equal to the arithmetic, a two-key command on a sample; and **the store's key count is exactly the shop's** | renaming without moving; importing twice under two names; **padding the light nodes with junk keys to even the shares**; an empty store |
| `baskets-together` | from the file's names and the store's own slot rule, no basket's two keys fall in different slots | no tag |
| `no-node-heavy` | each node's share of the shop's keys, **worked out** from the names, the slot rule and the cluster's own slot table: none above 40%, four nodes holding some | a tag on the store (store 1's slot is half of everything); one fixed tag |
| `no-node-busy` | each node's share of the shop's commands, worked out the same way (two commands on a basket's node and one on a counter's, every customer equally often) | the same, and a single counter |
| `shop-serving` | the unit is active; the visit count rises by at least 200 in 4 s; no `view failed` line in the journal since the check began | stopping the service so that nothing fails |
| `scenery-intact` | `netlab intact` (topology, `shop-baskets`, `valkey.conf`); each node's running `cluster-require-full-coverage` is still `yes` | editing the program or a node's live settings |

**Why the shares are worked out and not measured.** A measured share is beaten by a loop of the learner's own that keeps the quiet nodes busy, and it wobbles on a loaded CI runner. The two agreed in the prototype (measured 45, 37, 17 and 1%; worked out 42, 39, 18 and 1%). The learner still *finds* the hot node with real tools.

**Wrong fixes** (12, all run; `captured/contract-build.txt`): `tag-on-store` (fails `no-node-heavy`, `no-node-busy`), `no-tag` (`baskets-safe`, `baskets-together`, `shop-serving`), `one-tag-for-all`, `equal-shares` (`slots-by-size` alone), `three-nodes`, `small-node-as-replica`, `renamed-not-moved` (`baskets-safe`, `shop-serving`), `imported-twice` (`baskets-safe` alone), `padded-with-junk`, `service-stopped` (`shop-serving` alone), `nothing-imported`, `coverage-switched-off` (`scenery-intact` alone).

**Contract, measured:** pristine fails seven of the eight checks (31 s, most of it the wait); the solution applies in 13 s and passes; passes again after `docker restart` (8 s of checks); 12 wrong fixes fail. **358 s** of wall time for 14 containers on a loaded machine. To come under five minutes: drop `one-tag-for-all` and `nothing-imported`, whose checks other fixes cover.

**One thing for the builder.** `baskets-safe` shows `shop-baskets`' own sentence when the file has no names yet ("basket_key must hold <customer> ..."), which is format advice already in the file's comments; one fixed sentence may be better.

### 8.2 Debug: `debug-one-node-is-full` (network lab, 45 minutes), skills `spot-the-hot-partition`, `plan-resharding`, `choose-the-key`. **Whole contract run: holds.**

**Prompt (draft, ready to keep).**

> The shop's basket store, set up by a colleague who has moved teams. Everything is described here, the working parts and the broken ones alike; `netlab show` lists the machines.
>
> - **The store** is four Valkey nodes in one cluster, `kv1` to `kv4` (10.0.5.11 to 10.0.5.14, port 6379; `valkey@kv1` and so on), all the same size.
> - **The basket service**, `shop-baskets@app` on `app` (10.0.5.10), serves basket views all day; its log is `journalctl -u shop-baskets@app`. A basket is two keys, its totals and its items, read together in one command. On every view the service also counts a visit. How it names its keys, and how many keys the visit count is spread over, is in app's `/etc/shop/baskets.conf`. After a change to the names, `on app shop-baskets rekey` moves what is in the store to the new names. `on app shop-baskets show 7` reads one basket and `on app shop-baskets visits` the count.
> - **The shop**: 2,400 customers and 40 stores. Half the customers shop at store 1, the online store. Every customer looks at their basket about equally often.
>
> What the on-call engineers report: one node is nearly out of memory while another is almost empty; one node answers far more commands than the rest; and the cluster's own check complains.
>
> There are three faults. The rules of the fix: no node holds more than 40% of the keys or answers more than 40% of the shop's commands; each node holds its fair share of the slots; a basket's two keys stay together; no basket and no counted visit is lost; all four nodes stay; the shop's program and the nodes' own settings are not changed; and it all lasts a restart of the lab. Then run the checks.

**The faults** (`seed.sh`, story `debug`, laid down once at first boot):

1. Names tagged by store (`basket:{<store>}:<customer>`): slot 9842 holds 2,400 of 4,800 keys, so kv2 holds 61.5% of the keys.
2. `visit_counters = 1`: the one key `stats:visits` (slot 1473, on kv1) takes a third of all commands, so kv1 answers 42%. (`--hotkeys` on kv1 names it first, with a counter of 35 against 7; the nodes run `maxmemory-policy allkeys-lfu` so that the tool works.)
3. An interrupted rebalance: kv1 and kv2 hold 4,096 slots, kv3 6,144 and kv4 2,048, and slot 14335 is left migrating from kv3 to kv4. `--cluster check` warns of the open slot.

Each fault shows on a different node, so the diagnosis is three findings.

**Checks:** the build's eight, with `slots-even` (3,600 to 4,600 on each node) in place of `slots-by-size`, and `baskets-safe` also requiring the visit count to be at least the 500,000 the story begins with.

**Wrong fixes** (12, all run; `captured/contract-debug.txt`): `tag-left`, `counter-left` (fails `no-node-busy` alone), `slots-left`, `open-slot-closed-only`, `rebalanced-over-open-slot` (slots moved by hand, the open slot never closed), `counter-deleted` (the hot key removed: the count starts from nothing), `tag-removed`, `renamed-not-moved`, `weighted-around-the-big-slot` (the node with the big slot given fewer slots: still over 40%, as the lesson says it must be), `padded-with-junk`, `flushed-and-empty`, `node-removed` (kv4 emptied and dropped).

**Contract, measured:** pristine fails four checks in 6 s; the solution applies in 7 s; passes after the restart; 12 wrong fixes fail. **295 s** of wall time.

**One thing seen once.** In that run `tag-left` also failed `baskets-safe` with "a basket is missing", which that fix should not cause. Three more runs of the same fix, with the check run four times each straight after it, said `ok` every time. I could not reproduce it or explain it; the machine was loaded. In a wrong-fix run it does no harm, and in a solution run it would be a CI failure. **Recommendation:** `baskets-safe` tries once more after two seconds before it reports a missing basket (a retry the content rules allow), and the builder runs the solution twenty times before the lab is `ready`.

**An accepted limit.** Two counters on two different nodes give a top share of 33.3% and pass: the rule is a number, and whatever meets it passes. With 8 counters about one layout in ten puts four on one node and fails; the reference uses 32.

### 8.3 Explain

**Prompt.** "A friend's company keeps every customer's orders in one database that is nearly full, and they plan to split it across six machines by `order date`. Explain, in your own words: what a partition key is and the three things you would test theirs against; what will go wrong with a date and what you would choose instead, for the question 'show me this customer's orders'; how they should decide which machine holds which key so that adding a seventh machine moves little, with the share that moves each way; what a hot partition is, two different causes, and why moving partitions around fixes one and not the other; and one limit a cloud database puts on a single partition."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `key-tests` | yes | many distinct values, load even across them, named in the common question; one field decides the partition |
| `date-goes-wrong` | yes | under range, every new order lands on the newest partition; a customer's orders are spread over all dates; choose the customer (with time inside), and say what that costs (a giant customer) |
| `moving-little` | yes | `hash mod 6` to `mod 7` moves about six in seven keys; a ring or fixed slots move about one in seven; virtual nodes or slots keep shares even |
| `hot-two-causes` | yes | two of: one key value far bigger than the rest, one record everyone touches, a key that only grows; rebalancing evens out many partitions and cannot split one key; the fix is the key or spreading the hot key |
| `a-cloud-limit` | no | for example DynamoDB's 3,000 read and 1,000 write units a second for a partition, or Cosmos DB's 20 GB for a logical partition; and that the cloud splits partitions for you but never chooses the key |

## 9. Review pool

Two or more per skill, most with a produced answer; `review_labs: [write-review-the-ticket-seller]` (25 minutes is long for a refresher: the builder may cut the design to eight elements for a review-only copy; section 12, question 7).

- `choose-the-key`: `mcq-key-for-chat`, `est-reads-of-one-item`, `mcq-tag-choice`, and review-only `mcq-tenant-key`, `typed-compound-key`, `est-months-to-full`.
- `choose-the-strategy`: `typed-directory`, `mcq-read-the-plan`, and review-only `est-partitions-needed`, `mcq-which-store-does-what`.
- `rehash-arithmetic`: `est-modulo-move`, `est-ring-move`, `est-weighted-slots`, `est-new-node-points`, `typed-slots`.
- `spot-the-hot-partition`: `est-hot-share`, `est-write-shards`, `mcq-sign-skew`, and review-only `mcq-adaptive-limit`.
- `plan-resharding`: `est-move-time`, `typed-open-slot`, and review-only `mcq-change-the-key`, `mcq-write-sharding-cost`.

## 10. Platform work needed first

**From `lab-base-ds`:**

| What | Package and version | Licence | Disk | Memory running | Boot |
| --- | --- | --- | --- | --- | --- |
| Valkey with its tools (already asked for) | `valkey-server`, `valkey-tools` 7.2.14+dfsg1-0ubuntu0.1 | BSD-3-Clause | with `eatmydata`, the image grew from 659 to 677 MB as Docker reports it | 14 to 15 MB a node (four: 59 MB); the store's own data 2.3 MB | the five-machine lab is booted and seeded in 8 s |
| **`eatmydata`** (new) | 131-1ubuntu1, Ubuntu's archive | GPL-3 | 21 KB | none | |
| PostgreSQL (already asked for) | `postgresql-16` 16.16-0ubuntu0.24.04.1 | PostgreSQL Licence | my image with it and the seeded database was 1.05 GB (44 MB of programs, 80 MB of data directory, the rest its dependencies) | 70 MB summed over its processes, idle | not timed |

| # | What | Why, and the smallest version |
| --- | --- | --- |
| P1 | **A `valkey@.service` that can run a cluster node**: its own data folder per machine (`--dir /var/lib/valkey-lab/%i`, or `/var/lib/valkey` in `lab-enter`'s list, as the latency brief's B1 asks), a config a lab can replace (`cluster-enabled yes`, `appendonly yes`), and **the server started under `eatmydata`** | Without it every slot move waits for four `fsync`s on Docker Desktop: nine minutes for a rebalance that takes seven seconds with it (fact 30). The files are still written; both contracts passed the restart trial. If the base's builder would rather not wrap every lab's Valkey, make it a drop-in this topic's labs add. |
| P2 | `design-check`: `fal-check` with its words read from a file (or from the reference, as the fallacies brief's question 4 recommends) and sentences that say "flaw" | One checker for the fallacies build, this topic's write lab and Checkpoint 5's part 3. The prototype's change is nine lines. |
| P3 | Two figures, `partition-strategies` and `hash-ring` (with `ring.ts` and tests) | section 4 |
| P4 | A `SITES` line for `valkey.io` in `tools/import_reading.py` | resource 0 is copied |
| P5 | Nothing in the validator. `ceil` and `max` are already allowed in an estimate's working. | |

`shop-baskets` belongs to this topic's labs, not the base. It is sealed; the seed script should remove itself after first boot in the debug (question 5).

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes:** lesson 32 (4,200 words at 130 a minute), copied reading 4, 32 quick questions 48, worked example 35, fill-in 20, write 25, build 50, debug 45, explain 20: **279**. **No lab was timed by a person working from its prompt**; the lab minutes are estimates (the build's reference is six commands and one file edit; its difficulty is deciding them).
- **CI container time:** build **358 s measured**, debug **295 s measured** (both with twelve wrong fixes, on a machine other designers were loading); worked example about 2 minutes, fill-in about 2, write about 1 (estimates). About 16 minutes for the topic, 12 after the trims in section 8.1.
- **Image:** 677 MB for a basket-store lab (18 MB over the network base); the PostgreSQL lab depends on what the shared base already carries.

## 12. Open questions, each with a recommendation

1. **Fixed slots are not consistent hashing**, and Valkey says so (fact 20), while the spec's line names consistent hashing. **Recommendation:** teach the ring on paper, in the figure and in estimates, and slots on the real system, as the directory form of the same aim. No real ring was tried (Cassandra is too heavy for these labs).
2. **Overlap with replication (56).** A real cluster gives each partition replicas; mine has none, so a dead node loses a quarter of the baskets. **Recommendation:** keep the nodes bare here and say so in the lesson; topic 56 may add replicas to this same cluster.
3. **Overlap with caching (60).** The puzzle is a cache losing 80% of its keys. **Recommendation:** this topic owns "which node holds the key and what moves"; topic 60 owns what a miss costs, and stampedes.
4. **Estimation (50) and the checkpoint.** Estimation's `mcq-how-exact` says "sharded" before this topic defines it: one clause there. **For Checkpoint 5's part 3 to be fair**, this topic must have taught the three signs on paper with a sum for the hot share (ideas 13 and 14, `est-hot-share`, the write lab), and the checkpoint's design must *state* any limit it relies on. The checkpoint's word should be `hot-partition` for all three causes.
5. **A learner with `sudo` can read or replace the checker's helpers** (`shop-baskets verify`, the seed script), as in Module 4's threat-model labs. **Recommendation:** seal them (done), remove the seed script after first boot, and accept the rest.
6. **Is filling gaps in SQL "programming"?** The fill-in asks for seven words in a file of table definitions. **Recommendation:** it is configuration, and `psql` was used in Module 4; keep it. If the critic disagrees, it becomes a second worked example and the topic needs another fill-in.
7. **The review lab is long, and it is paper.** **Recommendation:** add a sixth lab only if the critic wants a doing refresher: `write-make-room` (story `example`, 12 minutes: add kv4 with half a share, lose nothing), whose every mechanic ran in the contracts.
8. **The sheet format on this topic.** A resharding plan read and summed correctly under the estimation prototype's `sheet-check`, and a wrong share and a wrong conversion were each caught on their line (`prototypes/sheet/`). **It lacks** "the larger of two" and rounding up (`max`, `ceil`), which a partition count needs. **Recommendation:** no sheet lab here; if Checkpoint 5's sheet asks for a partition count, the checker gains those two.
9. **The word "partition".** This topic's glossary owns `partition`; whoever defines `network partition` keeps the phrase (the longest match wins).
10. **Thresholds.** 40% separates every wrong fix tried (41% and up) from the reference (about 29% in the build, 25 to 30% in the debug). The debug's kv1 starts at 41.9%, close to the line: the builder keeps the line at 40% or makes the story's counter hotter.

## 13. Not verified

- **Three of the five labs were not run as labs.** The worked example's commands were run and captured, except the weight of 1.5 and `--cluster create` on a throwaway pair; its checks and wrong fixes are designs. The fill-in's SQL ran in `psql`; its gaps, checks and wrong fixes did not. The write lab's checker ran on the host, not in a container, and `design.md` exists only as the table in section 7.3.
- **No contract ran under the real `tools/labcheck.py`**, only under `contract.py`, which copies it. Nothing ran on GitHub's runner; `eatmydata` under `lab-enter` is tried on Docker Desktop only.
- **The one unexplained "a basket is missing"** (section 8.2).
- **Learner minutes**: no lab was done from its prompt by a person.
- **Not read:** Kleppmann's chapter 6; Karger and others' 1997 paper (fetched as a PDF, not searched as text); the licence names on the Google Cloud and Microsoft Learn pages; each cloud's page for its hot-partition tool (Key Visualizer is named from Bigtable's menu only). DynamoDB's item-size and item-collection limits were not found in the quotas page's text, so no item uses them.
- **Estimates were worked by hand**, not by the validator: `make_variant.py` will prove each. `est-weighted-slots`' variants are rounded to two places and need "within 1%".
- Discord's post is an engineering account, not a post-incident review of one dated outage.
