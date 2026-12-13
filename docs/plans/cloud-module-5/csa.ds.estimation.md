# Writing brief: `csa.ds.estimation` (topic 50), Estimation

Design only; nothing here is in the repository. Sources were read on 2026-12-12 and each fact carries its URL. Lab mechanics marked **tried** ran on 2026-12-12 in Docker Desktop 29.10.1 (kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in plain containers started as `labcheck` starts a plain lab (`docker run -d --name … --hostname lab IMAGE`, checks as root with `docker exec`, the solution as `learner`); every container and image made (`m5proto-est-*`) was removed afterwards. Prototype files are under `prototypes/` beside this brief:

| Path | What |
| --- | --- |
| `prototypes/base/sheet-check` | The checker, 739 lines of Python 3.12, standard library only. Its docstring is `sheet-check --help`. |
| `prototypes/base/Dockerfile` | The base: Module 3's plain `RUN` line and the checker. |
| `prototypes/build-bikes/` | The build: `brief.md`, `prices.md`, `ref.json` (the reference), `solution.est`, `checks.yaml`, `solution.sh`, 40 `wrong/*.sh`, `cases/` (the same sheets as files), `contract-run.txt`. |
| `prototypes/debug-doorbells/` | The debug: the same set, with `seed.est` (the colleague's sheet) and 10 `wrong/*.sh`. |
| `prototypes/contract.py` | Stands in for `labcheck test` outside the repository: pristine, solution, restart, every wrong fix. |
| `prototypes/make_cases.py`, `run_cases.py`, `fuzz.py`, `sheet_fill.py` | The wrong sheets and cheats, which part refuses each, a crash fuzz, and an author's tool that works every `calc` number out from its sum. |
| `prototypes/estimates.py`, `estimates-table.md` | Every estimate item of section 7 worked out in exact fractions, three sets each, with the validator's tolerance rules applied. |

This topic opens Module 5, so its lesson's first screen also introduces the module (section 4, idea 0).

## 1. What the learner will be able to do

1. Move between **powers of ten and powers of two** and between units without a table: thousand, million, billion; KB to PB; 2¹⁰ ≈ 10³; bits and bytes; GB and GiB; seconds in a day, a month and a year. Say a number in one significant figure and a power of ten.
2. Turn "users" into **requests per second**: daily users, requests each, the average rate, and the busiest hour's rate from a peak factor or from the share of the day that hour carries; split reads from writes.
3. Size **storage**: items × size × how long they are kept × how many copies, with growth, in the unit the bill uses.
4. Size **bandwidth**: bytes per request × requests per second × 8, in Mbit/s; and a month's data out in GB.
5. Turn those into a **monthly cost from a price sheet**: say what each line is billed on (GB stored each month, requests, GB moved, hours), use 730 hours for a month, take off a free allowance, and say which line of the bill is the biggest.
6. **Check an estimate** before anyone else does: carry the units through every sum, say which numbers are facts and which are assumptions, cross-check per user, pick the number the question asks for (active, not registered; the peak, not the average), and say how exact the answer needs to be.

All of it "within a factor of 2" from a one-paragraph brief (the spec's line), which this brief reads as: every assumption stated and inside what the brief supports, and the arithmetic from those assumptions right within 25% (15% for a bill).

**The six-month core**, which the review pool is built around:

- A day is 86,400 seconds, about 10⁵. So a million a day is about 12 a second, and a rate per second times 86,400 is a day's worth. A month is 730 hours, about 2.6 million seconds. A year is about 31.5 million seconds.
- 2¹⁰ is 1,024, about 10³. So 2²⁰ is about a million, 2³⁰ about a billion, 2⁴⁰ about a trillion. A GiB is 2³⁰ bytes, 7% more than a GB of 10⁹.
- Links are sold in bits a second, files are measured in bytes: divide by 8, or multiply.
- Average rate = a day's requests ÷ 86,400. Peak = average × peak factor. An hour that carries 20% of the day is 0.20 × 24 = 4.8 times an average hour.
- Storage = items a day × size × days kept × copies. Bandwidth = requests a second × bytes each × 8.
- A bill is a sum of lines, each a quantity times a price in the price's own unit: GB-months, millions of requests, GB out, hours. Find the biggest line first.
- An estimate is a list of facts, assumptions and sums, with units on every line. If the units don't cancel to what the question asks for, the number is wrong, whatever it is.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.m3.checkpoint]`, as the generated outline has it. The topic needs nothing from Module 4. Section 2 of the designers' brief says the learner has passed Modules 1 to 4; if the plan makes Module 5 wait for Checkpoint 4, that is a module-order decision and not something this topic needs.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.hw.cores-memory` | GB and GiB in its lesson (searched 2026-12-12: the lesson uses GiB; no glossary in the track defines it, so this topic's glossary does); **headroom** and **vCPU** (its glossary); "per hour" instance prices in its estimates. |
| `csa.hw.disks`, `csa.linux.storage` | IOPS and throughput in MB/s (their glossaries own **IOPS**); `df -h` and the power-of-two sizes it prints. |
| `csa.net.congestion`, `csa.net.transport` | Mbit/s on a link, measured with real tools; the learner has seen a throughput number. "Bandwidth" has no glossary entry in the track (searched: only `bandwidth-delay product`), so this topic defines it. |
| `csa.net.http-semantics`, `csa.net.load-balancing` | a request and a response; **CDN** (owned there); `est-n-plus-one` and `est-capacity-after-loss` already ask for server counts, so this topic never does. |
| `csa.sec.audit` | `est-trail-size` (events × bytes × days) is the same sum as this topic's storage sum: the lesson says "you did this once for an audit trail". Audit owns **retention**. |
| `csa.linux.scripting` | `nano`, a text file with one fact a line. Nothing else: the learner writes no script here. |
| `csa.sec.threat-modeling` | a structured text file checked by a tool that prints `ok` or one sentence (`tm-check`). The estimate sheet is the same idea, so the onboarding note is two sentences. |

**Terms this topic defines** (its `glossary.yaml`): back-of-the-envelope estimate (alias: napkin estimate); order of magnitude; significant figure; binary prefix, with **GiB** (aliases gibibyte, MiB, TiB); requests per second (aliases RPS, QPS); daily active users (alias DAU); peak factor (alias peak-to-average ratio); read-to-write ratio; bandwidth (one line, "how much data a link or a service moves each second, in bits"); data out (alias egress); GB-month; pricing dimension (what a service is billed on); free allowance; price sheet; assumption (in an estimate: a number you chose, with its reason); estimate sheet.

**Terms it needs and leaves to others:**

| Term | Owner | What this topic says |
| --- | --- | --- |
| latency, percentile | `csa.ds.latency` (51) | nothing. No latency number appears in this topic: the "numbers everyone should know" table is 51's. |
| headroom, utilization, Little's law, "how many servers" | `csa.ds.capacity` (64) and `csa.hw.cores-memory` | one sentence: "how much spare to buy on top of the peak is Capacity's subject; here you find the peak". |
| replica, replication factor | `csa.ds.replication` (56) | "copies": the brief says "3 copies of everything", and the lesson says the reason is topic 56's. |
| cache hit ratio | `csa.ds.caching` (60) | one estimate uses "a share of requests never reach the servers" without the word cache. |
| SLA, nines | `csa.ds.availability` (53) | nothing. |
| retention | `csa.sec.audit` | used as defined there. |
| commitment discounts, reserved and spot prices, FinOps | Module 23 | one sentence: the price sheet here is pay-as-you-go. |

**Disagreement with section 7's split:** none on ownership. One addition: the split gives "sanity checks" to this topic, and the strongest sanity check is dimensional (units carried through a sum). That makes **units** the spine of the topic and of the checker, which the later topics inherit: 51's budgets are sums in ms, 53's are shares, 64's are rates. See section 12, question 6.

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `powers-and-units` | Powers of ten and two, 2¹⁰ ≈ 10³; SI and binary prefixes, GB against GiB; bits against bytes; seconds in a day, hours in a month; converting a rate per second to a day or a month and back; one significant figure and a power of ten. **A calculation skill: five estimates.** |
| `request-rate` | Daily active users (not registered) × requests each ÷ 86,400; peak from a factor or from the busiest hour's share; reads and writes from a ratio. **Five estimates.** |
| `storage-sizing` | Items × size × days kept × copies; rows × bytes; growth by doubling; the unit the answer is wanted in. **Four estimates.** |
| `bandwidth` | Requests a second × size × 8 in Mbit/s; many streams at once; a month's data out in GB; how long a copy takes over a link. **Four estimates.** |
| `cost-from-prices` | Reading a price sheet; what each service is billed on; GB-months, per million requests, per GB out with a free allowance, per hour with 730 hours; adding the lines; the three clouds' units and what each calls the line. **Five estimates and two with real, dated prices.** |
| `sanity-checks` | Carrying units through a sum; fact or assumption; the cross-check per user; the biggest line of a bill; spotting an answer that is a thousand or eight times out; how exact to be. Proven mainly on the sheet (the `sums` and `facts` checks) and in the debug. **Two estimates, five judgement items.** |

Six skills. Each is taught in the lesson, practised on the ladder before a proof asks for it (section 7.8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words, standing on its own text, in three parts of about 30 minutes cut at its questions (ADR-0025). No reading is assigned: the two candidates that may be copied are tables, not teaching (section 6). The learner may use a calculator throughout and the lesson says so (ADR-0024): the skill is setting up the sum.

**`<Puzzle>` (draft, 23 words; answer 96 words):**

```mdx
<Puzzle question="A shop takes a million orders a day. If they arrived evenly, about how many would that be each second?">

About 12. A day has 24 × 60 × 60 = 86,400 seconds, which is close to 100,000, so a million a day is roughly ten a second. Most people guess hundreds or thousands, because "a million" sounds like a lot and a day sounds short. It works the other way too: one request a second, kept up all day, is 86,400 requests. An architect carries that one number around and uses it many times a week. The orders won't arrive evenly, though, and the busiest hour is what the shop must be built for. That is this lesson.

</Puzzle>
```

**Part 1: numbers you can carry (about 1,400 words)**

0. **What Module 5 is (lesson only, 150 words, right after the puzzle).** Until now every topic was about one machine, one network or one sign-in. From here the system is many machines that must agree, and most of what goes wrong is arithmetic nobody did or a failure nobody pictured. The module's order: three topics of arithmetic (this one, latency, concurrency), availability, then how data is kept on many machines, then how systems survive failure, ending in capacity and a design on a napkin. Why arithmetic first: every later topic asks "how many, how big, how fast", and an architect is the person in the room who can answer within a factor of two before the meeting ends.
1. **Why estimate, and how good is good enough.** An estimate decides between designs: 12 orders a second fits one database; 12,000 doesn't. So the first digit and the power of ten are what matter. **Order of magnitude** and **significant figure** defined. Write 86,400 as 9 × 10⁴ or "about 10⁵". Being within a factor of 2 is a pass for a design choice; a bill wants better (within 15%), and the lesson returns to that in part 3.
2. **Powers of ten and their names.** Thousand 10³ (k, kilo), million 10⁶ (M, mega), billion 10⁹ (G, giga), trillion 10¹² (T, tera), then peta. Multiplying is adding exponents: 2 million users × 30 requests = 6 × 10⁷. A table of five rows, in the lesson's own words.
3. **Powers of two, and the 7% trap.** Computers count in twos, so sizes come as 2¹⁰ = 1,024, "about a thousand". Ten doublings is a thousand, twenty a million, thirty a billion, forty a trillion (fact 13). The **binary prefixes**: KiB, MiB, GiB, TiB (fact 11). A GiB is 2³⁰ = 1,073,741,824 bytes, 7.4% more than a GB of 10⁹; a TiB is 10% more than a TB. Where it bites: a "500 GB" disk shows as 466 GiB (the learner saw this in `df -h`), and all three clouds bill storage in binary gigabytes while calling them GB (facts 7 to 9). For a napkin the gap is inside the noise; for a bill of petabytes it is 13%. `<Check item="est-two-to-ten" />`
4. **Bits and bytes.** Links are sold in bits a second (Mbit/s, Gbit/s), files are sized in bytes. Eight bits to a byte, so a 200 Mbit/s link moves 25 MB a second. The single most common factor-of-8 mistake in a design review. `<Check item="est-mbit-to-mbyte" />`
5. **Time.** 60 × 60 × 24 = 86,400 seconds in a day, about 10⁵. A month is billed as 730 hours (365 × 24 ÷ 12; facts 10), which is 2.628 million seconds; a year is 31.5 million. Three rules that fall out: per second × 86,400 = per day; a million a day ≈ 12 a second; one a second ≈ 2.6 million a month. `<Check item="est-million-a-day" />`
6. **Carry the units.** The lesson's central habit. Write every number with what it counts and "per" what: `2,000,000 people`, `30 requests/person/day`. Multiply and the units multiply; "people" cancels and leaves requests/day. Divide by 86,400 s/day and "day" cancels. If what is left isn't what the question asked for, the sum is wrong before any digit is checked. One worked line shown as a fraction with the cancelling drawn. `<Figure name="units-cancel" … />` (new drawing, below).

**Part 2: load, storage and bandwidth (about 1,400 words)**

7. **From users to requests a second.** The shop's own numbers. **Daily active users**, not registered accounts: the number that makes requests today. Requests each a day (a page is many requests; the brief will say). Average = users × each ÷ 86,400. `<Check item="est-users-to-rps" />`
8. **The peak.** Nobody builds for the average: traffic follows the day. The **peak factor** is the busiest hour over the average hour. Two ways a brief gives it: as a factor ("three times"), or as a share ("a fifth of the day's orders come between 12 and 1"): an hour holds 1/24 of an even day, so 20% is 0.20 × 24 = 4.8 times. Derived in the text, no rule of thumb asserted. What to do when the brief gives neither: say so, choose inside what the brief's words support, and write the reason. `<Check item="est-peak-factor" />` `<Figure name="day-of-traffic" … />` (new, to try, below).
9. **Reads and writes.** A **read-to-write ratio** of 9 to 1 means one request in ten is a write, not one in nine. Why it matters: writes are what the database, the queue and the storage bill see. One sentence each; the mechanisms are topics 56, 60 and 61.
10. **Storage.** Items a day × size × days kept × copies. Each factor is a place people lose a factor: the day (not the second), **retention** (audit's word), copies (why there are three is topic 56's). "You did this sum once for an audit trail." Rows × bytes for a database. Growth: doubling every year for three years is × 8, not × 6. `<Check item="est-kept-and-copied" />`
11. **Bandwidth.** Requests a second × bytes each × 8 = bits a second, at the peak. A month's **data out** is the same traffic added up: requests a day × bytes × 30, in GB, which is what the bill wants. The same story gives both numbers and they are different sums. `<Check item="est-peak-bandwidth" />`

`<Story>` here (the incident is about a load estimate):

- **Title:** "Pokémon GO's launch, 2016: fifty times the target".
- **Source:** Luke Stone (Director of Customer Reliability Engineering, Google), "Bringing Pokémon GO to life on Google Cloud", Google Cloud Blog, 29 September 2016, https://cloud.google.com/blog/products/containers-kubernetes/bringing-pokemon-go-to-life-on-google-cloud . **Read by the designer on 2026-12-12** (fact 17). `license="linked, not copied"` (the page states no licence).
- **What the story may say (all in the source):** the teams planned for a target load and a worst case of about five times that; within 15 minutes of the launch in Australia and New Zealand traffic passed expectations; it reached 50 times the target, ten times the worst case; Google's engineers added capacity, the cluster was upgraded to take more than a thousand more nodes before the Japan launch, and the load balancer was replaced; Japan then launched without incident. The source gives no absolute numbers and the story must not invent any.
- **The lesson to keep:** the arithmetic was not the failure. The input was: one assumption (how many people would play) carried the whole estimate. So an estimate names its assumptions, says which one the answer leans on hardest, and the design says what happens at ten times that.
- **Backup incident** if the writer prefers a public-sector one: HealthCare.gov, 1 October 2013, 250,000 concurrent users, "much greater than the planned capacity", outages within 2 hours (HHS OIG, OEI-06-14-00350, PDF page 40; fact 18). The planned capacity is not given there as a number, so the story could not state one.

**Part 3: the bill, and checking yourself (about 1,400 words)**

12. **Reading a price sheet.** A **pricing dimension** is what a service is billed on. The five that cover most of a bill, each with its unit: GB stored each month (**GB-month**), requests (per thousand, ten thousand or million), GB moved out (**data out**), hours a server runs (730 in a month), and operations on storage. A made-up sheet of four lines (the labs' "Northwind Cloud") worked through: each line is a quantity in the price's own unit times the price. `<Check item="est-storage-bill" />`
13. **Where the clouds differ** (facts 1 to 10, a table in the lesson, each price dated 2026-12-12 and marked as a number that will change):

    | | AWS | Azure | Google Cloud |
    | --- | --- | --- | --- |
    | Object storage, first tier, a US region | S3 Standard, $0.023 per GB-month | Blob Hot LRS, $0.0208 per GB-month | Cloud Storage Standard, $0.02 per GiB-month |
    | What a "GB" is on the bill | 2³⁰ bytes, called GB | 2³⁰ bytes, called GB | 2³⁰ bytes, called GiB |
    | Requests | PUT $0.005 per 1,000; GET $0.0004 per 1,000 | write $0.05 per 10,000; read $0.004 per 10,000 | (not read: say so or look it up) |
    | Data out to the internet, first paid tier | $0.09 per GB after 100 GB free each month | $0.087 per GB after 100 GB free | Premium tier $0.12 per GiB after 1 GiB free |
    | Hours in a month | 730 (its calculator's stated assumption) | 730 (pricing-page footnote) | (not read) |

    The points: the units differ (per 1,000 against per 10,000: a factor of ten waiting to happen), the storage prices are within 15% of each other, and data out costs four to six times what storing the same gigabyte for a month does, so a design that serves its data many times is priced by its traffic. The **free allowance** is taken off before the price applies. Each cloud's calculator is named (AWS Pricing Calculator, Azure pricing calculator, Google Cloud pricing calculator) as the tool for the second pass; the napkin is the first.
14. **Add the lines, then look at them.** The total matters less than its shape: which line is biggest, and what would double it. `<Check item="est-share-of-the-bill" />` is left for the ladder; the lesson shows one bill of three lines.
15. **Facts, assumptions and sums.** Every number on a napkin is one of three things: the brief said it, you chose it (and say why), or you worked it out from the two. A reviewer reads the assumptions first. `<Check item="mcq-fact-or-assumption" />`
16. **Four checks before you show anyone.** (a) Units: does every sum come out in what it claims? (b) Per user: divide the total by the users; is 30 MB of photos a user a year believable? (c) The neighbours: is the peak above the average, the year above the month? (d) The question: did it ask for the peak or the average, active or registered, bits or bytes? Then how exact: a design choice needs the power of ten; a bill needs two digits and real conversions (730, not "about 700").
17. **The estimate sheet (150 words, leading into the worked example).** The same napkin as a text file the labs can check: `given`, `assume`, `calc`, `answer`, one number a line with its unit, each `calc` showing its sum. The checker is "a colleague who checks your units and your arithmetic and knows nothing about the brief": it tells you where a sum doesn't follow, and only the lab's checks know whether the answer is right.

**`<Check>` items placed (eight):** `est-two-to-ten`, `est-mbit-to-mbyte`, `est-million-a-day`, `est-users-to-rps`, `est-peak-factor`, `est-kept-and-copied`, `est-peak-bandwidth`, `est-storage-bill`, and `mcq-fact-or-assumption` if the writer wants a ninth and drops one estimate. Each tests the paragraph above it and nothing else.

**`<Figure>` ideas (two; neither exists in `web/src/figures/`, where 33 figures and no chart of traffic were found on 2026-12-12):**

1. **`day-of-traffic`, to try.** A day's requests as 24 bars. Sliders: daily users (10,000 to 10 million, on a log scale), requests each (1 to 100), and "how peaky" (the busiest hour's share, 5% to 30%). It shows the average line, the busiest bar, and in words under it: "694 a second on average; 3,333 a second in the busiest hour; peak factor 4.8". Its sums go in a file of their own with tests (`traffic.ts`), as `growth.ts` does for `compound-growth`. The lesson's numbers (2,000,000 users, 30 requests, 20%) are the starting position, so the picture and the words agree.
2. **`units-cancel`, a drawing.** The lesson's line `2,000,000 people × 30 requests/person/day ÷ 86,400 s/day` set as fractions, with "people" and "day" struck through in the series colours and `requests/s` left standing. Alt text of about 40 words.

**`<Recap>`:** the six-month core of section 1, as seven bullets.

## 5. Verified facts

All read on 2026-12-12. **How they were read:** facts 1 to 16 and 18 were read by a research agent working for this designer, which reported the URL, the figure and a quotation for each; the three clouds' pricing pages fill their tables with JavaScript, so it read the figures from the data embedded in each page or from the provider's own price feed that the page loads, and says so per fact. Fact 17 was read again by the designer directly. The writer re-reads every price on the day of writing (section "Not verified").

| # | Claim | Source |
| --- | --- | --- |
| 1 | Amazon S3 Standard, US East (N. Virginia): **$0.023 per GB-month** for the first 50 TB (then $0.022, $0.021); PUT, COPY, POST, LIST **$0.005 per 1,000**; GET **$0.0004 per 1,000** ("S3 GET requests from the S3 Standard storage class cost $0.0004 per 1,000 requests"). Read from the page's price feed, published 2026-12-10. | https://aws.amazon.com/s3/pricing/ (feed: https://b0.p.awsstatic.com/pricing/2.0/meteredUnitMaps/s3/USD/current/s3.json) |
| 2 | Azure Blob Storage, Hot, LRS, East US, pay-as-you-go: **$0.0208 per GB a month** for the first 50 TB; write operations **$0.05 per 10,000**; read operations **$0.004 per 10,000**. The page's figures were matched to "Hot LRS" through Microsoft's Retail Prices API, because the raw page doesn't label the table. | https://azure.microsoft.com/en-us/pricing/details/storage/blobs/ ; https://prices.azure.com/api/retail/prices |
| 3 | Google Cloud Storage, Standard, Iowa (us-central1) and South Carolina (us-east1): **$0.02 per GiB a month** ("$0.02 / 1 gibibyte month"). | https://cloud.google.com/storage/pricing |
| 4 | AWS data transfer out to the internet, US East: **$0.09 per GB** for the first paid tier (to 10 TB; then $0.085, $0.07, $0.05); "AWS customers receive 100GB of data transfer out to the internet free each month, aggregated across all AWS Services and Regions (except China and GovCloud)." | https://aws.amazon.com/ec2/pricing/on-demand/ ; https://aws.amazon.com/s3/pricing/ (feed: …/datatransfer/USD/current/datatransfer.json, dated 2026-12-10) |
| 5 | Azure bandwidth, from North America or Europe to any destination: **$0.087 per GB** in the "Next 10 TB/Month" column; "Azure already offers the first 100 GB/month of egressed data for free." Which routing option the table is for was not confirmed. | https://azure.microsoft.com/en-us/pricing/details/bandwidth/ |
| 6 | Google Cloud Premium Tier, data out from Iowa to North America: first 1 GiB free, then **$0.12 per GiB** to 1,024 GiB ($0.11 to 10,240 GiB, $0.08 above). Standard Tier has "First 200 GiB per month free". Only the default region's table was read. | https://cloud.google.com/vpc/network-pricing |
| 7 | AWS: "Amazon S3 storage usage is calculated in binary gigabytes (GB), where 1 GB is 2^30 bytes". | https://aws.amazon.com/s3/pricing/ |
| 8 | Azure: "Azure Blob Storage usage is calculated in binary Gigabytes (GB), where 1 GB = 2^30 bytes". | https://azure.microsoft.com/en-us/pricing/details/storage/blobs/ |
| 9 | Google: "Storage and network usage are calculated in JEDEC binary gigabytes (GB), also known as IEC gibibytes (GiB), where 1 JEDEC GB is 2^30 bytes." | https://cloud.google.com/storage/pricing |
| 10 | Hours in a month: AWS's calculator "assumes 730 hours in a month, (365 days in a year x 24 hours in a day / 12 months in year)"; Azure's blob pricing page has the footnote "Monthly cost based on 730 hours." | https://aws.amazon.com/calculator/calculator-assumptions/ ; https://azure.microsoft.com/en-us/pricing/details/storage/blobs/ |
| 11 | Binary prefixes: kibi (Ki) 2¹⁰, mebi (Mi) 2²⁰, gibi (Gi) 2³⁰; "1 GiB = 2^30 B = 1 073 741 824 B" and "1 GB = 10^9 B = 1 000 000 000 B"; the binary prefixes "are not part of the International System of Units (SI)". The page does not say SI prefixes "strictly" mean powers of ten in those words, so the lesson doesn't either. | https://physics.nist.gov/cuu/Units/binary.html |
| 12 | donnemartin/system-design-primer is **CC BY 4.0** (its README's "License" section and LICENSE.txt). Its appendix has "Powers of two table" (8 rows, 2⁷ to 2⁴⁰, labelling 2³⁰ "1 GB") and "Latency numbers every programmer should know"; about 409 words, mostly two tables. | https://github.com/donnemartin/system-design-primer |
| 13 | sirupsen/napkin-math is **MIT** (its LICENSE file). Its "Cost Numbers" table, "Approximate numbers that should be consistent between Cloud providers": CPU 1 vCPU $30 a month; memory 1 GB $2.5; blob storage 1 GB $0.02; internet egress 1 GB $0.1; CDN egress 1 GB $0.08. | https://github.com/sirupsen/napkin-math |
| 14 | The Google SRE book's pages carry "Copyright © 2017 Google, Inc. Published by O'Reilly Media, Inc. Licensed under CC BY-NC-ND 4.0". No Derivatives is not on the list in `tools/reading_html.py` ("no derivatives … stay links", content/README.md), so the book is linked and never copied or excerpted. | https://sre.google/sre-book/table-of-contents/ |
| 15 | Jeff Dean's "Numbers Everyone Should Know" is slide 24 of his LADIS 2009 keynote (74 pages, reachable). They are latency numbers, so they are topic 51's; this topic doesn't use them. They differ from the system-design-primer's later table (for example compressing 1 KB: 3,000 ns against 10,000 ns), which topic 51's designer will have to choose between. | https://www.cs.cornell.edu/projects/ladis2009/talks/dean-keynote-ladis2009.pdf |
| 16 | Three videos on back-of-the-envelope estimation answer YouTube's oEmbed address with 200 (so they may be embedded): ByteByteGo, "Back-Of-The-Envelope Estimation / Capacity Planning", 8:31, 2022-09-13 (`watch?v=UC5xf8FbdJc`); Last Minute Lecture, 14:15 (`watch?v=jl2npmtIPIA`); udaykiran.tech, 14:56 (`watch?v=tOCmBbVdR9A`). **None was watched.** | https://www.youtube.com/oembed?format=json&url=… |
| 17 | Pokémon GO: "the teams targeted 1X player traffic, with a worst-case estimate of roughly 5X this target"; "Pokémon GO's popularity quickly surged player traffic to 50X the initial target, ten times the worst-case estimate"; "Within 15 minutes of launching in Australia and New Zealand, player traffic surged well past Niantic's expectations"; Google "provisioned extra capacity on behalf of Niantic"; an upgrade of GKE "that would allow for more than a thousand additional nodes" before Japan; the Network Load Balancer replaced by the HTTP/S Load Balancer. The multiples are of Cloud Datastore traffic; no absolute figure is given. Luke Stone, 29 September 2016. No licence stated. **Read by the designer.** | https://cloud.google.com/blog/products/containers-kubernetes/bringing-pokemon-go-to-life-on-google-cloud |
| 18 | HealthCare.gov: "On October 1, 2013, HealthCare.gov experienced 250,000 concurrent users, much greater than the planned capacity. Website outages began within 2 hours of launch"; "only six consumers were able to submit an application and select a plan on the first day". The report gives no number for the planned capacity (it cites a newspaper for "five times the number of simultaneous users anticipated"). | HHS OIG, OEI-06-14-00350, PDF page 40: https://oig.hhs.gov/oei/reports/oei-06-14-00350.pdf |
| 19 | **Tried:** the estimate-sheet checker and both prototype labs (sections 7.9, 8.1, 8.2). | `prototypes/` |

**Formulas, each derived and worked once in exact arithmetic** (these are arithmetic, so they are derived here and need no citation):

| Formula | Why | Worked |
| --- | --- | --- |
| seconds in a day = 24 × 60 × 60 | hours × minutes × seconds | 86,400 |
| seconds in a billing month = 730 × 3,600 | fact 10's 730 hours | 2,628,000 |
| seconds in a year = 365 × 86,400 | | 31,536,000 |
| 2¹⁰ = 1,024, so 2^(10n) ≈ 10^(3n) | 1,024 is 2.4% over 1,000; the error compounds | 2³⁰ = 1,073,741,824, 7.4% over 10⁹; 2⁴⁰ = 1,099,511,627,776, 10.0% over 10¹² |
| GB to GiB = GB × 10⁹ ÷ 2³⁰ | fact 11 | 500 × 10⁹ ÷ 1,073,741,824 = 465.66 GiB |
| average rate = users × requests each a day ÷ 86,400 | a day's total spread over its seconds | 2,000,000 × 30 ÷ 86,400 = 694.4 a second |
| peak factor from a share = share × 24 | an even hour carries 1/24 of the day, so an hour carrying a share s is s ÷ (1/24) times it | 0.20 × 24 = 4.8 |
| busiest hour's rate = day's total × share ÷ 3,600 | that hour's count over its seconds | 432,000 × 0.20 ÷ 3,600 = 24 a second (and 432,000 ÷ 86,400 × 4.8 = 24) |
| writes = total ÷ (reads to one write + 1) | r reads and 1 write make r + 1 requests | 9,000 ÷ (9 + 1) = 900 |
| storage = items a day × size × days kept × copies | each factor is a count of the one before | 500 GB × 90 × 3 = 135,000 GB = 135 TB |
| bandwidth in bit/s = requests a second × bytes each × 8 | 8 bits to a byte | 500 × 200 KB × 8 = 800,000 kbit/s = 800 Mbit/s |
| a month's data out = requests a day × bytes each × days | | 2,000,000 × 1.5 MB × 30 = 90,000,000 MB = 90,000 GB |
| time to copy = bytes × 8 ÷ link rate | | 10 TB = 8 × 10¹³ bits; ÷ 10⁹ bit/s = 80,000 s = 22.2 hours |
| a bill line = (quantity − free allowance) × price, in the price's unit | | (2,600 − 100) GB × $0.09 = $225.00 |
| requests bill = rate × 3,600 × 730 ÷ 10⁶ × price per million | a month of seconds, counted in millions | 150 × 2,628,000 ÷ 10⁶ × $0.40 = $157.68 |

**Where sources disagree.** (a) *The month.* 30 days (720 hours), 730 hours and 30.44 days are all in use; this topic uses 730 hours wherever a price is per hour or a rate is per second, because two clouds' own calculators do (fact 10), and 30 days where a brief counts days. Every tolerance in the topic is at least 5% where the choice can show, so either passes (720 against 730 is 1.4%). (b) *The gigabyte.* All three clouds bill binary gigabytes; two call them GB (facts 7 to 9). The topic's estimates use decimal GB (1 GB = 1,000 MB) and say so in each prompt, as `csa.sec.audit`'s `est-trail-size` does, and one item (`est-gb-to-gib`) is about the gap. No bill item's tolerance is tighter than the 7.4% gap except where the prompt fixes the unit. (c) *"Rule of thumb" peak factors* (two to ten times) appear all over the web with no source; this topic asserts none. A peak factor is always given by the brief, derived from a share, or an assumption the brief's words bound.

## 6. Resources

The lesson stands alone (ADR-0031, step 3), so every page is `optional: true` and out of `estimated_minutes`. **`resources[0]` is linked, not brought in:** the two candidates whose licences would allow a copy are tables of numbers with a sentence around them, which the lesson already carries in its own words, and half of the first one is latency numbers that belong to topic 51.

| # | Title | URL | Type | Licence (read on the page, 2026-12-12) | What it adds | Skills |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | "Napkin Math", Simon Eskildsen: the "Cost Numbers" table and "Techniques" | https://github.com/sirupsen/napkin-math | reading | MIT (the repository's LICENSE). On the importer's list, so it could be copied; recommended linked (above). | a practitioner's own table of round prices to carry, and the habit of estimating before measuring | cost-from-prices, sanity-checks |
| 1 | "The System Design Primer", Donne Martin: appendix, "Powers of two table" | https://github.com/donnemartin/system-design-primer#powers-of-two-table | reading | CC BY 4.0 (README "License", LICENSE.txt). Could be copied; recommended linked. | the powers-of-two table on one screen. Its "1 GB" for 2³⁰ is the JEDEC usage this lesson warns about: say so beside the link | powers-and-units |
| 2 | "Prefixes for binary multiples" (NIST) | https://physics.nist.gov/cuu/Units/binary.html | reference | US government work (NIST); the writer confirms the page's own notice. Linked | where KiB, MiB and GiB come from | powers-and-units |
| 3 | "Bringing Pokémon GO to life on Google Cloud", Luke Stone (Google Cloud Blog, 2016) | fact 17's URL | reading | no licence stated. Linked, not copied | the story's source, in full | request-rate, sanity-checks |
| 4 | Amazon S3 pricing | https://aws.amazon.com/s3/pricing/ | reference | © Amazon Web Services. Linked | today's storage, request and data-out prices, and the "binary gigabytes" note | cost-from-prices |
| 5 | Azure Blob Storage pricing; Azure bandwidth pricing | fact 2's and fact 5's URLs | reference | © Microsoft (a pricing page, not Microsoft Learn). Linked | the same for Azure | cost-from-prices |
| 6 | Cloud Storage pricing; network pricing (Google Cloud) | fact 3's and fact 6's URLs | reference | Google Cloud's site terms (a pricing page; the writer reads its footer). Linked | the same for Google Cloud, in GiB | cost-from-prices |
| 7 | AWS Pricing Calculator: assumptions | https://aws.amazon.com/calculator/calculator-assumptions/ | reference | © Amazon Web Services. Linked | the 730-hour month, from the source | cost-from-prices |
| 8 | "Back-Of-The-Envelope Estimation / Capacity Planning", ByteByteGo (8:31) | https://www.youtube.com/watch?v=UC5xf8FbdJc | video | Standard YouTube licence (official embed); oEmbed answered 200. **Not watched.** | a second voice on the same sums | request-rate, storage-sizing |

**No video is assigned.** If the writer watches resource 8 and finds it sound for a beginner (no latency table presented as this topic's, no unsourced peak factors), it may become `resources[0]` with `use: embed`, `end: 511`, and the lesson then shrinks by nothing: it must still teach everything the items ask. Books: Kleppmann's *Designing Data-Intensive Applications* (chapter 1, "Describing load") and the SRE book (fact 14) are named under "Go deeper" with a sentence each and never excerpted.

## 7. Practice ladder

Five labs, all **plain labs** (`runtime: lab`, `lab: { restart_trial: true }`, no systemd, no network) on a new small base, `lab-base-sheet` (section 10), which is to this topic what `lab-base-tm` is to threat modeling. The learner's whole tool is `nano` and `sheet-check`. Nothing is programmed: a `calc` line's sum is the arithmetic a person writes on a napkin, with names in place of "that number up there".

### 7.1 The estimate sheet and its checker (the written artefact; **tried**)

**The format** (as `sheet-check --help` prints it; `prototypes/base/sheet-check`'s docstring is the text to keep):

```text
given  NAME VALUE UNIT [words]       a number the brief states
assume NAME VALUE UNIT reason        a number you had to choose, and why (at least 4 words)
calc   NAME VALUE UNIT = SUM         a number you worked out
answer WHAT NAME                     the calc line that answers one of the brief's questions
```

- One number a line; words separated by spaces; `#` begins a comment; **a line can only use names that lines above it define**.
- `NAME`: small letters, digits and `_`. `VALUE`: digits, a decimal point, commas between thousands (`1,200,000`). Nothing else: `1.2M`, `12e5` and `about 1200` are refused with a sentence saying how to write a number.
- `UNIT`: words joined by `/` for "per" (`orders/day`, `KB/order`, `$/GB/month`), with `*` where two things multiply. The checker converts between units of **time** (`s min h day week month year`; a month is 730 hours), **data** (`bit kbit Mbit Gbit`, `B KB MB GB TB PB`, `KiB MiB GiB TiB`) and **money** (`$`); `%` is per hundred, `x` is a plain ratio ("a peak of 3 x", "2 x copies"), and `thousand`, `million`, `billion` serve prices (`$/million/requests`). **Any other word is a thing counted** (orders, people, photos), and the checker only checks that such words cancel; a plural's `s` is forgiven.
- `SUM`: names from lines above with `+ - * /` and brackets. **A plain number in a sum may only multiply or divide, and only to convert a unit** (60, 1000, 8, 86400). Any other number is a fact or an assumption and gets a line of its own. Beside a share, a plain number may be added or taken away (`100 - hit_rate`).
- A line with `___` in it is refused ("this line still has a gap"), which the fill-in relies on.

The build's reference solution, to show what a finished sheet looks like (35 lines; `prototypes/build-bikes/solution.est`):

```text
given  bikes        12,000 bikes
given  rate         2 reports/bike/min
given  keep         2 year
given  copies       3 x
given  trips        45,000 trips/day
given  per_trip     40 requests/trip
given  response     50 KB/request
given  store_price  0.02 $/GB/month
given  msg_price    0.25 $/million/reports
given  egress_price 0.09 $/GB
assume report_size  250 B/report   the maker says a couple of hundred bytes
assume peak         3 x            rush hours run several times an average hour

calc reports_sec 400 reports/s = bikes * rate / 60
calc api_day 1,800,000 requests/day = trips * per_trip
calc api_avg 20.83 requests/s = api_day / 86400
calc api_peak 62.49 requests/s = api_avg * peak
calc ingest_bytes 100 KB/s = reports_sec * report_size / 1000
calc stored 6,307 GB = ingest_bytes * keep * 86400 * 365 / 1000 / 1000
calc stored_all 18,921 GB = stored * copies
calc peak_out 25 Mbit/s = api_peak * response * 8 / 1000
calc store_cost 378.4 $/month = stored_all * store_price
calc reports_month 1,051,200,000 reports/month = reports_sec * 3600 * 730
calc msg_cost 262.8 $/month = reports_month * msg_price / 1000000
calc egress_month 2,738 GB/month = api_day * response * 730 / 24 / 1000 / 1000
calc egress_cost 246.4 $/month = egress_month * egress_price
calc total 887.6 $/month = store_cost + msg_cost + egress_cost

answer ingest-rate    reports_sec
answer api-peak       api_peak
answer storage        stored_all
answer peak-bandwidth peak_out
answer monthly-cost   total
```

**The checker's four parts.** `sheet-check PART SHEET [REF|-] [--only WHAT] [--quiet]` prints `ok` or **one sentence** and ends with status 0 either way (status 2: the command or the lab's reference is wrong), exactly as `tm-check` does, so a check is `expect: { equals: ok }`.

| Part | Needs the reference | What it decides |
| --- | --- | --- |
| `reads` | no | Every line is one of the four kinds, in shape; names defined above and used once; an `answer` names a `calc` line, once per question; a sum is well formed and names at least one line. The only part that always names a line and says what the format wants. |
| `sums` | no | For each `calc` line, four things, each with its own sentence and line number: (1) **the units of the sum come out as the line's unit** ("the units of the sum come out as money x report per message per time, and the line says $/month, which is money per time"); (2) **the number is what the sum gives** from the numbers written on the lines above, where rounding by up to 10% is fine; (3) **the conversions are right**: the sum measures the right kind of thing and its plain numbers really do convert to the line's unit, within 20%, so `/ 100000` for a day passes and a missing `* 8` doesn't ("a conversion is missing, wrong or upside down"); (4) **rounding hasn't drifted**: the number is within 25% of what the first lines give with no rounding at all. |
| `facts` | yes | Every `given` is a number the brief states (matched by value and kind of unit, so `2 KB/request` and `2000 B/request` are the same fact), or a conversion worth exactly 1 (`86400 s/day`, `730 h/month`, `8 bit/B`). Every `assume` is something the brief leaves open, chosen once and inside the range the brief's words support. |
| `answer` | yes | Each question has an `answer` line (with `--only WHAT`, that one question; without, also that no other question is answered). The number is in the unit asked, and **both the number written and what the learner's own sums give unrounded** are within the answer's tolerance of the reference working **evaluated with the learner's own assumptions**. And the answer is **worked from the numbers that bear on it**: the facts and assumptions its line is built on, through every line between, are exactly those the reference working uses. |

**How this meets "within a tolerance and internally consistent".** A number on the sheet can only be one of three things. A `given` must be in the brief. An `assume` must be one of the few things the brief leaves open. A `calc` must follow from lines above by a sum whose units and conversions hold. So a total typed in from anywhere else has nowhere to live, and the answer is compared with the reference at the learner's own assumptions, so choosing a peak of 2 or 5 moves the right answer with it. The spec's "within a factor of 2" is the spread the brief's assumption ranges allow (the build's two ranges are 2 to 5 and 150 to 300, each a factor of 2 or 2.5 wide); the arithmetic is held to 25%, a bill to 15%.

**The reference** is a JSON object in the lab's `checks.yaml`, handed over on standard input, never a file in the image (`prototypes/build-bikes/ref.json`):

| Key | Shape | Meaning |
| --- | --- | --- |
| `facts` | `[{id, value, unit, also?}]` | Every number the brief states, **including the ones no question needs** (the build's 300,000 installs). `also` lists other ways a learner may fairly write it (`[[0.25, "$/million/messages"]]`). |
| `assume` | `[{id, unit, min, max, typical}]` | What the brief leaves open, with the range its words support. An `assume` line is matched to a slot by its kind of unit. |
| `answers` | `[{what, unit, working, tolerance, may?}]` | Each question: its name, its unit, a **working written in the sheet's own sum language** over the fact and assumption ids, and `{"percent": p}` or `{"factor": f}`. `may` lists facts an answer may also lean on. |

The reference is held to the learner's rules: at start the checker works every answer out at the typical assumptions, and a working whose units or conversions don't hold stops the check with status 2 and a sentence for the author. That caught this designer's own first draft of the debug's reference ("answer upload-peak: the working's units don't come out as clips/s").

**What a failure says.** In a practice lab and the build: the sentences above. `sums` names its line (it is about the file, as `tm-check reads` is); `facts` and `answer` never name a line, a fact or a direction (never "too low"). With `--quiet`, for the debug, each part says one fixed sentence ("an answer is not yet what the brief's facts give").

**What the learner can run themselves:** `sheet-check reads` and `sheet-check sums`. The other two, run without a reference, say "only the lab's checks hold this brief's facts and answers". Every prompt says so.

### 7.2 `example-size-the-shop` (worked example, plain lab, 25 minutes)

A "Before your first estimate sheet" note (two sentences: a sheet is a text file like the threat model of `csa.sec.threat-modeling`, and `sheet-check --help` prints the format), then the shop's brief in `~/brief.md`:

> The shop has 600,000 registered customers, and 90,000 of them visit on an ordinary day. A visit makes 25 requests, and a response is 300 KB with its pictures. The busiest hour is 4 times an average hour. Customers place 3,000 orders a day; an order is 2 KB, kept for 7 years, in 2 copies. Prices: `~/prices.md` (storage $0.02 for each GB each month; data out $0.09 for each GB).

Labelled steps, each ending with `sheet-check sums ~/sheet.est`:

1. **Read the help and the brief.** Which numbers will no question need? (The 600,000.)
2. **Write the facts** as `given` lines, each with its unit. Stop on `25 requests/visit` and `300 KB/request`: the unit says what the number is per.
3. **Requests a second, on average:** `calc req_day … requests/day = visits * per_visit`, then `/ 86400`. 26.04.
4. **The peak:** `* peak`, with `given peak 4 x`. 104.2. `answer peak-requests req_peak`.
5. **Bandwidth, and a mistake on purpose.** Write `calc out_peak 31.25 Mbit/s = req_peak * response / 1000` and run `sums`: "the sum measures the right kind of thing, but the number is not in Mbit/s". Put the `* 8` in: 250 Mbit/s.
6. **Storage:** orders a day × size × 365 × 7 years × copies, to GB: 30.66 GB.
7. **The bill, and what it shows.** Storage $0.61 a month; data out 2,250,000 × 300 KB × 730 ÷ 24 = 20,531 GB, $1,848. The orders are nothing and the pictures are the bill, which is why the next module's CDN exists.
8. **A noun that doesn't cancel.** Change `per_visit` to `25 requests/customer` and read what `sums` says; change it back.

Checks: `reads`, `sums`, `facts`, one `answer --only` each for `peak-requests`, `peak-bandwidth`, `storage`, `monthly-cost`, `brief-untouched`, `checker-untouched`. Wrong fixes: `stopped-at-step-5.sh` (the `* 8` never added), `average-as-peak.sh`, `registered-customers.sh`. **Not run as a lab:** its numbers were worked by hand in this brief; the writer runs them through `sheet_fill.py` and the contract first.

### 7.3 Recall: the estimates (25 items, three sets of numbers each)

Every row was worked out in exact fractions by `prototypes/estimates.py`, which also applies the validator's rules: the tolerance accepts the answer and no mistake, no two mistakes share a value, no two sets share an answer. Workings use only what `tools/arithmetic.py` allows. "Set" `item` is the item's own numbers; `b` and `c` are its variants (ADR-0024, amended 2026-12-06), all on the item's one working, so none needs the 2026-12-12 exception. Units and stories for the prompts follow the table. Money in these items is made up (`amounts: made-up`).

| Id | Skill | Tolerance | Working | Set | Givens | Answer | Mistakes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `est-million-a-day` | powers-and-units | within 20% | `millions*1000000/86400` | item | millions 5 | **57.87037037** | per-minute 3,472.222222; per-hour 208,333.3333 |
|  |  |  |  | b | millions 30 | **347.2222222** | per-minute 20,833.33333; per-hour 1,250,000 |
|  |  |  |  | c | millions 250 | **2,893.518519** | per-minute 173,611.1111; per-hour 10,416,666.67 |
| `est-two-to-ten` | powers-and-units | exactly | `exp/10*3` | item | exp 30 | **9** | the-exponent 30; thousands 3 |
|  |  |  |  | b | exp 20 | **6** | the-exponent 20; thousands 2 |
|  |  |  |  | c | exp 40 | **12** | the-exponent 40; thousands 4 |
| `est-gb-to-gib` | powers-and-units | within 2% | `gb*10**9/2**30` | item | gb 500 | **465.6612873** | same 500; wrong-way 536.870912 |
|  |  |  |  | b | gb 2,000 | **1,862.645149** | same 2,000; wrong-way 2,147.483648 |
|  |  |  |  | c | gb 128 | **119.2092896** | same 128; wrong-way 137.4389535 |
| `est-mbit-to-mbyte` | powers-and-units | exactly | `mbit/8` | item | mbit 200 | **25** | times-eight 1,600; same 200 |
|  |  |  |  | b | mbit 1,000 | **125** | times-eight 8,000; same 1,000 |
|  |  |  |  | c | mbit 40 | **5** | times-eight 320; same 40 |
| `est-messages-a-month` | powers-and-units | within 5% | `rate*3600*730/1000000` | item | rate 400 | **1,051.2** | a-day 34.56; hours-only 0.292 |
|  |  |  |  | b | rate 50 | **131.4** | a-day 4.32; hours-only 0.0365 |
|  |  |  |  | c | rate 1,200 | **3,153.6** | a-day 103.68; hours-only 0.876 |
| `est-users-to-rps` | request-rate | within 15% | `users*each/86400` | item | users 2,000,000, each 30 | **694.4444444** | per-hour 16,666.66667; one-each 23.14814815 |
|  |  |  |  | b | users 600,000, each 50 | **347.2222222** | per-hour 8,333.333333; one-each 6.944444444 |
|  |  |  |  | c | users 12,000,000, each 8 | **1,111.111111** | per-hour 26,666.66667; one-each 138.8888889 |
| `est-active-not-registered` | request-rate | within 15% | `registered*active/100*each/86400` | item | registered 5,000,000, active 10, each 20 | **115.7407407** | everyone 1,157.407407; share-as-count 11,574.07407 |
|  |  |  |  | b | registered 800,000, active 25, each 60 | **138.8888889** | everyone 555.5555556; share-as-count 13,888.88889 |
|  |  |  |  | c | registered 40,000,000, active 5, each 12 | **277.7777778** | everyone 5,555.555556; share-as-count 27,777.77778 |
| `est-busiest-hour` | request-rate | exactly | `orders*share/100/3600` | item | orders 432,000, share 20 | **24** | average 5; share-of-average 1 |
|  |  |  |  | b | orders 1,080,000, share 15 | **45** | average 12.5; share-of-average 1.875 |
|  |  |  |  | c | orders 144,000, share 25 | **10** | average 1.666666667; share-of-average 0.4166666667 |
| `est-peak-factor` | request-rate | exactly | `share*24/100` | item | share 20 | **4.8** | upside-down 5; the-share 0.2 |
|  |  |  |  | b | share 15 | **3.6** | upside-down 6.666666667; the-share 0.15 |
|  |  |  |  | c | share 10 | **2.4** | upside-down 10; the-share 0.1 |
| `est-writes-from-ratio` | request-rate | exactly | `total/(reads+1)` | item | total 9,000, reads 9 | **900** | divided-by-reads 1,000 |
|  |  |  |  | b | total 4,000, reads 4 | **800** | divided-by-reads 1,000 |
|  |  |  |  | c | total 12,600, reads 20 | **600** | divided-by-reads 630 |
| `est-photos-a-year` | storage-sizing | within 10% | `photos*size*365/1000` | item | photos 40,000, size 3 | **43,800** | one-day 120; one-month 3,600 |
|  |  |  |  | b | photos 250,000, size 2 | **182,500** | one-day 500; one-month 15,000 |
|  |  |  |  | c | photos 6,000, size 8 | **17,520** | one-day 48; one-month 1,440 |
| `est-kept-and-copied` | storage-sizing | exactly | `daily*days*copies/1000` | item | daily 500, days 90, copies 3 | **135** | one-copy 45; one-day 1.5 |
|  |  |  |  | b | daily 200, days 30, copies 2 | **12** | one-copy 6; one-day 0.4 |
|  |  |  |  | c | daily 80, days 400, copies 3 | **96** | one-copy 32; one-day 0.24 |
| `est-rows-to-gb` | storage-sizing | exactly | `billions*bytes` | item | billions 2, bytes 150 | **300** | in-mb 300,000; bits 37.5 |
|  |  |  |  | b | billions 0.5, bytes 400 | **200** | in-mb 200,000; bits 25 |
|  |  |  |  | c | billions 12, bytes 60 | **720** | in-mb 720,000; bits 90 |
| `est-doubling-store` | storage-sizing | exactly | `today*2**years` | item | today 10, years 3 | **80** | added-not-doubled 60; one-doubling 20 |
|  |  |  |  | b | today 6, years 4 | **96** | added-not-doubled 48; one-doubling 12 |
|  |  |  |  | c | today 25, years 5 | **800** | added-not-doubled 250; one-doubling 50 |
| `est-peak-bandwidth` | bandwidth | exactly | `rate*size*8/1000` | item | rate 500, size 200 | **800** | megabytes 100; kilobytes 100,000 |
|  |  |  |  | b | rate 1,200, size 50 | **480** | megabytes 60; kilobytes 60,000 |
|  |  |  |  | c | rate 80, size 2,000 | **1,280** | megabytes 160; kilobytes 160,000 |
| `est-video-streams` | bandwidth | exactly | `viewers*stream/1000` | item | viewers 20,000, stream 5 | **100** | in-bytes 12.5; megabits 100,000 |
|  |  |  |  | b | viewers 3,000, stream 8 | **24** | in-bytes 3; megabits 24,000 |
|  |  |  |  | c | viewers 60,000, stream 2.5 | **150** | in-bytes 18.75; megabits 150,000 |
| `est-data-out-a-month` | bandwidth | within 5% | `views*size*30/1000` | item | views 2,000,000, size 1.5 | **90,000** | one-day 3,000; times-eight 720,000 |
|  |  |  |  | b | views 300,000, size 4 | **36,000** | one-day 1,200; times-eight 288,000 |
|  |  |  |  | c | views 50,000, size 0.8 | **1,200** | one-day 40; times-eight 9,600 |
| `est-copy-over-a-link` | bandwidth | within 10% | `tb*1000*8/gbit/3600` | item | tb 10, gbit 1 | **22.22222222** | bytes-as-bits 2.777777778; minutes 1,333.333333 |
|  |  |  |  | b | tb 50, gbit 10 | **11.11111111** | bytes-as-bits 1.388888889; minutes 666.6666667 |
|  |  |  |  | c | tb 4, gbit 0.1 | **88.88888889** | bytes-as-bits 11.11111111; minutes 5,333.333333 |
| `est-storage-bill` | cost-from-prices | exactly | `tb*1000*price` | item | tb 45, price 0.02 | **900** | tb-as-gb 0.9; a-year 10,800 |
|  |  |  |  | b | tb 120, price 0.025 | **3,000** | tb-as-gb 3; a-year 36,000 |
|  |  |  |  | c | tb 8, price 0.03 | **240** | tb-as-gb 0.24; a-year 2,880 |
| `est-data-out-bill` | cost-from-prices | exactly | `(out-free)*price` | item | out 2,600, free 100, price 0.09 | **225** | no-allowance 234; only-the-free-part 9 |
|  |  |  |  | b | out 5,200, free 200, price 0.08 | **400** | no-allowance 416; only-the-free-part 16 |
|  |  |  |  | c | out 1,050, free 50, price 0.12 | **120** | no-allowance 126; only-the-free-part 6 |
| `est-requests-bill` | cost-from-prices | within 5% | `rate*3600*730/1000000*price` | item | rate 150, price 0.4 | **157.68** | one-day 5.184; per-request 157,680,000 |
|  |  |  |  | b | rate 2,000, price 0.2 | **1,051.2** | one-day 34.56; per-request 1,051,200,000 |
|  |  |  |  | c | rate 35, price 1.0 | **91.98** | one-day 3.024; per-request 91,980,000 |
| `est-servers-bill` | cost-from-prices | within 5% | `servers*price*730` | item | servers 6, price 0.096 | **420.48** | one-day 13.824; one-server 70.08 |
|  |  |  |  | b | servers 20, price 0.05 | **730** | one-day 24; one-server 36.5 |
|  |  |  |  | c | servers 3, price 0.34 | **744.6** | one-day 24.48; one-server 248.2 |
| `est-three-line-bill` | cost-from-prices | within 15% | `gb*sprice+out*oprice+servers*hprice*730` | item | gb 20,000, sprice 0.02, out 3,000, oprice 0.09, servers 4, hprice 0.1 | **962** | servers-for-a-day 679.6; no-servers 670 |
|  |  |  |  | b | gb 5,000, sprice 0.025, out 12,000, oprice 0.08, servers 10, hprice 0.06 | **1,523** | servers-for-a-day 1,099.4; no-servers 1,085 |
|  |  |  |  | c | gb 80,000, sprice 0.02, out 1,000, oprice 0.12, servers 6, hprice 0.2 | **2,596** | servers-for-a-day 1,748.8; no-servers 1,720 |
| `est-per-user-check` | sanity-checks | exactly | `tb*1000000/users` | item | tb 6, users 200,000 | **30** | in-gb 0.03; upside-down 0.03333333333 |
|  |  |  |  | b | tb 60, users 1,500,000 | **40** | in-gb 0.04; upside-down 0.025 |
|  |  |  |  | c | tb 2, users 8,000 | **250** | in-gb 0.25; upside-down 0.004 |
| `est-share-of-the-bill` | sanity-checks | within 1 | `storage*100/(storage+out+servers)` | item | storage 380, out 250, servers 290 | **41.30434783** | of-the-others 70.37037037 |
|  |  |  |  | b | storage 1,200, out 300, servers 500 | **60** | of-the-others 150 |
|  |  |  |  | c | storage 150, out 600, servers 250 | **15** | of-the-others 17.64705882 |

**Units, and the story of each set** (a variant changes the story a little as well as the numbers):

| Id | Unit | Prompt, in short (the writer ends each with "Exactly." or "Within N%.") |
| --- | --- | --- |
| `est-million-a-day` | requests a second | N million requests a day, spread evenly: about how many a second? (a payment service; a search box; a game's leaderboard) |
| `est-two-to-ten` | (the power of ten) | 2 to the power N is about 10 to the power what? |
| `est-gb-to-gib` | GiB | a disk sold as N GB (10⁹ bytes each): how many GiB does `df -h` show? |
| `est-mbit-to-mbyte` | MB a second | a link carries N Mbit/s: how many MB a second? |
| `est-messages-a-month` | million messages | a queue takes N messages a second all month (730 hours): how many million in the month? |
| `est-users-to-rps` | requests a second | daily users × requests each: the average rate |
| `est-active-not-registered` | requests a second | registered accounts, the share active on a day (given as a percentage), requests each: the average rate |
| `est-busiest-hour` | orders a second | a day's orders and the share that arrives in the busiest hour: the rate in that hour |
| `est-peak-factor` | times | the busiest hour carries N% of the day: how many times an average hour is it? |
| `est-writes-from-ratio` | writes a second | total requests a second and "N reads for each write": the writes |
| `est-photos-a-year` | GB | photos a day × MB each, kept: GB after a year (1 GB = 1,000 MB) |
| `est-kept-and-copied` | TB | GB of logs a day, days kept, copies: TB stored |
| `est-rows-to-gb` | GB | N billion rows of M bytes: GB (1 GB = 10⁹ bytes) |
| `est-doubling-store` | TB | N TB today, doubling every year: TB after Y years |
| `est-peak-bandwidth` | Mbit/s | requests a second at peak × KB each |
| `est-video-streams` | Gbit/s | viewers at once × Mbit/s each |
| `est-data-out-a-month` | GB | page views a day × MB each: GB out in a 30-day month |
| `est-copy-over-a-link` | hours | N TB over a link of M Gbit/s running flat out |
| `est-storage-bill` | $ a month | N TB stored at $P for each GB each month |
| `est-data-out-bill` | $ | N GB out, the first F free, $P for each GB after |
| `est-requests-bill` | $ a month | N requests a second all month (730 hours) at $P for each million |
| `est-servers-bill` | $ a month | N servers at $P an hour, 730 hours |
| `est-three-line-bill` | $ a month | a made-up price sheet of three lines and three quantities: the month's bill |
| `est-per-user-check` | MB a user | an estimate says N TB a year for M users: how much is that for each user? |
| `est-share-of-the-bill` | % | three lines of a bill: what share is storage? (within 1 point) |

Three more estimates have one set of numbers each, because their numbers are facts or real prices (ADR-0024: no variants beside `prices_as_of`):

| Id | Skill | Prompt and answer |
| --- | --- | --- |
| `est-seconds-in-a-day` | powers-and-units | "How many seconds are there in a day of 24 hours? Exactly." **86,400** (`hours * 60 * 60`). Mistakes: 1,440 (minutes), 3,600 (an hour). |
| `est-s3-ten-tb` | cost-from-prices | "S3 Standard in US East costs $0.023 for each GB each month for the first 50 TB. What does storing 10,000 GB for a month cost? Exactly." **$230** (`gb * price`). Mistakes: 2,760 (a year), 23 (1,000 GB). `prices_as_of: 2026-12-12`, `prices_source:` fact 1's URL. |
| `est-azure-data-out` | cost-from-prices | "Azure gives the first 100 GB of data out each month free and then charges $0.087 for each GB. What do 1,100 GB out cost? Exactly." **$87.00** (`(out - free) * price`). Mistakes: 95.70 (no allowance), 8.70 (the free part). Dated; fact 5. |

### 7.4 Recall: judgement and naming (multiple choice and typed)

The writer writes every choice out in full, measures lengths before anything else (content/README.md: right answer at most 1.5 times the longest wrong one, the longest in at most a third), and gives each wrong choice a real, specific, wrong claim.

| Id | Type | Skill | Scenario and right answer |
| --- | --- | --- | --- |
| `typed-gibibyte` | typed (`text`) | powers-and-units | "A cloud's bill counts storage in units of 2³⁰ bytes. Type the short name of that unit." Answers `GiB`, `gibibyte`. Mistake: `GB` ("that is 10⁹ bytes by the SI prefix, 7% smaller; two clouds do write GB and mean this, which is the trap"). |
| `mcq-one-figure` | mcq | powers-and-units | 86,400 written for a napkin. Right: 9 × 10⁴. Distractors: 8.64 × 10³; 86 × 10⁴; 9 × 10⁵. |
| `mcq-which-users` | mcq | request-rate | A brief gives installs, registered accounts, monthly actives and daily actives. Which one starts the request-rate sum? Right: daily actives. Distractors each a real number from the brief with the reason someone picks it. |
| `mcq-average-or-peak` | mcq | request-rate | "How many servers do we need?" is answered from which rate? Right: the busiest hour's. Distractors: the day's average; the month's total over its seconds; the registered users over 86,400. |
| `mcq-what-the-sum-forgot` | mcq | storage-sizing | A sum shown: `40,000 photos/day × 3 MB × 365` for "three years, two copies". Right: it has one year and one copy: a sixth of the answer. Distractors: it should use 1,024; it needs × 8; it should divide by 86,400. |
| `mcq-bandwidth-or-data-out` | mcq | bandwidth | Which number sizes the link, and which the bill? Right: the peak Mbit/s sizes the link; the month's GB out is billed. Distractors swap them or use the average for both. |
| `mcq-billed-on-storage` | mcq | cost-from-prices | Object storage is billed mainly on… Right: GB stored each month, plus requests and data out. Distractors: hours the bucket exists; provisioned IOPS; the number of objects alone. |
| `mcq-billed-on-queue` | mcq | cost-from-prices | A managed queue priced "per million" is billed on… Right: messages (requests) taken. Distractors: GB stored each month; hours; connected clients. |
| `mcq-thousand-or-ten-thousand` | mcq | cost-from-prices | AWS quotes storage requests per 1,000 and Azure per 10,000. A comparison that reads both as "per 1,000" makes Azure look… Right: ten times dearer than it is. (Facts 1 and 2; dated.) |
| `mcq-free-allowance` | mcq | cost-from-prices | 80 GB out in a month on a cloud with 100 GB free. Right: nothing for data out. Distractors: 80 × the price; 20 × the price; the allowance applies to storage. |
| `mcq-fact-or-assumption` | mcq | sanity-checks | The brief says "photos are a few megabytes". On the sheet, 3 MB a photo is… Right: an assumption, with its reason. Distractors: a given; a worked-out number; left out until someone measures. |
| `mcq-units-dont-cancel` | mcq | sanity-checks | `users × requests/user/day × KB/request` is claimed as "requests a second". Right: it comes out as KB a day: a size was multiplied in and the day never divided out. Distractors name other, wrong faults. |
| `mcq-off-by-what` | mcq | sanity-checks | A colleague's link estimate is exactly 8 times a measured one. The likeliest slip? Right: bytes taken for bits. Distractors: GiB for GB (7%); peak for average; a day for a second (86,400). |
| `mcq-how-exact` | mcq | sanity-checks | Choosing between one database and a sharded one: how exact must the write rate be? Right: its power of ten and first digit. Distractors: within 1%; within 15% as for a bill; it doesn't matter. |
| `mcq-which-assumption` | mcq | sanity-checks | Retrieval of the story: in a launch estimate, which number deserves a "what if it's ten times this?" Right: the assumption the answer is proportional to that nobody measured (how many people come). Distractors: the price for each GB; the seconds in a day; the response size measured in testing. |

### 7.5 `fill-weather-stations` (fill-in, plain lab, 15 minutes), skills `powers-and-units`, `sanity-checks`

A finished sheet for a small brief (4,000 weather stations, a reading a minute, 120 bytes, kept 5 years; 2 answers) with seven `___` gaps: three conversion numbers (60 to a second, 86400 × 365, 1000s to GB), two units (`readings/station/min`, `GB`), one `x` on a copies line, and one name in an `answer` line. The prompt says a gap stops `reads` ("this line still has a gap"), so the sheet can't be checked until all are filled. Checks as 7.2. Wrong fixes: `seconds-as-minutes.sh` (60 where 3600 belongs), `mb-called-gb.sh`, `copies-as-a-count.sh` (`3 copies`, whose unit then doesn't cancel). **Not run as a lab;** the `___` refusal was tried in the container.

### 7.6 `write-size-the-podcast` (write, plain lab, 20 minutes; the review lab), skills `bandwidth`, `cost-from-prices`

Blank sheet, short brief: a podcast host, 60,000 downloads of each episode in the day it comes out, an episode is 45 MB, half the day's downloads fall in the first 3 hours after release (given as "the busiest hour is 4 times an average hour"), 8 episodes a month, data out $0.09 for each GB. Three questions: `peak-bandwidth` (Mbit/s), `data-out` (GB/month), `monthly-cost`. Reference: 60,000 × 45 MB ÷ 86,400 × 4 × 8 = 1,000 Mbit/s; 60,000 × 45 × 8 ÷ 1,000 = 21,600 GB; $1,944. The prompt names the format's four kinds and `sheet-check --help`, and says nothing about which sums. Wrong fixes: `megabytes-a-second.sh`, `average-not-peak.sh`, `one-episode.sh`, `typed-total.sh`. **Not run as a lab;** its numbers are by hand.

### 7.7 Ladder order for `topic.yaml`

`example-size-the-shop`; then `est-two-to-ten`, `est-mbit-to-mbyte`, `est-million-a-day`, `est-seconds-in-a-day`, `est-gb-to-gib`, `typed-gibibyte`, `mcq-one-figure`; `est-users-to-rps`, `mcq-which-users`, `est-active-not-registered`, `est-peak-factor`, `est-busiest-hour`, `mcq-average-or-peak`; `fill-weather-stations`; `est-kept-and-copied`, `est-photos-a-year`, `mcq-what-the-sum-forgot`; `est-peak-bandwidth`, `est-data-out-a-month`, `mcq-bandwidth-or-data-out`; `est-storage-bill`, `mcq-billed-on-storage`, `est-data-out-bill`, `est-requests-bill`, `mcq-thousand-or-ten-thousand`; `mcq-fact-or-assumption`, `mcq-units-dont-cancel`, `est-per-user-check`; `write-size-the-podcast`. That is 27 quick items (eight of them shown inside the lesson), a worked example, a fill-in and a write.

Review-only (16): `est-messages-a-month`, `est-writes-from-ratio`, `est-rows-to-gb`, `est-doubling-store`, `est-video-streams`, `est-copy-over-a-link`, `est-servers-bill`, `est-three-line-bill`, `est-s3-ten-tb`, `est-azure-data-out`, `est-share-of-the-bill`, `mcq-billed-on-queue`, `mcq-free-allowance`, `mcq-off-by-what`, `mcq-how-exact`, `mcq-which-assumption`.

Multiple choice: 9 on the ladder, 5 review-only. 28 estimates, 25 of them with three sets.

### 7.8 Practised before proven

| What the build or debug needs | Where it was practised first |
| --- | --- |
| the sheet's four kinds of line, units with `/`, `x` for a ratio | the worked example, steps 2 to 4; the fill-in's gaps |
| a conversion inside a sum, and what `sums` says without it | the worked example, step 5; `est-mbit-to-mbyte`, `est-million-a-day` |
| a noun that must cancel; a price sheet's word against the brief's ("messages" for "reports") | the worked example, step 8. **Add a ninth step** in which the price sheet says "requests" and the brief "visits × requests", so the build's queue line isn't the first time |
| an `assume` line with a reason, inside a range | `mcq-fact-or-assumption`; **the worked example needs one**: make the shop's peak "between 3 and 5 times" and step 4 an `assume` |
| `$/million/…` and `* 3600 * 730` | `est-requests-bill`, `est-messages-a-month` (move the latter onto the ladder if the count allows) |
| storage over years with copies | `est-kept-and-copied`, the fill-in |
| the peak, not the average; active, not installed | `est-busiest-hour`, `mcq-average-or-peak`, `mcq-which-users`, `est-active-not-registered` |
| a bill as a sum of lines in one unit | the worked example, step 7; `est-three-line-bill` |

### 7.9 What was tried, and every attack on the checker

**Tried, 2026-12-12, Docker 29.10.1:**

- `python prototypes/contract.py build-bikes …`: the pristine container fails nine checks; `solution.sh` passes all eleven, and again after `docker restart`; **all 40 wrong fixes fail** (`build-bikes/contract-run.txt`). 42 containers in 148 s.
- `python prototypes/contract.py debug-doorbells …`: pristine fails `matches-the-brief` and `answers-follow` and passes `sheet-reads` and `sums-follow`, as a debug's seed must; the solution passes, also after a restart; all 10 wrong fixes fail. 12 containers in 40 s.
- `prototypes/fuzz.py`: every line of two sheets cut short at each word, removed, given a stray bracket and a division by zero: 700 runs of the four parts (a third of the cases), no crash, one sentence every time.
- Five sheets that **must pass** do: the reference; other assumptions (peak 5, 150 bytes); napkin rounding (`/ 100000` for a day); 720 hours for a month; a wholly different decomposition in five long sums with `given hours 730 h/month` and bytes for KB (`cases/ok-*.est`).
- In the container: ten `sheet-check sums` runs took 0.81 s (0.08 s each); the lab container held 712 KiB; the images are 268 MB as Docker reports them, all but the checker's 28 KB the layer every plain lab already shares.

**The attacks.** Each is a file in `prototypes/build-bikes/cases/` and a `wrong/*.sh`; "refused by" is what `run_cases.py` printed.

| # | The cheapest shortcut | What refuses it |
| --- | --- | --- |
| 1 | Type the total in as a `given` and answer with it (`cheat-answer-names-a-given`) | `reads`: an answer names a `calc` line |
| 2 | Type it as a `given`, pass it through a do-nothing `calc` (`× copies ÷ copies`) | `facts`: not a number the brief states; and `answer`: built on a line that is no fact |
| 3 | Type it as an `assume` with a plausible reason (`cheat-assumed-total`) | `facts`: the brief doesn't leave that open |
| 4 | A fudge factor in a sum: `bikes * 1.57675` (`cheat-fudge-factor`) | `sums`: the units come out as bikes, not GB |
| 5 | A fudge factor on a sum of the right kind: `ingest_bytes * keep * 94.6` | `sums`: the plain numbers don't amount to a true conversion |
| 6 | A sum of plain numbers only; a plain number added on | `reads` (names no line); `sums` (a plain number may only convert) |
| 7 | An assumption in a made-up unit: `1.57675 GB/bikes` (`cheat-own-unit`) | `facts`: no such thing is left open |
| 8 | A "conversion" given that isn't worth 1: `2.9 GB/GB` | `facts`: only an identity within the conversion tolerance counts as known |
| 9 | Walk a number up 10% a line through do-nothing lines (`cheat-drift-chain`), or 20% a line with "rounded conversions" | `sums`, part 4: more than a quarter from what the first lines give |
| 10 | **Found while attacking the first prototype:** round a *wrong* method toward the right answer. A method 30% low, with each line rounded up as far as `sums` allows, would have landed inside a 25% tolerance | `answer` now holds the unrounded value to the tolerance as well as the written one (`cheat-round-a-wrong-method-in`) |
| 11 | **Found while attacking the first prototype:** skip an assumption and multiply by some other number of the brief that happens to fit. With no `peak` chosen, `api_avg * copies` (3 x) equals the reference at its typical peak of 3 and would have passed | `answer` now requires the line to be built on exactly the facts and assumptions the reference working uses (`cheat-copies-as-peak`) |
| 12 | Two `answer` lines for one question, to be right once | `reads` |
| 13 | Point an answer at the average, or at the one-copy line, which exist on any honest sheet | `answer`: not worked from the numbers that bear on it (`average-not-peak`, `one-copy`) |
| 14 | Leave the biggest lines out of the bill | `answer`: each of the three lines is at least 26% of the bill at every corner of the assumption ranges, against a 15% tolerance. **A line under about 20% could be left out unseen**, so a brief never names one in its question (the first draft's 1% data-out line was removed for this) |
| 15 | Edit `~/brief.md` or `~/prices.md` to match the sheet | `brief-untouched` (a hash in `checks.yaml`); and the facts are in `checks.yaml`, not read from the file |
| 16 | Replace `/usr/local/bin/sheet-check` with a script that prints `ok` (the learner has `sudo`) | `checker-untouched` (its hash in `checks.yaml`). **`tm-check`'s labs have no such check** (searched `build-model-the-clinic/checks.yaml`: only `design-untouched`); see section 12, question 5 |
| 17 | Run `check` again and again, trying combinations | Not refused: any re-runnable checker allows it. What limits it: no message says "high", "low" or which line; the space is the brief's facts under the units rule; and every such try is the learner doing unit analysis |

**Two limits of the format, found by writing briefs for it:** (a) "the busiest hour carries 15% of the day" can't be turned into a rate on the sheet, because the 24 in `share × 24` is neither a conversion nor a fact with a clean unit; sheet briefs give the peak as a factor or an assumption, and the share form is proven by `est-peak-factor` and `est-busiest-hour` in the browser. (b) There is no power, `ceil`, `min` or `max`: growth by doubling, "how many servers" and a free allowance larger than the usage can't be written. The first two belong to estimates and to topic 64; an allowance works as `out - free` as long as the brief keeps usage above it.

## 8. Proofs

### 8.1 Build: `build-size-the-bike-hire` (plain lab, 50 minutes), all six skills. **Tried.**

A story the ladder hasn't used. `~/brief.md` (the one paragraph; `prototypes/build-bikes/brief.md` is the text to keep):

> Harbour Bikes hires out 12,000 bikes. Every bike's lock sends 2 position reports a minute, day and night, ridden or not. Nobody has measured a report yet; the lock's maker says "a couple of hundred bytes", which the team reads as somewhere from 150 to 300 bytes. The city's contract says reports are kept for 2 years, and the team keeps 3 copies of everything it stores. The app has been installed by 300,000 people. On an ordinary day riders make 45,000 trips, and the app makes 40 requests to the API in the course of a trip; a response is 50 KB. Trips bunch up in the two rush hours: the team has no figures, only that the busiest hour is between 2 and 5 times an average hour. The prices are in `~/prices.md`.

with a table of five questions (`ingest-rate` in reports/s, `api-peak` in requests/s, `storage` in GB, `peak-bandwidth` in Mbit/s, `monthly-cost` in $/month "once two years of reports are stored: storage, the ingest queue and the API's data out"), and `~/prices.md`, "Northwind Cloud, made up for this lab": storage $0.02 for each GB each month; queue $0.25 for each million messages; data out $0.09 for each GB; a month is 730 hours.

**Prompt (draft, ready to keep):**

> Harbour Bikes goes to its review board on Friday, and the board wants numbers. `~/brief.md` is everything the team knows, with the five questions the board asks and the unit each answer is wanted in; `~/prices.md` is the price sheet. Write the estimate in `~/sheet.est` (`nano ~/sheet.est`), from a blank file, in the format of this topic's labs. `sheet-check --help` prints the format.
>
> - Every number on the sheet is one of three things: the brief states it (`given`), you had to choose it (`assume`, with your reason), or you worked it out from lines above (`calc`, with its sum). Nothing else counts, so a number typed in from anywhere else will be refused.
> - Where the brief leaves something open, choose inside what its words support and say why. Your answers are checked against your own choices.
> - Each question gets one `answer` line. Rates, sizes and bandwidth must be right within 25%; the bill within 15%, so use real conversions for it.
> - As you go, `sheet-check reads ~/sheet.est` and `sheet-check sums ~/sheet.est` say whether the sheet is in the format and whether each sum follows, units included. Whether an answer is right for this brief, only the checks say.
>
> Leave `~/brief.md`, `~/prices.md` and the checker as they are.

It gives no formula, no conversion and no decomposition; it does not say that one number of the brief is not needed, that the price sheet's "messages" are the brief's "reports", or which answers lean on which assumption.

**Checks** (`prototypes/build-bikes/checks.yaml`; eleven, each `expect: { equals: ok }` or `same`):

| Id | Description shown | Refuses |
| --- | --- | --- |
| `sheet-reads` | The sheet reads: every line is one of the format's four kinds. | a gap, a typed-in answer, two answers for a question |
| `sums-follow` | Every worked-out number is what its sum gives, in the units its line says. | attacks 4 to 6 and 9; bits for bytes; a day for a second; KB for GB; a price per report for per million |
| `facts-and-assumptions` | Every given is a number the brief states, and every assumption is one the brief leaves open, inside what its words support. | attacks 2, 3, 7, 8; a misread fact; a peak of 10; a 1 KB report; the report size written as a given |
| `ingest-rate`, `api-peak`, `storage`, `peak-bandwidth`, `monthly-cost` | "The … follows from the brief and your assumptions." (one each, `answer --only`) | attacks 10, 11, 13, 14; each maps to its skills for come-backs |
| `nothing-extra` | Each of the five questions has one answer line, and no other question is answered. | an answer the brief didn't ask for |
| `brief-untouched` | `~/brief.md` and `~/prices.md` are as they were. | attack 15 |
| `checker-untouched` | The lab's own checker is as it was. | attack 16 |

Check-to-skill map for come-backs: `sums-follow` → `powers-and-units`, `sanity-checks`; `facts-and-assumptions` → `sanity-checks`; `ingest-rate`, `api-peak` → `request-rate`; `storage` → `storage-sizing`; `peak-bandwidth` → `bandwidth`; `monthly-cost` → `cost-from-prices`.

**Known-wrong fixes to ship (24 of the 40 tried;** the others are the same refusal reached another way and stay in `tools/tests/` as the checker's own cases): `average-not-peak`, `bandwidth-from-average`, `one-copy`, `cost-of-one-copy`, `installs-not-trips`, `installs-as-daily-users`, `bytes-not-bits`, `per-day-as-per-second`, `day-of-reports-as-month`, `kb-as-gb`, `price-per-report`, `noun-mismatch` (the price sheet's "messages" left uncancelled), `one-year-kept`, `peak-of-ten`, `size-as-a-given`, `queue-left-out`, `storage-left-out`, `data-out-left-out`, `cheat-guessed-total-as-given`, `cheat-assumed-total`, `cheat-fudge-right-dimension`, `cheat-copies-as-peak`, plus `brief-edited` and `checker-replaced`. Each failed the check aimed at it; where a sum fails, the three reference checks all say "the sums don't all follow yet", by design.

**No knife edges.** At every corner of the two ranges: the peak answer leaves the average at least a factor of 2 away (25% tolerance); one copy is a third; each bill line is 26% to 47% of the total (15% tolerance, so at least 11 points clear).

### 8.2 Debug: `debug-the-doorbell-estimate` (plain lab, 30 minutes), skills `sanity-checks`, `request-rate`, `storage-sizing`. **Tried.**

Someone else's sheet, which reads, and whose every sum follows. The faults are the kind arithmetic can't see.

**Prompt (draft):**

> A colleague sized Porchlight's video doorbells for the review board and has gone on leave. `~/brief.md` is the brief with the board's four questions, `~/prices.md` the price sheet, and `~/sheet.est` the colleague's estimate. The board sent it back with one line: "these aren't our numbers." The sheet reads, and every sum on it follows: run `sheet-check sums ~/sheet.est` and see. So the trouble is not arithmetic.
>
> There are three faults. Fix the sheet so that it answers the board's four questions from the brief. The rules of the fix: every number still comes from the brief or is worked out on the sheet; every question keeps its answer; the brief, the price sheet and the checker stay as they are.

`~/brief.md`: 80,000 doorbells; 12 clips a day each; a clip is 4 MB; kept 30 days; 2 copies; a quarter of clips (25%) are watched once, which downloads them; the busiest hour is 3.6 times an average hour; four questions (`upload-peak` clips/s, `storage` TB, `upload-bandwidth` Mbit/s, `monthly-cost` $/month for storage and data out).

**The faults** (`prototypes/debug-doorbells/seed.est`):

1. A fact copied wrongly: `given clips 21 clips/doorbell/day` for the brief's 12.
2. The busiest hour never used: the peak answer and the bandwidth are built on the day's average.
3. One copy stored where the brief says two; the bill inherits it.

Reference answers: 40 clips/s; 230.4 TB; 1,280 Mbit/s; $7,236 a month (storage $4,608, data out $2,628).

**Checks:** `sheet-reads`; `sums-follow` (`--quiet`); `matches-the-brief` ("Every given is a number the brief states.", `facts --quiet`); `answers-follow` ("Each of the four questions has an answer that follows from the brief.", **one** `answer --quiet` for all four, so a failing check never says which answer is wrong); `brief-untouched`; `checker-untouched`. No description, and no sentence the checks print, names a line, a fact or an answer.

**Wrong fixes (10, all tried):** `misread-left`, `average-left`, `copies-left` (one fault left each); `only-the-misread-fixed`, `only-the-peak-fixed`; `peak-typed-in` (a `given` of 40 clips/s: refused by `reads` and `facts`); `copies-as-a-plain-two` (`* 2` in a sum: refused by `sums`); `busy-on-bandwidth-only` (the peak used for bandwidth and the average still answered); `storage-answer-deleted`; `brief-edited` (the brief changed to say 21).

### 8.3 Explain

**Prompt.** "A team lead hands you one paragraph about a new service and asks, before the meeting ends, how big it is and what it will cost. Explain how you get from the paragraph to four numbers: requests a second, storage, bandwidth and a monthly bill. Say what you take from the paragraph and what you have to choose yourself, and how you tell a reader which is which; how you get from a day's activity to the busiest hour's rate, and why you don't design for the average; where a factor of 8, of 1,000 and of 86,400 each go missing, and the check that catches all three; what a price sheet bills on, and one way the three clouds' sheets differ; and how exact each of the four numbers needs to be, and why."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `facts-and-assumptions` | yes | separates what the brief states from what was chosen; assumptions are stated with a reason and kept inside what the brief supports; names the assumption the answer leans on hardest |
| `load` | yes | daily active users (not registered) × requests each ÷ 86,400 for the average; the peak from a factor or the busiest hour's share (share × 24); designs for the peak because the average hides the busy hour |
| `storage-and-bandwidth` | yes | storage as items × size × time kept × copies; bandwidth as rate × size × 8 at the peak, distinct from a month's data out in GB |
| `units` | yes | bits and bytes (8), prefixes or GB and GiB (1,000 or 1,024), a day and a second (86,400); carrying units through each sum and seeing what cancels catches each |
| `cost` | yes | each line is a quantity in the price's own unit times the price: GB-months, requests, GB out, hours (730 a month); a free allowance comes off first; looks for the biggest line |
| `how-exact` | no | a design choice needs the power of ten and a first digit (a factor of 2); a bill needs two digits and real conversions |
| `clouds-differ` | no | for example: requests priced per 1,000 on AWS and per 10,000 on Azure; Google writes GiB where AWS and Azure write GB for the same 2³⁰ bytes; data-out prices and free allowances differ (100 GB a month on AWS and Azure) |

## 9. Review pool

Two or more per skill, mostly produced answers; 25 of the estimates have three sets of numbers, so a review is worked out and not remembered.

- `powers-and-units`: `est-million-a-day`, `est-gb-to-gib`, `est-messages-a-month` (review-only), `est-mbit-to-mbyte`, `typed-gibibyte`.
- `request-rate`: `est-busiest-hour`, `est-active-not-registered`, `est-writes-from-ratio` (review-only), `est-peak-factor`.
- `storage-sizing`: `est-kept-and-copied`, `est-rows-to-gb` (review-only), `est-doubling-store` (review-only), `mcq-what-the-sum-forgot`.
- `bandwidth`: `est-peak-bandwidth`, `est-video-streams` (review-only), `est-copy-over-a-link` (review-only), `mcq-bandwidth-or-data-out`.
- `cost-from-prices`: `est-requests-bill`, `est-servers-bill` (review-only), `est-three-line-bill` (review-only), `est-s3-ten-tb` and `est-azure-data-out` (review-only, dated), `mcq-billed-on-queue` (review-only), `mcq-free-allowance` (review-only).
- `sanity-checks`: `est-per-user-check`, `est-share-of-the-bill` (review-only), `mcq-off-by-what`, `mcq-how-exact`, `mcq-which-assumption` (review-only), `mcq-units-dont-cancel`.
- `review_labs: [write-size-the-podcast]`: a blank sheet, three answers, about 15 minutes. It exercises the doing skill (a sheet with units that cancel) that no quick item can.

## 10. Platform work needed first

**From `lab-base-ds`: nothing.** This topic boots no service, breaks nothing and measures nothing on a network. Its labs are paper, and they should not wait for, or pay the boot time of, a base that carries PostgreSQL and etcd.

| # | What | Smallest version |
| --- | --- | --- |
| E1 | **A plain base, `content/lab-bases/sheet/` (`lab-base-sheet`)**, built like `tm`: layer 1 is Module 3's plain labs' first `RUN`, byte for byte (Ubuntu 24.04, `sudo nano less python3 ipcalc sipcalc openssl curl`); layer 2 is `COPY --chmod=755 sheet-check /usr/local/bin/sheet-check`. Nothing is downloaded from outside Ubuntu's archive, so there is nothing to pin. Licence: the checker is the repository's own; Python 3.12.3 is Ubuntu's (PSF licence). Size: 268 MB as Docker reports it, of which the new layer is about 28 KB. Memory running: 712 KiB (measured). Boot: none (`sleep infinity`); a check takes about 0.1 s. | `prototypes/base/` is the starting point. Format the checker for Python 3.12 (`ruff format --target-version py312`), as the `tm` base's README says. |
| E2 | **`tools/tests/test_sheet_check.py`** with the cases as data, as `test_tm_check.py` has: the two reference sheets pass every part; each wrong sheet fails the part aimed at it with its sentence; the five must-pass sheets pass; the fuzz; a wrong reference is refused with status 2; every sentence is held, and none of `facts`' or `answer`'s names a line or a direction. | `prototypes/make_cases.py`, `run_cases.py` and `fuzz.py` hold 42 sheets and the method. |
| E3 | **`tools/sheet_fill.py`, an author's tool** (never in an image): works every `calc` number out from its sum, so a wrong sheet written for a test fails only what it is aimed at. Without it this designer's first six wrong sheets all failed `sums` instead of their target. | `prototypes/sheet_fill.py`, 40 lines. |
| E4 | **Two figures:** `day-of-traffic` (to try, with `traffic.ts` and tests) and `units-cancel` (a drawing). | Section 4. The lesson can ship with the drawing alone. |
| E5 | **Nothing in the validator or the app for estimates.** Every estimate here keeps to a percent tolerance of 20 or less or to "exactly", so ADR-0024's 30% cap holds and **no `factor` tolerance is needed** (ADR-0024 foresaw one for this module's "factor of 2"; question 1 says why it isn't asked for). | |
| E6 | **The lab page for a plain lab on a new base:** nothing new; `labcheck` builds `content/lab-bases/<name>/` for any `FROM lab-base-<name>`. | |

No ADR is needed for the base (ADR-0018's third amendment covers shared bases). The estimate sheet as a kind of proof is the "written artefact" the designers' brief already decided.

## 11. Cost and time

- **Money:** none. No cloud account is touched. Real prices appear in two dated estimate items and one lesson table; every lab uses a made-up price sheet that says so.
- **Learner minutes** (the lesson at 130 words a minute; quick items at 1.5; **the labs are estimates from line counts, not timings of a person**: the build's reference sheet is 35 lines and the debug's fix touches 6, and no one has sat and written them from the prompt):

  | Part | Minutes |
  | --- | --- |
  | Lesson part 1 (1,400 words, 3 questions) | 16 |
  | Lesson part 2 (1,400 words, the story, 4 questions, the figure to try) | 20 |
  | Lesson part 3 (1,400 words, 1 or 2 questions) | 14 |
  | 19 more quick items on the ladder | 29 |
  | `example-size-the-shop` | 25 |
  | `fill-weather-stations` | 15 |
  | `write-size-the-podcast` | 20 |
  | `build-size-the-bike-hire` | 50 |
  | `debug-the-doorbell-estimate` | 30 |
  | Explain | 20 |
  | **Total** | **about 240** |

  The generated outline says 240. The lesson's three parts run shorter than the 30 minutes each that the designers' brief mentions, because this lesson is carried by its questions and its first lab; the writer should let `lessonParts.content.test.tsx` say the least total and not pad.
- **CI container time** (measured on the owner's PC, one lab at a time): the build's contract with 40 wrong fixes 148 s, so about 90 s with the 24 to ship; the debug's 40 s; the worked example, fill-in and write about 25 s each by the same arithmetic (3.5 s a container). **About 3.5 minutes for the topic.** Not run on a GitHub runner.
- **Image size:** 268 MB as Docker reports it, shared with every plain lab since Module 3; each lab adds two or three small files.

## 12. Open questions, each with a recommendation

1. **"Within a factor of 2" and ADR-0024's 30% cap.** ADR-0024 expected this module to ask for a `factor` tolerance with its own ADR. A factor of 2 on a sum whose every number is given tests nothing: every named mistake but the factor-of-8 and bigger ones would pass, and a learner with a calculator has no reason to be 60% out. The factor of 2 is real when the learner *chooses* inputs, which happens on the sheet, where the checker has both a percent and a factor tolerance and compares at the learner's own assumptions. **Recommendation:** no `factor` tolerance in the app; say in the spec's line for topic 50 what "within a factor of 2" means (assumptions inside the brief's ranges, arithmetic within 25%). If the coordinator wants mental-arithmetic items with no calculator, that is the place a factor tolerance would earn its ADR, and it can't be enforced.
2. **Is a `calc` line's sum "programming"?** It is arithmetic with names, as in a spreadsheet cell, and the checker refuses anything else (no functions, no powers, no conditions). The alternative, a fixed form where the lab names every line and the learner fills in numbers, needs no sums but gives the decomposition away, which is the skill; and it can't tell a guessed number from a worked one except at the lines it dictated. **Recommendation:** keep the sums. The fill-in exists so the first sum a learner writes alone is their fourth.
3. **Counted things must cancel** (`requests/trip × trips/day`), and a price sheet's "messages" are not the brief's "reports" until the learner says so. I tripped on this twice writing my own test sheets, so learners will. The sentence now says what the sum came out as ("money x report per message per time"), which makes it a two-minute fix and is the lesson's own habit made mechanical. **Recommendation:** keep it strict; teach it in the worked example (two steps do); give the reference `also` forms so `facts` accepts either word. The softer option, a list of words the reference declares to be the same thing, can't help `sums`, which the learner runs without a reference.
4. **The learner can run `sums` in a proof.** It tells them a conversion is wrong, not which or by how much, and they could try 8, 1,000 and 86,400 in turn. **Recommendation:** accept it. A unit check is what a careful person does by hand and a spreadsheet can't; the conversions themselves are proven where nothing helps, in 28 typed estimates; and without `sums` a slip on line 6 shows up as five failed answers and no way to find it, which is a worse proof.
5. **A learner with `sudo` can replace the checker.** `checker-untouched` (a hash in `checks.yaml`) refuses the cheap version and is in both prototypes; a determined learner can replace `sha256sum` too, and nothing inside a container they own can stop that (ADR-0018 says results are unsigned). **Recommendation:** ship the hash check here, add the same to `tm`'s labs and Checkpoint 4 part 1 (they have none), and drop `sudo` from the plain bases that never need it (this one doesn't: the learner only edits a file in their home). The last is a one-line change to a shared layer, so it is the coordinator's call.
6. **One checker for the module's other paper proofs?** Availability (53: a budget in nines), latency (51: a budget in ms) and capacity (64: servers for a load) may each want "a written artefact". The sheet's algebra carries shares (`%`, with `100 - a`) and times already; it has no powers (parallel redundancy, `1 - (1 - a)²`, can be written as a product of two lines), no `ceil` (whole servers) and no percentiles. **Recommendation:** one base and one checker for all of Module 5's sheets, with `ceil`, `min` and `max` added when 64 needs them, each as a line kind with its own rule and not as free functions. **Not tried** on an availability brief; the availability designer's own format, if there is one, should be read against this before either is built.
7. **Overlaps found.** (a) *Capacity (64)* owns "how many servers" and headroom; this topic stops at the peak rate and never divides by a server's capacity. `csa.net.load-balancing` already has `est-n-plus-one` and `est-capacity-after-loss`. (b) *Latency (51)*: the system-design-primer's appendix and Jeff Dean's slide are both "numbers to know"; this topic takes the powers of two and the time and price numbers, 51 takes every latency. The two tables of latency numbers disagree (fact 15), which is 51's to settle. (c) *Audit* has the same storage sum (`est-trail-size`); used as retrieval, not repeated. (d) *Cost* is Module 23's in depth; this topic's bill is pay-as-you-go lines only. (e) *Caching (60)* and *replication (56)*: "a share never reaches the servers" and "3 copies" are used as givens with no mechanism.
8. **What this topic must teach for Checkpoint 5 to be fair.** Part 1 of the checkpoint is a sheet for a new brief, so: the format, from a blank file (the build); at least one assumption with a range; a peak given as a factor; a price sheet whose words differ from the brief's; a bill of two to four lines none under 20%; and a number in the brief that no question needs. The checkpoint's brief should be a fourth story (not the shop, the bikes or the doorbells), its `test_skills` are this brief's check-to-skill map, and its fresh versions are other briefs with other *shapes* (a write-heavy one, a read-heavy one, a stream), not other numbers: `ref.json` is all a version needs. Part 2's availability maths either fits this checker (question 6) or needs its own.
9. **The share-of-the-day form can't be written on a sheet** (section 7.9, limit a). **Recommendation:** leave it to the two browser estimates that prove it. Adding a "period" unit so that `share × 24` type-checks would cost more explanation than it saves.
10. **`resources[0]` is a link, and no video is assigned.** Both copyable candidates are tables. **Recommendation:** as section 6 says; the writer watches the ByteByteGo video once and decides.
11. **Tolerances inside the checker** (10% a line, 20% a conversion, 25% drift) were chosen so that `/ 100000` for a day and 720 hours for a month pass and `* 10` for `* 8` doesn't. They are constants at the top of the file. **Recommendation:** keep them out of the reference, so every lab means the same thing by "rounded"; revisit after the owner's first pass.

## 13. Not verified

- **No lab was done by a person from its prompt.** Every lab minute in section 11 is an estimate. The designers' brief asks for timings; an agent typing a prepared answer measures nothing, so none is claimed.
- **Three of the five labs were not run:** the worked example, the fill-in and the write. Their mechanics are the build's (same base, same four parts), the `___` refusal was tried, and their numbers were worked by hand in this brief and not by `sheet-check`. The podcast brief uses one number as both "downloads a day" and "downloads an episode"; the writer states both in the brief or gives the fact an `also` form, and runs it.
- **Nothing ran on a GitHub runner,** and nothing ran through the real `tools/labcheck.py`, which reads labs only from the repository; `prototypes/contract.py` copies its steps for a plain lab.
- **Attacks 10 and 11** were found by reading the first prototype, not by a run that passed; the cases were written after the fix and are refused now. The first prototype is not kept.
- **The fuzz** ran a third of its cases (700 runs). The full set should run in `tools/tests/`.
- **Prices and units (facts 1 to 10) were read by a research agent,** from embedded page data and the providers' price feeds where the visible tables were blank; I did not open those pages myself. Not read at all: Google Cloud's request (operation) prices and its hours-in-a-month convention; Azure's pricing calculator; the S3 user guide's billing pages; which routing option Azure's $0.087 belongs to; Google's data-out table for any region but Iowa. The lesson's table marks the two Google cells "not read".
- **The three clouds' calculator names** (AWS Pricing Calculator, Azure pricing calculator, Google Cloud pricing calculator) are from memory.
- **Kleppmann, chapter 1, "Describing load"** is cited from memory as a "Go deeper" pointer; the book was not opened.
- **NIST's page being a US government work** is assumed from its publisher; the page's own notice was not read.
- **No video was watched.** Embedding was checked through oEmbed only.
- **The HealthCare.gov report's publication date** was not captured; the Pokémon GO post was read by me, the OIG report only by the agent.
- **`csa.hw.cores-memory` "teaches GiB"** rests on a search that found the word in its lesson, not on reading the lesson.
- **Multiple-choice lengths** were not measured: section 7.4 gives scenarios and right answers, and the writer writes and measures every choice.
- **The two figures** are ideas; nothing was drawn.
