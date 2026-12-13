# Writing brief: `csa.ds.fallacies` (topic 54), The fallacies of distributed computing

Design only; nothing here is in the repository. Sources were read on 2026-12-12 and each fact carries its URL. Lab mechanics marked **tried** ran on 2026-12-12 in Docker Desktop 29.10.1 on the owner's PC, in a privileged systemd container built `FROM lab-base-net` and started with the arguments `tools/labcheck.py` uses (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`); every container and image made (`m5proto-fall-net`, `m5proto-fall-check`) was removed afterwards. Prototype files, beside this brief:

- `prototypes/net/`: the warehouse network (`topology`, `machines/`, `stock-api`, `shop-sync`, `Dockerfile`), `measure.sh` (each fallacy made to bite, in turn) and `captured/measure.txt` (what it printed).
- `prototypes/fal-check/`: the design-review checker `fal-check`, a reference (`ref.json`), a reference review and 14 wrong reviews (`cases/`), `run-tests.sh` and `captured/tests.txt`.

## 1. What the learner will be able to do

1. **Name the eight fallacies** as the list words them, say what each one assumes, and say where the list came from.
2. **Tie each fallacy to a real outage**: given the facts of an incident, say which assumption failed.
3. **Make each assumption visible on a real network with a tool and a number**: lost packets and what they do to a call's time, the round trip, the rate a link carries, what a router in the middle can read, a server that moved, a port somebody else closed, the bytes a call really costs, and a link that carries smaller packets than the rest.
4. **Put a number on a broken assumption on a napkin**: calls times round trips, the chance that every call succeeds, hours to move a nightly file, bytes a day for a heartbeat.
5. **Review a design element by element**: give each element a verdict (rests on a fallacy, and which; or sound), with the number where the design gives figures, and name in one sentence the idea that answers it and the topic that teaches it.

**The six-month core**, which the review pool is built around:

- The eight, in order: the network is reliable; latency is zero; bandwidth is infinite; the network is secure; topology doesn't change; there is one administrator; transport cost is zero; the network is homogeneous.
- Each is true on one machine and in a quiet test, and false in production. A design "rests on" one when it has no answer for the day the assumption breaks.
- Lost packets rarely show as failed calls. They show as slow ones: 10% loss each way gave 0 failures and 47% slow calls in 200.
- A call across a link costs round trips, not distance once: 300 calls, two crossings each, 80 ms a crossing is 48 seconds; one call for all 300 took 0.3.
- For every arrow in a design, ask the eight questions. An arrow with a time limit, a name instead of an address, encryption, a counted budget, or an agreed format has answered one of them.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.m3.checkpoint]`, as the generated outline has it. The topic uses Module 3 heavily and Module 4 lightly, and nothing from topics 50 to 53 that it doesn't restate in a sentence. If the module is to be walked in order, `[csa.ds.availability]` works too; nothing here depends on it.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.net.layers` | the network labs' machines, `on`, `netlab show`; MTU, DF, "fragmentation needed", path MTU discovery. This topic only *observes* a smaller MTU; the black hole is that topic's debug. |
| `csa.net.transport` | the handshake (a connection costs a round trip before the request), retransmission, a lost SYN costing a whole second |
| `csa.net.congestion` | `tc netem` as the thing that makes a link slow or lossy; throughput against loss |
| `csa.net.dns` | records, TTL, "lower the TTL ahead of a move" |
| `csa.net.http-tls`, `csa.net.certificates` | HTTPS, a certificate for a name, what a capture shows with and without TLS |
| `csa.net.bgp` | a route leak and why one network's mistake reaches another (the Verizon story is retrieval of that topic's Pakistan Telecom story) |
| `csa.net.troubleshooting` | dropped against refused by timing; `traceroute -T`; writing a cause and a line of evidence before fixing; "the provider's routers are not yours" |
| `csa.linux.net-tools`, `csa.linux.shell` | `curl -w`, `ping`, `tcpdump`, `dig`, `awk`, `sort`, `nano` |
| `csa.sec.threat-modeling` | a model written as lines of text and checked by a program (`tm-check`): the review file here is its cousin |

**Terms this topic defines itself** (glossary candidates in bold): **fallacy of distributed computing**; **distributed system** (programs on more than one machine that must talk over a network to do one job; see section 12, question 6, on who owns it); **partial failure** (some parts work, some don't, and nobody is told which); **chatty** (a design that makes many small calls where one would do); **round trip** as a cost a call pays (the *number* belongs to topic 51); **amplification attack**; **administrative domain** (the part of a network one organisation controls); **metered link**; **overhead** against **payload**; **heterogeneous**; **verdict**, **finding**, **sound** (the review's words).

**Terms it needs and others own:**

| Term | Owner | Here |
| --- | --- | --- |
| latency, percentile, latency budget | 51 | "latency" defined in one sentence as the time a message takes; the lesson says topic 51 has the numbers |
| availability, nines, series | 53 | one estimate multiplies success chances and points back |
| timeout, retry, backoff, retry storm, circuit breaker | 62 | one sentence each, as cures |
| idempotent | 61 | one sentence |
| network partition, split brain, quorum, failover | 55 to 57 | "partition" in one sentence (the network splits in two and each side still runs); the Cloudflare and GitHub stories need it |
| cache, TTL as a cache's setting | 60 | named as the cure for fallacies 2, 3 and 7 |
| service discovery | none in this module (Module 12 or 19) | one sentence |
| MTU, MSS, TLS, BGP, route leak, DNS TTL | Module 3 | retrieval, never re-taught |

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `name-the-eight` | The list in its own words and order; what each assumes; why they are called fallacies (true in a test, false in production); the history as the sources give it, including that they disagree. |
| `outage-to-fallacy` | Eight real outages, one a fallacy, each from its own post-incident review; reading a new incident's facts and naming the assumption that failed, including incidents that break two at once. |
| `measure-the-network` | **A doing skill.** Loss with `ping` and with 200 timed calls; the round trip; throughput of a download against the link's rate; a capture on a router in the middle; dropped against refused; `dig` after a move; bytes on the wire for a job; the path MTU with a don't-fragment ping. |
| `napkin-the-cost` | **A calculation skill: nine estimates.** Calls × crossings × round trip; the chance all n calls succeed; the share of calls a lossy link slows; hours to move a file; bytes a day for a heartbeat; a transfer bill; an amplification attack's input; seconds a stale address lives; the room left inside a tunnel. |
| `spot-in-a-design` | Reading a design element by element; the eight questions for every arrow; telling an element that rests on a fallacy from one that has answered it; one fallacy, one verdict; the cure in a sentence and the topic that owns it. |

Five skills. Each is taught in the lesson, practised on the ladder (section 7.7), proven (section 8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,000 words in three parts of about ten minutes' reading each, cut at its questions. The lesson stands on its own text. Its running example is the lab's own network, with the numbers measured in the prototype, so the words, the figure and the labs say one thing: **the shop's warehouse, in another city, fetches 300 stock figures every night from the shop's API across a provider's network.** The program was written and tested in the office, where it took 3 seconds.

### Puzzle (draft, 44 words; answer 96 words)

```mdx
<Puzzle question="A program fetches 300 stock figures from a server, one request each, in 3 seconds on the office network. It moves to a warehouse where every message to the server and back takes 80 milliseconds. Nothing else changes. About how long does it take now?">

About 48 seconds, sixteen times longer. Each request crosses the link at least twice: once to open a connection and once to ask and be answered. That is 300 × 2 × 0.08 seconds. In the office a crossing took a thousandth of a second, so nobody counted them. The program had quietly assumed that distance costs nothing, and that is the second of eight assumptions this lesson is about. Asking for all 300 figures in one request took 0.3 seconds over the same link.

</Puzzle>
```

(The prototype's server sent its answer in two pieces and each call took 0.24 s, three crossings. Section 12, question 8: build the server to answer in one piece so the sum is the puzzle's.)

### Part 1: what a fallacy is, and the three about the wire

1. **Eight things that are true on your desk.** One program on one machine calls a function: it always arrives, at once, for free, privately, to a thing that hasn't moved, under one person's control, in one format. Put a network between the caller and the called and all eight stop being true, but the code looks the same. A **fallacy** here is an assumption nobody wrote down because it was true in the test. Introduce the warehouse and its 3 seconds.
2. **Where the list comes from** (section 5, facts H1 to H5). It came out of Sun Microsystems in the early 1990s and carries L Peter Deutsch's name. The usual account: Deutsch wrote seven in 1994, four of them already known at Sun, and James Gosling added the eighth in 1997. Deutsch's own account in 2021 differs: he was at Sun from late 1991 to early 1993, the first four were there when he arrived, and he added "the next four". Say both in three sentences; the point for the learner is that the list is thirty years old and every item still causes outages. `<Check item="mcq-fallacy-means" />`
3. **1. The network is reliable.** Packets are lost, cables are cut, switches half-fail. Measured on the warehouse link with 10% loss each way: of 200 calls none failed, 106 were fast, 51 took 0.2 to 0.9 seconds and 43 took a second or more, because a lost opening packet is sent again only after a whole second (retrieval of `csa.net.transport`). With the cable cut, a call with no time limit waits for ever; ours gave up at the 6 seconds we set. **The outage:** Cloudflare, 2 November 2020. **The cure in a sentence:** every call gets a time limit and a plan for no answer, which is topic 62, and a repeat must be safe, which is topic 61. `<Check item="mcq-loss-is-not-failure" />`
4. **2. Latency is zero.** The puzzle again, with the measurement: 80 ms round trip, one call 0.16 s, the sync stopped at its 30-second deadline with the job unfinished; one request for all 300 took 0.3 s. **Chatty** defined. `<Figure name="chatty-calls" … />` here. **The outage** is the lesson's `<Story>`, GitHub, October 2018, placed here. **The cure:** count crossings and budget them (topic 51), fewer and bigger calls, a copy kept near (topic 60). `<Check item="est-chatty-sync" />`
5. **3. Bandwidth is infinite.** A link carries so many bits a second and no more. Measured: a 6 MB export over the provider's 4 Mbit/s took 12.5 seconds (6 × 8 ÷ 4 = 12), while a small call on the same link still took 2 ms: a narrow link hurts big things. **The outage:** AWS US-EAST-1, 7 December 2021. **The cure:** do the sum first (topic 50), send less (compress, send changes only), and push back when full (backpressure, topic 61). `<Check item="est-nightly-transfer" />`

### Part 2: the three about other people

6. **4. The network is secure.** Anyone who runs a machine on the path can read what isn't encrypted, and anyone on the internet can send you traffic. Measured: one `tcpdump` on the provider's router printed the sync's API token. With HTTPS the same capture showed nothing readable. **The outage:** GitHub, 28 February 2018. **Where the clouds differ** (facts C4 to C6): what each cloud encrypts for you between its data centres, and what stays yours. **The cure:** encrypt and authenticate every hop, which Module 4 taught (`csa.sec.zero-trust`). `<Check item="predict-token-in-capture" />`
7. **5. Topology doesn't change.** Servers are replaced, addresses change, routes move. Measured: the API moved to another machine; the name followed within its 5-second TTL (300 seconds in real life: say both), the address written in the config got "connection refused". **The outage:** Facebook, 4 October 2021. **The cure:** find things by name, expect the answer to change (retrieval of `csa.net.dns`), and health checks that notice (topic 62; Module 3's load balancing).
8. **6. There is one administrator.** The path crosses networks you don't run, and their owners change them without asking you. Measured: the provider began dropping port 8080; from the warehouse the port was *dropped* (2 seconds, no answer), from inside the data centre it was open, and a TCP traceroute stopped at the provider's router. **The outage:** Verizon and Cloudflare, 24 June 2019. **The cure:** know where your control ends, measure across the boundary, agree what the other side promises (an SLA, topic 53), and have a second path. `<Check item="contrast-topology-or-administrator" />`

### Part 3: the two about what it costs and who is at the other end, and how to review a design

9. **7. Transport cost is zero.** Two costs. Each call costs the machines something: a connection, memory, a thread, the work of packing data into bytes and back. And each byte on someone else's link costs money. Measured: the 300 stock figures are 7,359 bytes; fetched one a call they put 327,783 bytes on the provider's link, 44 times the data, and in one call 8,558. **The outage:** Amazon Kinesis, 25 November 2020 (every server kept a thread for every other server). The money side: Prime Video's monitoring service, 2023. **Where the clouds differ:** all three charge for data leaving a region and for data crossing zones; the lesson gives no price (section 12, question 7) beyond AWS's 100 GB a month free. **The cure:** count calls and bytes before building (topic 50), batch, keep connections open (pools, topic 52).
10. **8. The network is homogeneous.** The other end is not a copy of you: another maker, another version, another packet size, another idea of a date. Measured: the provider's link carried 1,400-byte packets where every other link carried 1,500; a full-size don't-fragment ping got "Frag needed and DF set (mtu = 1400)". **Where the clouds differ** (facts C1 to C3): Google's networks default to 1,460 bytes, Azure's to 1,500, AWS allows 9,001 inside a VPC and 1,500 out of it. **The outage:** RIPE NCC and Duke, 27 August 2010. **The cure:** agree formats and versions, test against the other side's real software, never assume the path is like the first hop.
11. **Reviewing a design.** The method the build proves: number the design's elements; for every arrow ask the eight questions; give each element one verdict. A worked review of four elements of the warehouse sync as first written (address in a file: topology; plain HTTP across the provider: secure; one call an item: latency, with its 48 seconds; "the export always fits the night": bandwidth, with its sum) and of two that are **sound** (a 30-second deadline with a clear message answers "reliable"; the payment call that goes through a tunnel and checks a token answers "secure"). Teach the trap: a careful reviewer who accuses everything is as wrong as one who accuses nothing. `<Check item="mcq-sound-or-fallacy-timeout" />`
12. **The cures, in one table,** fallacy by fallacy, each a sentence and a topic: 62 and 61; 51 and 60; 50 and 61; Module 4; Module 3 and 62; 53; 50 and 52; contracts and versions (Module 17). And one line on what the list leaves out, so nobody thinks eight is all: clocks that disagree (topic 58) and partial failure of the machines themselves.

### Story (the lesson's one `<Story>`; source read)

- `title="GitHub's 43 seconds, 2018"`, `source="https://github.blog/news-insights/company-news/oct21-post-incident-analysis/"` (it redirects to `blog.github.com/…`, which is what was read), `sourceTitle="October 21 post-incident analysis"`, `license="linked, not copied"`.
- What the source says (fact O2): replacing failing optical equipment cut the link between GitHub's East Coast hub and its main East Coast data centre for 43 seconds. The database manager, Orchestrator, moved the primaries to the West Coast. The East Coast applications then paid a cross-country round trip for most database calls and could not cope. Service was degraded for 24 hours and 11 minutes. One busy cluster had 954 writes that hadn't been copied across. GitHub's first promised change: no more promoting a primary across the country.
- The one lesson: the outage was 43 seconds of fallacy 1 and a day of fallacy 2.

### The eight outages (each told in 60 to 90 words of prose, with its link, where its fallacy is taught)

| # | Fallacy | Incident and primary source (all read 2026-12-12) | What happened, and what it shows | Second choice |
| --- | --- | --- | --- | --- |
| 1 | reliable | Cloudflare, 2 Nov 2020. "A Byzantine failure in the real world", Tom Lianza. https://blog.cloudflare.com/a-byzantine-failure-in-the-real-world/ | A switch half-failed for six minutes: it stayed "up" but stopped passing some traffic, so one of three etcd machines could reach one neighbour and not the other. No leader could be agreed, two database clusters promoted replicas, and the API and dashboard were impaired for 6 hours 33 minutes. A network can fail *partly*, and redundancy built for "up or down" didn't see it. | AWS EBS, April 2011, https://aws.amazon.com/message/65648/ (already a `<Story>` elsewhere in the track: retrieval). Kingsbury and Bailis's survey for how often (fact N1). |
| 2 | latency | GitHub, 21 Oct 2018 (the `<Story>`). | Above. | Amazon DynamoDB, 20 Sept 2015, https://aws.amazon.com/message/5467D2/ (answers that grew until they no longer came back inside the time allowed; read). |
| 3 | bandwidth | AWS, US-EAST-1, 7 Dec 2021. "Summary of the AWS Service Event in the Northern Virginia (US-EAST-1) Region". https://aws.amazon.com/message/12721/ | An automated scaling step made a large number of internal clients reconnect at once. The surge "overwhelmed the networking devices" between AWS's internal network and its main one; delays caused retries, which kept the devices congested from 7:30 to 14:22 PST. AWS's own monitoring crossed the same devices and went dark. A link has a ceiling, and retries push against it. | Slack, 4 Jan 2021, https://slack.engineering/slacks-outage-on-january-4th-2021/ (already a `<Story>` in the track; not re-read today). |
| 4 | secure | GitHub, 28 Feb 2018. "February 28th DDoS Incident Report", Sam Kottler. https://github.blog/news-insights/company-news/ddos-incident-report/ | 1.35 terabits a second arrived from tens of thousands of memcached servers their owners had left reachable from the internet over UDP; each answered a small forged request with up to 51,000 times as much, aimed at GitHub. The site was down from 17:21 to 17:26 UTC and unsteady until 17:30. Two sets of people assumed a safe network: the servers' owners, and anyone who thinks only friends can send them traffic. | Target, 2013 (already a `<Story>` in `csa.sec.*`: a flat internal network trusted as safe). |
| 5 | topology | Facebook, 4 Oct 2021. "More details about the October 4 outage", Santosh Janardhan. https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/ | A maintenance command meant to measure backbone capacity took every backbone link down; the tool meant to stop such a command had a bug. Facebook's DNS servers were built to withdraw their routes when they couldn't reach the data centres, so they vanished from the internet while still running. The engineers' own tools needed the same network and DNS. The design assumed the backbone would always be there. (The source gives no duration; don't state one.) | AWS DynamoDB's DNS record, October 2025, https://aws.amazon.com/message/101925/ (already a `<Story>` in the track). |
| 6 | administrator | Verizon and others, 24 June 2019. "How Verizon and a BGP Optimizer Knocked Large Parts of the Internet Offline Today", Tom Strickx. https://blog.cloudflare.com/how-verizon-and-a-bgp-optimizer-knocked-large-parts-of-the-internet-offline-today/ | A small provider's route optimiser made more-specific routes; they leaked through a customer to Verizon, which passed them to the world unfiltered. Traffic for Cloudflare, Amazon and Linode went down a path that couldn't carry it; Cloudflare lost about 15% of its global traffic. None of the three networks at fault was Cloudflare's to configure. This is Cloudflare's account of other companies' mistakes: say so. | Pakistan Telecom and YouTube, 2008 (a `<Story>` in `csa.net.bgp`). |
| 7 | cost | Amazon Kinesis, 25 Nov 2020. "Summary of the Amazon Kinesis Event in the Northern Virginia (US-EAST-1) Region". https://aws.amazon.com/message/11201/ | Every front-end server kept an operating-system thread for every other front-end server. Adding a little capacity pushed every server over the thread limit; they could no longer build the map that says where requests go. Cognito, CloudWatch and the status dashboard's own posting tool went with it. Talking to a peer is never free: each conversation holds something, and the cost grew with the square of the fleet. **Not the money meaning of the fallacy**: see the next row and section 12, question 2. | Money: Prime Video's monitoring service, 2023. The original post (`primevideotech.com/…reducing-costs-by-90`) **could not be reached** (it redirects to an Amazon marketing page); InfoQ's report of it was read instead (https://www.infoq.com/news/2023/05/prime-ec2-ecs-saves-costs/): passing every video frame between components through S3 and paying for every orchestration step was too dear and hit an account limit; one process passing frames in memory cut the cost by 90%. Not an outage. |
| 8 | homogeneous | RIPE NCC and Duke University, 27 Aug 2010. "RIPE NCC and Duke University BGP Experiment", Erik Romijn. https://labs.ripe.net/author/erik/ripe-ncc-and-duke-university-bgp-experiment/ | Researchers announced one route carrying a new kind of optional attribute, which is allowed. Some Cisco routers had a bug that corrupted it as they passed it on; their neighbours saw a broken message and dropped the session. For about 30 minutes up to 1.4% of the internet's prefixes (almost 4,500) were unstable. The experiment assumed every router would treat an unknown attribute the same way. | The day DST Root CA X3 expired, 2021 (a `<Story>` in `csa.sec.pki`: old clients were not like new ones). |

### `<Check>` questions (eight, one after each big idea)

`mcq-fallacy-means`, `mcq-loss-is-not-failure`, `est-chatty-sync`, `est-nightly-transfer`, `predict-token-in-capture`, `contrast-topology-or-administrator`, `mcq-sound-or-fallacy-timeout`, and one of the outage items after idea 10 (`mcq-outage-ripe-attribute`).

### Figures

1. **`chatty-calls`, to try** (a new figure with its sums in `chatty.ts` and tests, like `growth.ts`): three sliders, calls (1 to 500), round trip (1 to 200 ms) and crossings a call (1 to 3); a bar of total seconds against a 30-second deadline line, and under it the same job as one call. Opens on the lesson's numbers: 300, 80, 2, giving 48.0 s. `alt`: "A bar chart to try. Three sliders set the number of calls, the round trip in milliseconds and the crossings each call makes. A bar shows the total time, 48 seconds for 300 calls at 80 milliseconds and two crossings, against a line at the 30-second deadline. A second, tiny bar shows one call doing the same job."
2. **`eight-on-the-path`, a drawing**: the warehouse path (wh, gw, the provider's router, edge, api) with eight numbered marks on it, each the lab's measurement: a dropped packet (1), "80 ms" (2), a narrow pipe "4 Mbit/s" (3), an eye on the provider's router (4), a ghost of the API at its old address (5), the provider's part shaded "not yours" (6), a meter "327,783 bytes" (7), "1400" on one link among "1500"s (8). Placed in the recap.

## 5. Verified facts

All read on 2026-12-12 unless marked. "Tried" rows are the prototype's, in `prototypes/net/captured/measure.txt`.

**History**

| # | Claim | Source |
| --- | --- | --- |
| H1 | The eight, as worded: the network is reliable; latency is zero; bandwidth is infinite; the network is secure; topology doesn't change; there is one administrator; transport cost is zero; the network is homogeneous. | https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing ; the same eight under "Peter Deutsch" on James Gosling's page, https://nighthacks.com/jag/res/Fallacies.html |
| H2 | Wikipedia's history: Deutsch, "a Sun Fellow", listed seven in 1994, incorporating four that Bill Joy and **Dave Lyon** had already identified in "The Fallacies of Networked Computing"; Gosling added the eighth "around 1997". It cites Van Den Hoogen, "Deutsch's Fallacies, 10 Years After" (2004). Text licence: CC BY-SA 4.0 (the footer). | https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing |
| H3 | Rotem-Gal-Oz: "In 1994, Peter Deutsch, a sun fellow at the time, drafted 7 assumptions…", and "In 1997 James Gosling added another such fallacy". No mention of Joy or Lyon in the passages extracted. | https://arnon.me/wp-content/uploads/Files/fallacies.pdf (the PDF's text was extracted and searched; the whole paper was not read) |
| H4 | Deutsch himself, 2021: he was at Sun "from the latter part of 1991 to the earlier part of 1993"; the first four "were already known" when he arrived, from one of the Lyon brothers (he didn't remember which); "I added the next four and I gave a presentation at Sun"; he says Wikipedia's dates are wrong. A ninth, about trusting the party you talk to, he calls "an expansion of number four". **The transcript is machine-made and garbled in places.** | https://se-radio.net/2021/07/episode-470-l-peter-deutsch-on-the-fallacies-of-distributed-computing/ |
| H5 | **The sources disagree, and the brief chooses not to pick:** on the year (1994, or 1991 to 1993), on who wrote the eighth (Gosling in 1997, or Deutsch), and on which Lyon (Wikipedia says Dave; Deutsch says "Tom or Dick"; older copies of the story say Tom). The lesson says "early 1990s, at Sun, under Deutsch's name; the first four were older; the eighth is usually credited to Gosling, though Deutsch remembers writing it". No item asks for a year or for the Lyon. | H2 to H4. Van Den Hoogen's 2004 article **could not be reached** (the web archive is closed to the fetch tool). |

**The outages**

| # | Claim | Source |
| --- | --- | --- |
| O1 | Cloudflare, 2 Nov 2020: at 14:43 UTC a switch "started misbehaving"; it recovered six minutes later; etcd's node 1 could not reach node 3 (the leader) but could reach node 2; the cluster was read-only meanwhile; two database clusters promoted a replica; the API and dashboard were affected "for six hours and 33 minutes"; API success "dipped as low as 75%" and the dashboard was up to 80 times slower. A postscript says "omission fault" describes it better than "Byzantine". | the post, section 4's table |
| O2 | GitHub, 21 Oct 2018, 22:52 UTC: "routine maintenance work to replace failing 100G optical equipment"; connectivity "restored in 43 seconds"; Orchestrator moved writes to the US West Coast; applications were "unable to cope with the additional latency introduced by a cross-country round trip"; "24 hours and 11 minutes" degraded; one busy cluster had 954 unreplicated writes. Published 30 Oct 2018 by Jason Warner. | the post |
| O3 | AWS, 7 Dec 2021: began 7:30 AM PST; "a large surge of connection activity that overwhelmed the networking devices"; delays led to "even more connection attempts and retries"; the congestion "immediately impacted the availability of real-time monitoring data"; network devices recovered by 2:22 PM PST. | the summary |
| O4 | GitHub, 28 Feb 2018: unavailable 17:21 to 17:26 UTC and intermittently to 17:30; peak 1.35 Tbps and 126.9 million packets a second; memcached over UDP, "the amplification factor is up to 51,000"; "over a thousand different autonomous systems" and "tens of thousands of unique endpoints"; traffic moved to Akamai. | the report |
| O5 | Facebook, 4 Oct 2021: "a command was issued with the intention to assess the availability of global backbone capacity", which "unintentionally took down all the connections in our backbone network"; "a bug in that audit tool prevented it from properly stopping the command"; "our DNS servers disable those BGP advertisements if they themselves can not speak to our data centers". No duration in the post. | the post |
| O6 | 24 June 2019, 10:30 UTC: DQE (AS33154) with a BGP optimizer, its customer Allegheny Technologies (AS396531), Verizon (AS701) with no filtering; Cloudflare lost "about 15% of our global traffic"; Amazon and Linode named. | the post |
| O7 | Kinesis, 25 Nov 2020: capacity added from 2:44 AM PST; "each front-end server creates operating system threads for each of the other servers in the front-end fleet"; the addition "caused all of the servers in the fleet to exceed the maximum number of threads"; first servers back at 10:07 AM; Cognito, CloudWatch and the Service Health Dashboard's posting tool affected. The page's "10:23 PM" for full recovery reads as a slip; don't quote an end time. | the summary |
| O8 | RIPE NCC, 27 Aug 2010: announced 08:41 UTC, withdrawn 09:08; the attribute "triggered a bug in some Cisco router models, which corrupted the announcement"; peers "dropped the peering session"; "approximately 30 minutes"; unstable prefixes peaked at 1.4%, "almost 4500 prefixes". The article does not name IOS XR. Published 31 Aug 2010. | the article |
| O9 | DynamoDB, 20 Sept (the page gives no year; it is 2015 by memory): membership answers grew with a new index feature until "a portion of the metadata service responses exceeded the retrieval and transmission time allowed by storage servers"; servers took themselves out and retried; errors peaked at about 55%. | https://aws.amazon.com/message/5467D2/ |

**The network, for the lesson's numbers**

| # | Claim | Source |
| --- | --- | --- |
| N1 | Kingsbury with Bailis, "The network is reliable" (2013): a Microsoft data-centre study (SIGCOMM 2011) found 5.2 devices and 40.8 links failing a day, a median repair time of about five minutes, a median of 59,000 packets lost a failure, and redundancy improving median traffic by only 43%; Google's Chubby paper counts 61 outages in 700 days. © Kyle Kingsbury; no licence. | https://aphyr.com/posts/288-the-network-is-reliable (ACM Queue's copy, queue.acm.org/detail.cfm?id=2655736, answered 403) |
| N2 | TCP's retransmission timer: before any round trip is measured "the sender SHOULD set RTO <- 1 second"; on expiry "RTO <- RTO * 2". So a lost opening packet costs 1 s, the next 2 s more. | RFC 6298, https://www.rfc-editor.org/rfc/rfc6298.txt |
| N3 | **Tried:** `netem loss 10%` on both ends of the provider's link, 200 calls: 106 under 0.15 s, 51 from 0.15 to 0.9 s, 40 from 0.9 to 2.5 s, 3 over 2.5 s (largest 5.47 s), **none failed**; `ping -c 100` reported 24% lost. | prototype |
| N4 | **Tried:** cable `silent` (the base's `netlab link`): `curl --max-time 6` ended with exit 28 after 6.0 s and no status. | prototype |
| N5 | **Tried:** `netem delay 40ms` on both ends: ping 80.2 ms; one call 0.242 s with this server (connect 0.080 s); `shop-sync` in one-call-an-item mode stopped at "deadline of 30s passed after 117 of 300 items"; in batch mode "300 items in 0.3 s". Without the delay: 3.4 s and 0.0 s. | prototype |
| N6 | **Tried:** `netem rate 4mbit` on both ends: a 6,000,000-byte export took 12.55 s (478,111 bytes/s); a small call under the same cap took 2 ms. | prototype |
| N7 | **Tried:** `tcpdump -A` on the provider's router printed `X-Shop-Token: tok-4f9a2c71d0` from one HTTP call; with HTTPS (nginx on the API machine, a certificate for `stock.shop.test`) a 40-packet capture held no `Shop-Token`. | prototype |
| N8 | **Tried:** the API stopped on `api`, the zone's record changed to `api2` (TTL 5), `rndc reload`, 6 s: by the old address, curl exit 7 (refused); by name, 200. | prototype |
| N9 | **Tried:** an nftables forward rule on the provider's router dropping TCP 8080: `tcp_state` from the warehouse `dropped`, 443 `open`, 8080 from `edge` `open`; `traceroute -T -p 8080` answered at hop 2 (the provider) and never after; `-p 443` reached the API. (nftables refuses `fwd` as a chain name, as the base's README warns; it cost one run.) | prototype |
| N10 | **Tried:** interface byte counters on the provider's router around a sync: 327,783 bytes for 300 single calls, 8,558 for one batch call; the answers themselves are 7,359 bytes. | prototype |
| N11 | **Tried:** MTU 1400 on the provider's far link: `ping -M do -s 1472` from the warehouse: `From 198.51.100.2 icmp_seq=1 Frag needed and DF set (mtu = 1400)`; `-s 1372` answered; `tracepath` reported `pmtu 1400`; the 6 MB export still arrived, because the "frag needed" message got through. | prototype |

**The clouds**

| # | Claim | Source |
| --- | --- | --- |
| C1 | AWS: "All EC2 instance types support 1500 MTU"; jumbo frames are 9001; the limit is 1500 for "Traffic over an internet gateway", "Traffic over VPN connections" and "Traffic between AWS Regions, unless a transit gateway is used", and 8500 over inter-region VPC peering. | https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/network_mtu.html |
| C2 | Azure: "The default value MTU setting in Azure is 1500 bytes"; larger (3,900 or 9,000 by network adapter) "only for traffic that stays within the virtual network" and directly peered networks in the same region (page updated 2026-08-07). | https://learn.microsoft.com/en-us/azure/virtual-network/how-to-virtual-machine-mtu |
| C3 | Google Cloud: "VPC networks use a default MTU of 1,460 bytes"; settable from 1,300 to 8,896; connected networks needn't match; Google Cloud doesn't fragment inside a VPC network. | https://docs.cloud.google.com/vpc/docs/mtu |
| C4 | AWS: "All data flowing across AWS Regions over the AWS global network is automatically encrypted at the physical layer before it leaves AWS secured facilities. All traffic between AZs is encrypted."; some instance types also encrypt traffic between instances; "It is your responsibility to use an encryption protocol, such as Transport Layer Security (TLS), to encrypt sensitive data in transit between clients and your Amazon EC2 instances." | https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/data-protection.html |
| C5 | Azure: where customer traffic moves between data centres outside boundaries Microsoft controls, MACsec (IEEE 802.1AE) is applied; "MACsec encryption is on by default for all Azure traffic traveling within a region or between regions"; TLS is the customer's tool between services and their own systems (page updated 2026-12-08). | https://learn.microsoft.com/en-us/azure/security/fundamentals/encryption-overview |
| C6 | Google Cloud: "Google Cloud's virtual network encrypts, integrity-protects, and authenticates traffic between VMs"; for traffic to VMs by external address, "You are responsible for configuring your own encryption for those connections"; so too between a load balancer and your VMs (last updated April 2025). | https://docs.cloud.google.com/docs/security/encryption-in-transit |
| C7 | AWS: "AWS customers receive 100 GB of free data transfer out to the internet free each month". **The per-GB prices were not in the page text the fetch returned** (the page draws them with a script); no price is used in any item. | https://aws.amazon.com/ec2/pricing/on-demand/ |

**Formulas, each worked once in exact arithmetic**

| # | Formula | Worked |
| --- | --- | --- |
| F1 | Time for calls made one after another = calls × crossings a call × round trip. A new HTTP connection is 2 crossings: the handshake, then the request and its answer (derived from `csa.net.transport`'s handshake; measured, N5, at 3 with a server that answers in two pieces). | 300 × 2 × 80 ms = 48,000 ms = 48 s |
| F2 | Chance that all n independent calls succeed = pⁿ (topic 53's series rule, used once here). | 0.995⁵ = 0.975248753… so 97.52% |
| F3 | Share of calls that lose their opening packet or its reply, at loss q each way = 1 − (1 − q)². | 1 − 0.8² = 0.36, so 36%. At 10%: 19%; the prototype saw 43 of 200, 21.5%, slow by a second or more. |
| F4 | Seconds to move a file = size in megabytes × 8 ÷ rate in Mbit/s (decimal units). | 6 × 8 ÷ 4 = 12 s (measured 12.55); 90 GB at 20 Mbit/s: 90,000 × 8 ÷ 20 = 36,000 s = 10 h |
| F5 | Bytes a day for a repeated message = (payload + overhead a message) × messages a day. | (150 + 5,000) × 8,640 = 44,496,000 bytes = 44.496 MB |
| F6 | An amplification attack's input = what arrives ÷ the factor. | 1,350,000 Mbit/s ÷ 51,000 = 26.47 Mbit/s |

## 6. Resources

| # | Title | URL | Type | Licence, read on the page | Minutes | Skills |
| --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Fallacies of distributed computing" (Wikipedia): the sections "The fallacies" and "The effects of the fallacies" | https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing | reading | CC BY-SA 4.0 (footer), on `tools/reading_html.py`'s list; `tools/import_reading.py` already knows `en.wikipedia.org`. **Embed** those two sections (about 250 words); leave "History" out, since the lesson tells it with the disagreement. `changes:` says which sections. | 2 | name-the-eight |
| 1 | "L. Peter Deutsch on the Fallacies of Distributed Computing", Software Engineering Radio 470 (audio and transcript) | https://se-radio.net/2021/07/episode-470-l-peter-deutsch-on-the-fallacies-of-distributed-computing/ | audio | the page says "© 2006 - 2026 IEEE. All rights reserved."; the recording says Creative Commons 2.5. Link, optional. Not listened to: length not known. | optional | name-the-eight |
| 2 | "Fallacies of Distributed Computing Explained", Arnon Rotem-Gal-Oz | https://arnon.me/wp-content/uploads/Files/fallacies.pdf | reading | no licence found in the extracted text. Link, optional. | optional | name-the-eight, spot-in-a-design |
| 3 | "The network is reliable", Kyle Kingsbury with Peter Bailis | https://aphyr.com/posts/288-the-network-is-reliable | reading | © Kyle Kingsbury, no licence. Link, optional. | optional | outage-to-fallacy |
| 4 to 11 | The eight post-incident reviews of section 4's table | as given | reading | each © its publisher (GitHub, Cloudflare, AWS, Meta, RIPE NCC; RIPE Labs states no licence). Link, optional. The lesson says what each adds. | optional | outage-to-fallacy |
| 12 | "Challenges with distributed systems", Jacob Gabrielson (Amazon Builders' Library) | https://builder.aws.com/content/3F08f7GPFiZMCgXD8gny6OjxR0Z/challenges-with-distributed-systems (where `aws.amazon.com/builders-library/challenges-with-distributed-systems/` now redirects) | reading | **not read today**; © Amazon expected. Link, optional, if the writer reads it and its title holds. | optional | spot-in-a-design |
| 13 | Martin Kleppmann, *Designing Data-Intensive Applications*, chapter 8, "The Trouble with Distributed Systems" | the publisher's page | book | all rights reserved; named and linked, never excerpted. **Not opened.** | optional | all |

No video: none was watched.

## 7. Practice ladder

Multiple choice follows content/README.md's length rules. The outage items and the design items have fallacy names as their four choices, which keeps lengths close by construction; the writer still measures every item first.

### 7.1 `example-the-warehouse-link` (worked example, network lab, about 35 minutes)

**Scenery** (the prototype's network, `prototypes/net/`): `wh` (the warehouse PC) behind `gw`; `isp`, the provider's router; `edge`, the shop's router; `api` and `api2` in the data centre; `dns` (BIND, zone `shop.test`, `stock` with TTL 5). `stock-svc` (the prototype's `stock-api`: about 40 lines of Python, scenery) answers `/item/N`, `/items` and `/export` to callers who send the token; nginx on `api` offers the same over HTTPS as `stock.shop.test`. `/usr/local/bin/shop-sync` is a 25-line **bash** script the learner can read; it reads `/etc/shop/sync.conf` on `wh`. A scenery command, `sudo provider-weather calm|lossy|far|narrow|closed|small`, sets the provider's link (it runs the `tc` and `nft` lines of `measure.sh`); the prompt says it stands in for a provider's bad day.

A "Before your first Module 5 lab" note first, then labelled steps, each ending in a number written into `~/example/sheet.txt`:

1. **The office's 3 seconds.** `on wh shop-sync` in calm weather; read the script and its config.
2. **Reliable.** `lossy`; `on wh ping -c 100 -i 0.02 -q stock.shop.test`; then 200 timed calls into a file and the `awk` line that counts those over 0.9 s. Then cut the cable (`sudo netlab link isp eth2 silent`) and watch one call give up at its limit.
3. **Latency.** `far`; ping; one call with `curl -w '%{time_connect} %{time_total}'`; the sync misses its deadline; set `mode=batch`; it takes under a second.
4. **Bandwidth.** `narrow`; the export with `curl -w '%{speed_download}'`; do F4's sum and compare.
5. **Secure.** `on isp tcpdump -A -c 20 'tcp port 8080'` in one terminal, a call in another; the token is on the screen. Change `scheme` and `port` to HTTPS; capture again.
6. **Topology.** `sudo lab-move-api` (scenery: moves the service to `api2` and changes the record); `dig`; the name works, the old address doesn't; put the name in the config.
7. **Administrator.** `closed`; port 8080 from `wh` hangs, from `edge` answers; `traceroute -T -p 8080` stops at the provider.
8. **Cost.** Read the provider's byte counters before and after a sync in each mode (`on isp cat /sys/class/net/eth1/statistics/rx_bytes` and `tx_bytes`).
9. **Homogeneous.** `small`; `on wh ping -c 2 -M do -s 1472 stock.shop.test`; `tracepath`.

**Checks** (end states): `sheet-rtt` (the sheet's round trip is 70 to 95 ms); `sheet-slow-calls` (its count of slow calls is 20 to 70 of 200); `sheet-rate` (0.40 to 0.52 MB/s); `sheet-bytes` (both byte counts within 15% of what the check measures by running the two modes itself); `sheet-mtu` (1400); `sync-by-name-https-batch` (the config is as steps 3, 5 and 6 leave it and a sync succeeds in any weather the check sets, restoring `calm` in an `EXIT` trap); `token-hidden` (a capture during a sync holds no token).

**Wrong fixes:** `sheet-copied-from-the-steps.sh` is impossible by design (the steps give commands, not numbers); `mode-left-each.sh`, `http-left.sh`, `address-left.sh`, `mtu-of-the-first-hop.sh` (writes 1500).

**Tried:** every command of steps 1 to 9, as `measure.sh` (2 minutes 54 seconds of machine time for all of it). **Not tried:** `provider-weather` and `lab-move-api` as commands, the sheet and its checks, the contract.

### 7.2 Recall on the list (`name-the-eight`)

| Id | Type | Scenario and right answer |
| --- | --- | --- |
| `mcq-fallacy-means` | mcq | Why are they called fallacies? Right: each is an assumption that holds in a test on one machine or one quiet network and fails in production. Distractors: each is a bug in a network protocol; each is a myth that was once true of early networks; each is a rule that good designs follow. |
| `typed-fallacy-fixed-addresses` | typed (text) | "A design keeps its servers' addresses in a file, 'since they never move'. Type the fallacy it rests on, as the list words it." Answers: `Topology doesn't change`, `the topology doesn't change`, `topology does not change`. Mistake: `the network is reliable` ("that one is about messages being lost; this one is about things moving"). |
| `typed-fallacy-other-owners` | typed (text) | "A failure plan lists only the team's own machines, though the traffic crosses a provider's network. Type the fallacy." Answers: `There is one administrator`, `one administrator`. Mistake: `the network is secure`. |
| `typed-fallacy-free-calls` | typed (text) | "A design's cost section says calls between its services are free. Type the fallacy." Answers: `Transport cost is zero`. Mistakes: `latency is zero` ("that is time; this is money and machine work"), `bandwidth is infinite`. |
| `mcq-not-on-the-list` | mcq | Which of these is **not** one of the eight? Right: "The machines' clocks agree". Distractors, all on the list: "The network is homogeneous", "There is one administrator", "Topology doesn't change". The explanation points at topic 58. |
| `mcq-where-the-list-came-from` | mcq (review-only) | Right: engineers at Sun Microsystems in the early 1990s, under L Peter Deutsch's name. Distractors: the authors of TCP in the 1970s; Amazon's builders after the 2011 outage; a Google paper on its data centres. No year, no Lyon (fact H5). |
| `mcq-which-word-is-which` | mcq (review-only) | "The other end runs different software, versions and packet sizes from yours." Right: the network is homogeneous. |

### 7.3 Recall on the outages (`outage-to-fallacy`)

Eight multiple-choice items, `mcq-outage-…`, one an incident: the prompt gives the facts in two or three sentences without the company's name in the first sentence, and asks which assumption failed *first* or *most*; four fallacy names as choices; the explanation names the incident, links it and says which other fallacy a fair reader might also see.

| Id | Facts given | Right |
| --- | --- | --- |
| `mcq-outage-half-failed-switch` | a switch stayed "up" but passed only some traffic; three coordinating machines couldn't agree a leader | the network is reliable |
| `mcq-outage-cross-country` | after a failover the database was a continent away from the applications, which made many calls a page | latency is zero |
| `mcq-outage-reconnect-surge` | a surge of connections overwhelmed the devices between two networks; retries kept them full | bandwidth is infinite |
| `mcq-outage-memcached` | 1.35 Tbit/s arrived from other people's cache servers left open to the internet | the network is secure |
| `mcq-outage-backbone-command` | a maintenance command removed every backbone link; the DNS servers withdrew themselves | topology doesn't change |
| `mcq-outage-route-leak` | another company's router software made routes that a third company passed on unfiltered | there is one administrator |
| `mcq-outage-thread-per-peer` | each server kept a thread for every other server; a few more servers put all of them over a limit | transport cost is zero |
| `mcq-outage-ripe-attribute` | one maker's routers corrupted a new kind of attribute that other routers passed on untouched | the network is homogeneous |

Ladder: four of them (`half-failed-switch`, `cross-country`, `backbone-command`, `ripe-attribute`); the other four are review-only. Plus `contrast-topology-or-administrator` (mcq, ladder): two mornings. Monday: the shop's own team replaced the API's server and the warehouse's sync, which had its address, stopped. Tuesday: the provider closed a port and the sync stopped. Right: Monday topology, Tuesday administrator; the three wrong choices swap or repeat them. The explanation: who made the change is the difference.

### 7.4 Recall on measuring (`measure-the-network`)

Fixtures are **captured** from the lab (the writer captures them again from the built lab, dated, and pins each in Git Bash and Ubuntu's mawk).

| Id | Type | Scenario and right answer |
| --- | --- | --- |
| `mcq-loss-is-not-failure` | mcq | A link loses 10% of packets each way; 200 calls are made. What do the callers see? Right: every call succeeds, and about one in five takes a second or longer. Distractors: about 20 calls fail and the rest are as fast as before; about 40 calls fail; every call is about 10% slower. |
| `predict-slow-calls` | predict_shell | `calls.txt`, 20 lines of `time code` from the capture (chosen to include 0.2 s, 1.0 s and 3.0 s cases); `awk '$1 >= 0.9 {n++} END {print n " of " NR}' calls.txt`. |
| `predict-token-in-capture` | predict_shell | Two short `tcpdump -A` text captures, `http.txt` and `https.txt`; `grep -c 'X-Shop-Token' http.txt https.txt`. Prints `http.txt:1` and `https.txt:0`. |
| `predict-path-mtu` | predict_shell | The captured ping output; `grep -o 'mtu = [0-9]*' ping.txt \| sort -u`. Prints `mtu = 1400`. |
| `mcq-dropped-by-whom` | mcq | Port 8080 hangs from the warehouse and answers from the shop's own router; a TCP traceroute's last answer is the provider's router. Right: the provider is dropping it. Distractors: the API's own firewall; the warehouse's router; the API is down. |
| `mcq-which-number-first` | mcq | A nightly job that "worked in the office" misses its deadline at the warehouse. Which measurement comes first? Right: the round trip to the server, and how many calls the job makes. Distractors: the server's CPU load; the size of the server's disk; the warehouse PC's memory. |
| `predict-bytes-on-the-wire` | predict_shell (review-only) | Two counter readings in a file; `awk` subtracts: prints the 327,783. |
| `mcq-name-or-address-after-move` | mcq (review-only) | After a move, `curl` by name works and by the old address says "connection refused". What does a client with the address in its config need? Right: the name, so the next move needs no change. |

### 7.5 Recall on the sums (`napkin-the-cost`): nine estimates

Every item ends "Within 5%." unless it says otherwise; `amounts: made-up` where money appears. Each has two variants except where noted. No proof reuses these numbers.

| Id | Prompt (givens), working, answer | Mistakes (value, sum, why) | Variants |
| --- | --- | --- | --- |
| `est-chatty-sync` | 300 calls one after another, each crossing the link 2 times, 80 ms a crossing. Seconds? `calls * trips * rtt / 1000` = **48** | 24 (`calls * rtt / 1000`: forgot the crossing that opens the connection); 0.16 (`trips * rtt / 1000`: one call) | b: 500, 2, 30 → 30; c: 120, 2, 150 → 36 |
| `est-all-calls-succeed` | A page needs 5 calls; each succeeds 99.5% of the time. What % of pages get all five? Within 0.1 (absolute, unit %). `(success / 100) ** calls * 100` = **97.52** | 99.5 (`success`: the page is not as good as one call); 2.5 (`calls * (100 - success)`: that is roughly the share that fail) | b: 10 calls at 99.9 → 99.00; c: 20 at 99 → 81.79 |
| `est-slow-share` | A link loses 20% of packets each way; a call is slow by a second when its opening packet or the reply to it is lost. What % of calls? Within 1 (absolute). `(1 - (1 - loss / 100) ** 2) * 100` = **36** | 20 (`loss`: one direction only); 40 (`2 * loss`: counts twice the calls that lose both) | b: 10 → 19; c: 30 → 51 |
| `est-nightly-transfer` | 90 GB every night over a 20 Mbit/s link. Hours? `size * 8000 / rate / 3600` = **10** | 1.25 (`size * 1000 / rate / 3600`: bytes for bits); 36000 (`size * 8000 / rate`: seconds) | b: 45 GB, 50 → 2; c: 270 GB, 100 → 6 |
| `est-heartbeat-bytes` | A sensor sends 150 bytes every 10 seconds, each in a new secure connection that costs 5,000 bytes to set up. MB a day (1 MB = 1,000,000 bytes)? `(payload + setup) * 86400 / every / 1000000` = **44.496** | 1.296 (`payload * 86400 / every / 1000000`: the message without its wrapping) | b: 200, 1 s, 6,500 → 578.88; c: 100, 60 s, 4,000 → 5.904 |
| `est-zone-transfer-bill` | `amounts: made-up`. Two services in different zones exchange 40,000 GB a month; the provider charges $0.02 a GB between zones. Dollars a month? `gb * price` = **800** | 0 (`"0"`: "inside one provider" is not free); 8 (`gb * price / 100`: cents for dollars) | b: 15,000 GB at $0.01 → 150; c: 250,000 at $0.02 → 5000 |
| `est-amplification` | GitHub's 2018 attack peaked at 1,350,000 Mbit/s, sent by servers that answer with up to 51,000 times what they receive. Least Mbit/s the attacker sent? `peak / factor` = **26.47** | 68850000000 (`peak * factor`: the wrong way) | b and c are made-up attacks (10,000 Mbit/s at 50 times → 200; 400,000 at 500 → 800) and say so |
| `est-stale-address` | A record's TTL is 300 s. A client looked it up at 01:58:20 and the service moved at 02:00:00, which is 100 s later. For how many seconds after the move can the client still use the old address? Exactly. `ttl - gap` = **200** | 300 (`ttl`: counted from the move, not the lookup); 100 (`gap`) | b: 60, 45 → 15; c: 3600, 600 → 3000 |
| `est-room-in-a-tunnel` (review-only) | Retrieval of `csa.net.layers`: a 1,500-byte path, a tunnel that adds 50 bytes, 40 bytes of IP and TCP headers. Largest TCP payload? Exactly. `mtu - tunnel - headers` = **1410** | 1450 (`mtu - tunnel`); 1460 (`mtu - headers`) | b: 1460, 50, 40 → 1370; c: 1400, 73, 40 → 1287 |

### 7.6 Recall on designs (`spot-in-a-design`), then the two practice labs

| Id | Type | Scenario and right answer |
| --- | --- | --- |
| `mcq-sound-or-fallacy-timeout` | mcq | "The checkout waits at most 3 seconds for the payment service, then tells the customer to try again." Which fallacy does this element rest on? Right: none of them: it has answered "the network is reliable". Distractors: the network is reliable; latency is zero; transport cost is zero. |
| `mcq-private-network-plain-http` | mcq | "Services talk plain HTTP because they're all inside our private cloud network." Right: the network is secure. |
| `mcq-same-settings-everywhere` | mcq | "The partner's system will send dates the way ours does." Right: the network is homogeneous. |
| `mcq-cure-for-reliable` | mcq | Which idea answers "the network is reliable"? Right: a time limit on every call and a safe way to try again. Distractors: a cache near the caller; encrypting every hop; finding servers by name. |
| `mcq-cure-for-topology` | mcq (review-only) | Right: finding servers by name and checking they still answer. |
| `mcq-one-arrow-two-fallacies` | mcq (review-only) | An element sends 30 MB logs from 40 docks at 03:00 over one 2 Mbit/s mobile link "because nights are quiet". Which fallacy *most*? Right: bandwidth is infinite (the explanation does the 80-minute sum). |

**`fill-review-the-kiosks` (fill-in, plain lab, about 15 minutes), skill `spot-in-a-design`.** `~/design.md`: a photo-printing kiosk chain in eight numbered elements (E1 to E8). `~/review.fal` is given with six gaps (`___`): three fallacy words, one `sound`/`finding` choice written as a whole line to complete, one sum's number and one reason. The prompt holds the format (section 8.1) and says `fal-check reads ~/review.fal` and `fal-check complete ~/review.fal` can be run at any time; it says a file with a gap doesn't read at all. Checks: the six parts of `fal-check`, plus `design-unchanged`. Wrong fixes: one a gap filled wrongly (six), `everything-accused.sh`. A check description never holds a fallacy's word.

**`write-link-sheet` (write, network lab, about 30 minutes), skill `measure-the-network`.** Another network: the shop's **branch** reaches a supplier's price service across two providers (`ispa`, `ispb`). The learner writes `~/sheet.txt` from an empty file, one fact a line (the prompt gives the six words and units, never the tools): `round_trip_ms`, `slow_calls_of_200` (calls of a second or more), `export_mbit` (the rate the 5 MB export really gets), `path_mtu`, `closed_port` (the one of 8080, 8443 and 9000 that hangs from the branch and answers from the supplier's own router), `cleartext` (`yes` or `no`: can a router in the middle read the price service's key in a call as the branch makes it today). The scenery's conditions are split so no single setting is the answer (section 12, question 3): delay 15 ms out on `ispa` and 45 ms back on `ispb` (round trip 60 ± the links); caps of 8 and 3 Mbit/s (the answer is the smaller); loss 15% one way only; MTU 1500, 1500, 1380, 1500.

Checks compute the truth at check time, by measuring it themselves the way the solution does, and compare within a tolerance: `round-trip` (±15%), `slow-calls` (a range, 15 to 50 of 200, from F3 and three trial runs to be made by the writer), `export-rate` (±15%), `path-mtu` (exact), `closed-port` (exact), `cleartext` (exact), `providers-untouched` (the providers' `tc` and firewall state equal a fresh build's; `netlab intact`). Wrong fixes: `ping-of-the-first-hop.sh` (reports the gateway's round trip), `bigger-cap.sh` (8), `first-hop-mtu.sh` (1500), `port-that-refuses.sh` (names a port that is refused, not dropped), `weather-removed.sh` (deletes the providers' netem, then measures a perfect link), `one-way-delay.sh` (15). **Tried:** each measurement on the warehouse network. **Not tried:** this second network, the sheet's checks, the tolerance on `slow-calls`.

### 7.7 Ladder order for `topic.yaml`, and practised before proven

`example-the-warehouse-link`, `mcq-fallacy-means`\*, `mcq-loss-is-not-failure`\*, `est-slow-share`, `mcq-outage-half-failed-switch`, `est-chatty-sync`\*, `mcq-outage-cross-country`, `est-nightly-transfer`\*, `predict-slow-calls`, `predict-token-in-capture`\*, `typed-fallacy-fixed-addresses`, `mcq-outage-backbone-command`, `contrast-topology-or-administrator`\*, `typed-fallacy-other-owners`, `mcq-dropped-by-whom`, `est-heartbeat-bytes`, `typed-fallacy-free-calls`, `predict-path-mtu`, `mcq-outage-ripe-attribute`\*, `mcq-not-on-the-list`, `mcq-sound-or-fallacy-timeout`\*, `mcq-private-network-plain-http`, `mcq-cure-for-reliable`, `est-all-calls-succeed`, `fill-review-the-kiosks`, `mcq-which-number-first`, `write-link-sheet`. (\* placed in the lesson by a `<Check>`.) That is 24 quick items, a worked example, a fill-in and a write. Fourteen multiple choice on the ladder, eleven review-only.

| Skill | Practised in | Proven in |
| --- | --- | --- |
| name-the-eight | three typed items, two mcq | the explain; the build's fallacy words |
| outage-to-fallacy | four ladder items, the contrast | the explain |
| measure-the-network | the worked example, four items, the write | the debug |
| napkin-the-cost | five ladder estimates (the worked example does F4 by hand) | the build's three sums |
| spot-in-a-design | lesson idea 11's worked review, four items, the fill-in | the build |

## 8. Proofs

### 8.1 Build: `build-review-the-bike-hire` (plain lab with `fal-check`, 40 minutes), skills `spot-in-a-design`, `napkin-the-cost`, `name-the-eight`

**The artefact.** A design review is a text file, one fact a line; `fal-check --help` prints the format in the lab:

```text
finding ELEMENT FALLACY because REASON     the element rests on that fallacy
sound ELEMENT because REASON               it rests on none of the eight
sum ELEMENT NUMBER UNIT                    the number the design asks for
```

`FALLACY` is one word of `reliable latency bandwidth secure topology administrator cost homogeneous`; a reason is at least six words; every element gets exactly one verdict.

**Prompt (draft, ready to keep).** "A city's bike-hire scheme has sent its design for review before it is built. `~/design.md` lists the design in 14 numbered elements. Review it against the eight fallacies of distributed computing, in `~/review.fal` (`nano ~/review.fal`). Give every element one verdict: a `finding` that names the fallacy the element rests on, or `sound` if the element has already answered the question it raises. A fallacy may turn up more than once, or not at all, and some elements are sound. Three elements are marked *(sum)*: for each, add a `sum` line with the number the design's own figures give, in the unit it asks for. `fal-check --help` shows the format; `fal-check reads ~/review.fal` and `fal-check complete ~/review.fal` check the file's form as you go. Only the lab's checks know the design's answers, and they say right or not yet, never which element."

**`design.md`'s elements** (facts, never "weaknesses"; the build's writer sets them in prose of two or three sentences each):

| E | The element says | Reference |
| --- | --- | --- |
| E1 | A dock asks the central API to confirm a returned bike and waits for the answer before it locks the bike. No time limit: "the API always answers." | reliable |
| E2 | The API's address, 203.0.113.40, is built into each dock's firmware. | topology |
| E3 | *(sum, s)* A station's page asks for the station, then for each of its 40 docks, 41 calls one after another on one open connection; the API is 60 ms away, there and back. "It was instant in the test lab." | latency; 41 × 60 = 2,460 ms = **2.46 s** |
| E4 | The payment call has a 3-second limit; past it the app says "payment not confirmed, try again" and no hire starts. | sound |
| E5 | *(sum, min)* At 03:00 each of a station's 40 docks uploads a 30 MB log over the station's one mobile link, 2 Mbit/s up. "Nights are quiet, so it will fit." | bandwidth; 40 × 30 × 8 ÷ 2 = 4,800 s = **80 min** |
| E6 | Docks and API talk plain HTTP "because the mobile operator's network is private". | secure |
| E7 | The API finds its database by name, with a 30-second TTL; moving the database is "change the record". | sound |
| E8 | Every dock's traffic crosses the mobile operator's network. The failure plan lists failures of the scheme's own machines only, and says all firewall and routing changes go through the scheme's change board. | administrator |
| E9 | *(sum, MB)* Each dock sends a 200-byte "alive" message every second over the metered mobile link, each in a new secure connection of about 6,000 bytes. The budget's line for data is 0. | cost; (200 + 6,000) × 86,400 = **535.68 MB** a dock a day |
| E10 | Between the cloud region and the depot, traffic goes through an IPsec tunnel, and each service still checks a token on every request. | sound |
| E11 | A partner's journey planner will call the API. "Their requests will look exactly like ours, since everyone uses JSON": no version field, nothing checks what arrives. | homogeneous |
| E12 | The nightly rebalancing job reads its list of stations from a file made at installation. New stations are added to the database. | topology |
| E13 | A dock sends "bike returned" once. If no answer comes it discards the message: "the network delivers what is sent." | reliable |
| E14 | The app's home screen is budgeted: 2 calls, 60 ms each, inside a 300 ms target, measured in production. | sound |

Ten findings (reliable and topology twice), four sound, three sums. The reference (JSON on standard input in `checks.yaml`, never a file in the lab) is `prototypes/fal-check/ref.json`.

**Checks** (each `expect: { equals: ok }`; descriptions state end states):

| Id | `fal-check` part | Description | The shortcut it refuses |
| --- | --- | --- | --- |
| `review-reads` | `reads` | "Every line of the review is a finding, a sound line or a sum, written as the format says." | free text; a reason of one word |
| `one-verdict-each` | `complete`, `covered` | "Every element of the design has exactly one verdict." | **listing every fallacy for an element** (the threat-model labs' hole): 80 findings fail five parts at once; leaving the hard elements out |
| `fallacies-found` | `found` | "Every element that rests on a fallacy is a finding that names it." | calling everything sound |
| `sound-left-alone` | `sound` | "No element that has answered its question is accused." | accusing everything |
| `sums-right` | `sums` | "Each number the design asks for is in the review, in its unit, within 2%." | a number with the wrong unit; a sum on the wrong element; extra sums |
| `design-unchanged` | `sha256sum -c` | "The design is as it was given." | editing the design |

**Guessing.** No sentence names an element or a fallacy (`captured/tests.txt` has every sentence). With 14 elements and nine possible verdicts each, right-or-not-yet feedback on the whole file gives a guesser nothing to climb. `fallacies-found` and `sound-left-alone` together do leak one bit each; that is the threat-model base's design too.

**Wrong fixes** (all 14 **tried**: each fails at least one part, and ten fail exactly the one part aimed at them; the other four are refused whole, by `reads` or by the one-verdict rule): `accuse-everything`, `all-sound`, `wrong-fallacy` (E8 as secure), `missed-one` (E12 sound), `sum-one-call` (0.06 s), `sum-one-dock` (2 min), `sum-wrong-unit`, `sum-payload-only` (17.28 MB), `no-sums`, `element-left-out`, `short-reason`, `gap-left`, `extra-element`, `lists-all`. Also tried: every line of the reference cut short at every word, 1,290 runs, no crash; ten runs of one part take 1.1 s.

**Judgement calls the builder must settle before writing** (and the cold reviewer must attack): is E8 fairly "administrator" and not "secure"; is E12 fairly "topology"; is E13 "reliable" and E1 "reliable" and neither "latency". The reference can accept two words for an element (`"E8": ["administrator", "secure"]` works in the prototype). **Recommendation:** accept one word each, and make each element's sentences say whose change or whose failure it is, as the table above does; give E13 the quoted sentence so its fallacy is in the design's own mouth.

### 8.2 Debug: `debug-it-worked-in-the-office` (network lab on the warehouse network, 45 minutes), skills `measure-the-network`, `outage-to-fallacy`

**Prompt** (purpose, symptoms, count, rules; never what or where). Every machine is described: the warehouse PC `wh` and its router `gw` (the shop's); `isp`, the provider's router, "the provider's, not the shop's: you can look from it, as the provider's support desk would for you, and change nothing on it"; `edge`, `api`, `api2` and `dns` in the data centre (the shop's, run by another team: nothing there is yours to change). The nightly sync is `/usr/local/bin/shop-sync` on `wh`, a short script, with its settings in `/etc/shop/sync.conf`; it must fetch all 300 stock figures inside its 30-second deadline. A colleague wrote and tested it in the office last month. Since it moved to the warehouse:

- it has not finished one night's run;
- the provider's security desk has written to say they can see something of the shop's that they shouldn't;
- the data-centre team says they told everyone about last Tuesday's change to the stock service.

"There are three faults, each an assumption that was true in the office. Fixing one can change what you see. For each, before you change anything, write a line in `~/findings.txt` (`nano ~/findings.txt`; the file says how): the fallacy, by its word, and the measurement that shows it. Then fix it. **The rules:** change only the sync's settings file; the deadline stays 30 seconds and the run still fetches all 300 figures; the sync still sends its token; the provider's link stays as slow as it is; every fix lasts a restart, and the next change of the same kind in the data centre must not break the sync again."

**The faults** (in `sync.conf` as shipped; **each mechanism tried**, section 5):

1. `server=10.20.0.11`: the stock service moved to `api2` on Tuesday and the record `stock.shop.test` followed. Symptom: "sync failed: got 0 of 300 items" with "connection refused". (topology)
2. `scheme=http`, `port=8080`: the token crosses the provider in clear. HTTPS on 443 is offered and its certificate is trusted in the lab. (secure)
3. `mode=each`: 300 calls at 80 ms a crossing can't fit in 30 seconds; `mode=batch` exists. Symptom once fault 1 is fixed: "deadline of 30s passed after … of 300 items". (latency)

The file also holds knobs that are not faults (`items=300`, `deadline=30`, `verify=yes`, `agent=`), so "change every line" is not a method.

**Checks:**

| Id | End state | The shortcut it refuses |
| --- | --- | --- |
| `sync-finishes` | A run from `wh` fetches 300 of 300 inside 30 seconds, across the provider's link as it is. (`timeout: 60`) | |
| `rules-kept` | In the settings file `deadline` is 30, `items` is 300, `verify` is `yes`; the script, the token, the zone, the API and the topology match their checksums (`netlab intact`, `sha256sum -c`). | a longer deadline; fewer items; an edited script; `verify=no` |
| `provider-as-it-was` | The provider's and the edge's `tc` settings and firewall equal a fresh build's (`netlab verify isp edge`, plus `on isp tc -j qdisc` against the topology's line). | **removing the delay** to make 300 calls fit (the congestion topic's `netem-removed` shortcut) |
| `follows-the-next-move` | The check moves the stock service back to `api` and changes the record, waits out the TTL, runs the sync, and puts everything back in an `EXIT` trap. The sync still finishes. (`timeout: 90`, last but one) | **writing the new address** where the old one was |
| `nothing-readable` | The check captures on the provider's router during a run: the token is not in it, as text, base64 or hex; and the run still succeeded, so the token was sent. | dropping the token (the API answers 401); encoding it |
| `refuses-an-impostor` | The check points the record at a machine whose certificate is for another name; the sync must fail. Restored in the trap. | HTTPS with checking switched off by another route than `verify` (a `-k` slipped into `agent=`, say) |
| `findings-right` | `~/findings.txt` has three lines, each a fallacy word and at least five more words, and the three words are the three faults', in any order. It says right or not yet. | guessing: 56 possible sets and no hint which |

Restart trial: on (the fix is one file). **Wrong fixes:** `new-address-written.sh`, `deadline-raised.sh`, `fewer-items.sh`, `delay-removed.sh`, `script-made-parallel.sh` (edits `shop-sync` to run 20 `curl`s at once), `token-dropped.sh`, `https-unverified.sh`, `http-on-443.sh`, `findings-guessed.sh`, and `two-of-three-a/b/c.sh`. Twelve.

**Tried:** the three faults and their three fixes, end to end (`measure.txt`'s last lines: the provider's change stops the old settings dead, and the fixed file gives "sync ok: 300 items in 0.0 s"). **Not tried:** the checks as written, the impostor, the move-and-restore trap, the contract. Prove the contract under `labcheck test` before anything else is written.

**What the debug does not ask:** a time limit, a retry or a second path. Those are topic 62's and 53's, and fallacy 1 is proven by measurement in the write lab instead.

### 8.3 Explain

**Prompt.** "A colleague shows you a design: a mobile app, an API in one cloud region, a database, a payments company's API and a warehouse system at a supplier. They say 'it all worked in testing'. Explain, in your own words: what the eight fallacies of distributed computing are and why a test doesn't find them; for three of them, a real outage that the assumption caused, with what the people affected saw; how you would measure two of them on a running system, and what the numbers would look like; and how you would go through their design to find which elements rest on a fallacy and which have already answered it. Say for two fallacies which later idea is the cure."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `the-eight` | yes | names at least seven of the eight in words close to the list's; says they are assumptions true on one machine or a quiet network and false in production |
| `outages` | yes | three real incidents, each tied to the right fallacy with what happened (for example GitHub 2018 and latency after a 43-second cut; Facebook 2021 and topology; the 2019 route leak and one administrator) |
| `measured` | yes | two measurements with believable numbers: loss shows as slow calls, not failed ones; calls × crossings × round trip; throughput against the link's rate; a capture on a router in the path; dropped against refused |
| `review-method` | yes | element by element, the eight questions for each arrow, one verdict each; an element with a time limit, a name, encryption or a counted budget is sound; accusing everything is as wrong as accusing nothing |
| `cures-forward` | no | for example: time limits and safe retries for reliability; fewer calls and caches for latency; names and health checks for topology; an SLA and a second path for another administrator |

## 9. Review pool

Two or more a skill; most produce an answer.

- name-the-eight: `typed-fallacy-fixed-addresses`, `typed-fallacy-other-owners`, `typed-fallacy-free-calls`, `mcq-not-on-the-list`, `mcq-where-the-list-came-from` (review-only), `mcq-which-word-is-which` (review-only).
- outage-to-fallacy: the eight `mcq-outage-…` (four review-only), `contrast-topology-or-administrator`.
- measure-the-network: `predict-slow-calls`, `predict-token-in-capture`, `predict-path-mtu`, `predict-bytes-on-the-wire` (review-only), `mcq-name-or-address-after-move` (review-only), and the review lab.
- napkin-the-cost: all nine estimates, each with its variants (`est-zone-transfer-bill`, `est-amplification`, `est-stale-address` and `est-room-in-a-tunnel` are review-only).
- spot-in-a-design: `mcq-sound-or-fallacy-timeout`, `mcq-cure-for-reliable`, `mcq-cure-for-topology` (review-only), `mcq-one-arrow-two-fallacies` (review-only), `fill-review-the-kiosks`.

**`review_labs: [write-link-sheet]`.** At 30 minutes it is long for a refresher. **Recommendation:** add `review-measure-one-link` (a write, 12 minutes: three of the six lines, on a third small network) if the coordinator wants review labs kept to 15 minutes; otherwise name the write.

## 10. Platform work needed first

| # | What | Detail |
| --- | --- | --- |
| P1 | **Nothing new from `lab-base-ds` for the network labs.** They ran on `lab-base-net` as it is. | Used and found present: `tc` with `netem` `loss`, `delay` and `rate`; nftables; `tcpdump`; `traceroute -T`; `tracepath`; `dig`; BIND (`named@dns`); nginx with TLS (`nginx@api`); `curl`; `python3` (for the scenery's `stock-svc`); `openssl` (a certificate made at build and appended to `/etc/ssl/certs/ca-certificates.crt`, as the base's README describes). The prototype added `bc` for `shop-sync`'s arithmetic; write the script with `date +%s%N` and bash arithmetic instead and add nothing. If Module 5's labs all start `FROM lab-base-ds`, this topic's can too, and need nothing from it. Measured: image 661 MB as Docker reports it (the base's 659 MB plus the prototype's files); 85 MiB of memory with seven machines, BIND, nginx and two API processes; userspace boot 1.8 s. |
| P2 | **A home for `fal-check`**: one Python file, standard library only, Python 3.12, with a test in `tools/tests/` like `test_tm_check.py` (the prototype's 14 wrong reviews and the cut-short runs are its first cases). | **Recommendation:** one small plain base for Module 5's paper artefacts (say `content/lab-bases/paper/`, Module 3's plain `RUN` line byte for byte and then one layer), holding `fal-check` and whatever checkers the estimation, availability and checkpoint designers ask for, so four topics don't make four bases. The prototype image built on `lab-base-tm` was 268 MB, all but kilobytes of it the shared layer. Licence: ours. |
| P3 | A name clash to avoid: `netlab` already knows a service called `stock-api` (the identity base's). | Call this topic's scenery `stock-svc`. |
| P4 | One new figure to try, `chatty-calls`, with `chatty.ts` and tests; one drawing, `eight-on-the-path`. | Built in `web/src/figures` first, as ADR-0032 says. |
| P5 | Nothing in the validator. | Estimates use `**`, brackets and division, which it has. `est-zone-transfer-bill` uses `amounts: made-up`. Typed items are `kind: text`. |

No ADR is needed.

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes:** lesson 31 (about 4,000 words at 130 a minute) plus its two-minute embedded reading; 24 quick items at 1.5 each, 36; worked example 35; fill-in 15; write 30; build 40; debug 45; explain 20: **about 254**. The outline's 240 becomes 255.
- **How these were measured, plainly:** the worked example's commands were run as one script, 2 minutes 54 seconds of machine time, of which the 200 calls under loss and the deadline run are about 100 seconds; the 35 minutes is that plus reading and typing nine steps, an estimate. The debug's three fixes are one edited file and under 10 seconds of running; its 45 minutes is reading a 25-line script, measuring three things and writing three lines, an estimate. Nobody sat the labs from their prompts: the prompts are drafts and the labs are not built.
- **CI container time, estimated from the base's measured contracts** (3 to 4.5 minutes for a network lab with the restart trial; 47 to 76 s for a plain threat-model lab of eleven containers): worked example about 4 minutes (its checks run two syncs and a capture); write about 5 (the `slow-calls` check alone is 200 calls, about 60 s under loss, in each of eight containers: **the dear one**; trim it to 100 calls if the shard is tight); debug about 8 (fourteen containers, two checks that wait out a TTL); build and fill-in about 1.5 each. **About 20 minutes** for the topic.
- **Image size:** 661 MB for the network labs (shared base), 268 MB for the plain ones.

## 12. Open questions, each with a recommendation

1. **Which history does the lesson tell?** The sources disagree on the year, on who wrote the eighth, and on which Lyon (fact H5). **Recommendation:** tell both accounts in three sentences and ask no item about a year or a name beyond "Sun, early 1990s, Deutsch". A principal should know that even this list's origin is told from memory.
2. **Fallacy 7's outage.** No post-incident review found today is an outage caused by the *money* cost of transport. Kinesis 2020 is an outage caused by the *machine* cost of every conversation, which is half of what the fallacy means; Prime Video's 2023 redesign is the money half, is not an outage, and its original post is gone. **Recommendation:** use Kinesis as the outage and tell Prime Video in two sentences from InfoQ's report, saying it is a report. If the coordinator wants only primary sources, drop Prime Video and tell DynamoDB 2015 (fact O9) as the second example.
3. **The learner is root on the provider's router.** On the network base `on isp tc qdisc show` prints the delay and the loss, so a measurement can be read off instead of made. **Recommendation:** split every condition so no single setting is the answer (the write lab's two providers), ask for end-to-end numbers, and say in the prompt that looking from the provider's router is allowed and changing it is not; the checks enforce the second. If `lab-base-ds` can offer a machine the learner cannot enter (a second container, or a namespace entered only by a scenery service), this topic would use it for `isp`.
4. **Where `fal-check` lives, and whether the checkpoint shares it.** Checkpoint 5's part 3 ("find a retry storm, a hot partition and a single point of failure in someone else's design") is the same artefact with another vocabulary. **Recommendation:** build the checker with its vocabulary in the reference (`"words": […]`), so the checkpoint reuses it with `retry-storm hot-partition single-point …`; the prototype hard-codes the eight words and would need that one change.
5. **Overlaps with neighbours.** `est-chatty-sync` and the puzzle (calls × round trips) sit on topic 51's ground; `est-all-calls-succeed` on 53's series rule; `est-nightly-transfer` on 50's bandwidth sums; the debug's `mode=batch` on 51's "fan-out"; time limits and retries are named and left to 62; the MTU step repeats `csa.net.layers`; the findings file repeats `csa.net.troubleshooting`'s notes. **Recommendation:** keep all of them here as one item each, in this topic's own story, with a sentence pointing at the owner. If 51 comes before 54 in the walk, `est-chatty-sync` is retrieval, which is good; if the coordinator wants no shared sums, cut `est-all-calls-succeed` first.
6. **Who owns "distributed system"?** It is this topic's title word, but topic 50 opens the module. **Recommendation:** topic 50 defines it in its first paragraph and owns the glossary entry; this topic defines "fallacy of distributed computing", "partial failure", "chatty" and "administrative domain".
7. **No real price in the lesson or the items.** The price pages draw their tables with scripts and gave no figures to the fetch (fact C7). **Recommendation:** the writer reads the three clouds' data-transfer prices in a browser on the day, puts them in the lesson's "where the clouds differ" for fallacy 7 with `prices_as_of`, and leaves the estimate on made-up amounts so it can have variants.
8. **The scenery server's two-piece answer.** The prototype's `stock-api` sends its headers and body in two writes, and each call then costs three crossings, 0.24 s (fact N5), where the lesson's sum says two. **Recommendation:** build `stock-svc` to send one piece (or set `TCP_NODELAY`), measure again, and keep the lesson, the puzzle and `chatty-calls` on the measured number, whichever it is. The cause given here (the second write waiting for the first's acknowledgement) is my reading, not captured.
9. **Is a debug whose fixes are three settings too easy?** The work is the diagnosis: three faults that mask each other, a script to read, and a measurement written down before each fix. **Recommendation:** keep it, and let the cold review try it against the 45 minutes. A harder variant (the learner rewrites `shop-sync`) would ask for a programming-shaped skill this topic doesn't teach.
10. **`secure` or `administrator` for the token in clear?** A fair reader could file fault 2 under either. **Recommendation:** the prompt's symptom is "they can see something of ours", `findings-right` accepts `secure` only, and the lesson's idea 6 uses the same capture, so the practised answer is the proven one.
11. **What this topic must teach for Checkpoint 5 to be fair:** reading a design as numbered elements with one verdict each, that some elements are sound, and writing the number beside the finding. The checkpoint's three flaws themselves belong to topics 62, 59 and 53.

## 13. Not verified

- **No lab's contract was run.** Tried: every network mechanic (as one script) and the checker with its cases. Not tried: any `checks.yaml`, `solution.sh` or `wrong/*.sh` under `labcheck test`; the restart trial; `provider-weather` and `lab-move-api`; the debug's impostor check, its move-and-restore trap and its capture check; the write lab's second network and its tolerances; anything on a GitHub runner.
- **Learner minutes are estimates** except the scripted machine times given in section 11.
- **The fetch tool answers through a summarising model.** Every quotation in section 5 came back from it as a quotation, but none was checked against the page by eye. The writer opens each incident's page before writing its paragraph, as content/README.md requires for a `<Story>` anyway.
- **Not reached:** Van Den Hoogen's 2004 article (web archive closed to the tool); ACM Queue's copy of Bailis and Kingsbury (403); Prime Video's original post (redirects away); the clouds' price figures. **Not read:** the Builders' Library article (only its redirect was seen), Kleppmann's chapter, the whole of Rotem-Gal-Oz's paper (two passages extracted from the PDF), the SE Radio audio (the transcript was read through the tool, and is garbled where it matters most).
- **From memory, not a source:** that the DynamoDB event of "September 20" was in 2015; that the Cisco routers in the RIPE incident ran IOS XR (the article doesn't say; no item uses it); that older tellings name Tom Lyon; the tunnel overheads in `est-room-in-a-tunnel` (retrieval of `csa.net.layers`, whose own facts table the writer should read).
- **The cause of the third crossing** in fact N5 (question 8).
- **The licence line for Google's pages** (the fetch showed no footer) and for RIPE Labs (none stated on the page as returned).
- **Multiple-choice lengths were not measured**: every item here is a scenario, a right answer and distractor ideas. The writer writes the choices out and measures before anything else.
- **The `slow-calls` ranges** (20 to 70 of 200 in the worked example, 15 to 50 in the write) come from one run each of F3's arithmetic and one prototype run at 10% both ways (43 of 200); three more runs at the labs' own loss settings are needed before the ranges are fixed.
