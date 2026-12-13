# Writing brief: `csa.ds.time` (topic 58), Time

Design only; nothing here is in the repository. Sources were read on 2026-12-12 and 2026-12-13, each as the page's own text fetched with `curl` (kept in `sources/`), and each fact says so. Lab mechanics marked **tried** ran on 2026-12-12 and 2026-12-13 in Docker 29.10.1 (kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in privileged systemd containers started as `labcheck` starts them. Everything started was removed afterwards. Prototype files are under `prototypes/` beside this brief: `base/` (the clock parts asked of `lab-base-ds`), `exp1/` (the experiments' scripts), `paper/clock-check` (the checker of the written artefact), `build-kettle/` and `debug-price/` (two whole labs with their contract runs), `contract.py` (after the estimation designer's, with systemd labs added).

## 1. What the learner will be able to do

1. Say why two machines' clocks disagree (**drift**, **skew**), how NTP measures the difference from four timestamps, and why the answer is only good to half the round trip; read `chronyc tracking` and `chronyc sources` and say how wrong a clock is and how wrong it could be.
2. Keep a fleet's clocks right: at least four time servers so that a wrong one is outvoted, time sync that starts at boot and gets through the firewall; and find why a server's clock is wrong.
3. Tell the **wall clock** from the **monotonic clock** and say which to use for what; say what a step, a slew, a leap second and a **leap smear** each do to a running program; name each cloud's time service and what it promises.
4. Say why "the latest write" is ambiguous: predict which write last-write-wins keeps when clocks are skewed, and say when two writes are **concurrent**, so that no clock could order them.
5. Stamp an event diagram by hand with **Lamport timestamps** and **vector clocks**, give the happened-before relation for any two events, and say what each kind of clock can and cannot tell you.
6. Explain **TrueTime**: a clock that answers with an interval, and the **commit wait** that turns the interval into a guarantee; work out what the wait costs; place hybrid logical clocks (CockroachDB) beside it.

**The six-month core**, which the review pool is built around:

- A clock is a number that is wrong by an unknown amount. NTP's estimate is wrong by up to half the round trip plus the server's own error; `chronyc tracking` gives the three parts (system time, root delay, root dispersion). One server cannot be checked; four can outvote one.
- Elapsed time comes from the monotonic clock; the wall clock can jump, and at a leap second it can go backwards.
- Last-write-wins keeps the write with the bigger timestamp, which is the write from the faster clock. Two writes closer together than the clocks' error have no "latest".
- Lamport: add one for each event; on receive take the bigger of yours and the message's, then add one. If a happened before b then L(a) < L(b), never the other way round.
- Vector: one counter a machine; on receive take the bigger in each place, then add one to your own. a happened before b exactly when a's vector is no bigger anywhere and smaller somewhere; otherwise they are concurrent.
- TrueTime gives [earliest, latest]; Spanner waits out the uncertainty (about twice the average error bound, 4 ms in the paper) before it shows a commit. Uncertainty is paid for in latency.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.replication]` (topic 56), which the designers' brief says names last-writer-wins and leaves its clock problem here, and which reaches `csa.ds.consistency`.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.sec.federation` | Its glossary owns **NTP**, **time server**, **time sync** and **leeway** (searched 2026-12-13). Its worked example and Checkpoint 4 part 2 showed a clock eight minutes out breaking a sign-in, on the identity base's stand-in time sync. This topic links those terms and says once what is different here: chrony itself is the client. |
| `csa.sec.audit` | "UTC, from a synced clock: without it events from two servers can't be put in order" and its review item `mcq-utc-clock`. This topic is the explanation that item promised. |
| `csa.net.load-balancing`, the network base's first lesson | machines as `on M`, `name@machine` services, `journalctl -u`, `nftables@M` and `/etc/nftables.conf` (Module 1 and `csa.net.firewalls` taught nftables). |
| `csa.linux.services` | `systemctl enable`, `restart`, `is-enabled`; the journal. |
| `csa.ds.replication` (56) | **multi-leader replication**, **conflict**, **last-writer-wins**, **CRDT**. This topic uses LWW as its running example and never teaches CRDTs. |
| `csa.ds.consistency` (55) | **linearizability** (one sentence where TrueTime's "external consistency" is named). |

**Terms this topic defines** (its `glossary.yaml`; none is defined in another topic's glossary, searched in `content/topics/*/glossary.yaml` on 2026-12-13): clock drift (and ppm), clock skew (aliases: clock offset), stratum, root delay, root dispersion, falseticker, step and slew, wall clock (alias: time-of-day clock), monotonic clock, UTC, leap second, leap smear, happened-before, concurrent events, logical clock, Lamport timestamp (alias: Lamport clock), vector clock, version vector (one sentence), TrueTime, uncertainty interval, commit wait, hybrid logical clock (alias: HLC). PTP and TAI get a sentence each and no entry.

**Section 7's split:** agreed. One addition: leases and fencing tokens are topic 57's; this topic gives only "never from the wall clock" (idea 4).

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `clock-sync` | Drift in ppm and what it adds up to; NTP's offset and delay from four timestamps; the error bound (half the root delay plus root dispersion plus the remaining offset); reading `chronyc tracking`, `sources` and the journal; why one source cannot be checked and four can outvote one; time sync at boot and through a firewall. **A calculation skill (five estimates) and a doing skill (a write lab, the debug).** |
| `wall-and-monotonic` | Two clocks on every machine; step against slew; a paused VM; leap seconds and the 24-hour smear; never mixing smeared and unsmeared sources; each cloud's time service and its stated accuracy. |
| `latest-write` | What last-write-wins does with skewed clocks, on real commit timestamps; lost and diverged writes; "concurrent" as "neither could have known of the other"; why a timestamp from one machine means nothing exact on another. **Three estimates.** |
| `lamport-clocks` | The two rules; stamping a diagram; the total order with ties broken by machine name; what the numbers cannot tell (a smaller number does not mean earlier). |
| `vector-clocks` | The rules; comparing two vectors; before, after or concurrent; version vectors and siblings in one paragraph; the cost (one counter a machine). |
| `truetime` | An interval instead of an instant; GPS and atomic clocks; the sawtooth; commit wait; what it costs in latency and what halving the uncertainty buys; HLC and a configured maximum offset as the cheaper cousin. **A calculation skill: four estimates.** |

Six skills. Each is taught in the lesson, practised on the ladder before a proof asks for it (7.8), and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words in four parts of about 30 minutes, cut at its questions. The main resource is a video that plays in the page (section 6), so the lesson's own text carries the architect's facts the video does not: chrony, the clouds, leap smear, TrueTime.

**`<Puzzle>` draft.** `question="Two database servers each accept a change to the same price. The change on server B is made three seconds after the one on server A. Both servers keep 'the latest write'. Which price do they end up with?"` Answer: "It depends on their clocks, not on what happened. Each server stamps its write with its own clock, and the bigger stamp wins. If B's clock runs four seconds behind A's, B's later write carries the smaller stamp and is thrown away. In this topic's lab you will watch PostgreSQL do exactly that, and then order the same events in a way no clock can spoil."

**Part 1: clocks you can measure (ideas 1 to 3).**

1. **A clock is a guess.** A quartz crystal counts; heat and age make it count a little fast or slow: **drift**, in parts per million. 1 ppm is 86.4 ms a day (fact 20); Spanner's design assumes a worst case of 200 ppm (fact 1). Two machines' clocks therefore differ: **skew**. Nobody can see "the true time"; a machine can only ask another.
2. **How NTP asks.** Four timestamps: sent (T1), arrived (T2), answered (T3), back (T4). Delay = (T4 − T1) − (T3 − T2); offset = ((T2 − T1) + (T3 − T4)) / 2 (fact 6), worked on one example (fact 21). The sum assumes the trip out took as long as the trip back. When it didn't, the answer is wrong by half the difference, and can be wrong by up to half the whole round trip. `<Figure>` 1 here. `<Check item="est-ntp-offset" />`.
3. **Reading chrony.** `chronyc tracking`: *System time* (how far the clock is from what chrony believes), *Root delay* and *Root dispersion*; chrony's own bound: clock error ≤ |system time| + root dispersion + root delay / 2 (fact 7). `chronyc sources`: `*` followed, `+` combined, `x` a **falseticker**, `?` unreachable; the `+/-` column is that source's bound. **Strata**: 1 is a server with a reference clock, each hop adds one. One source cannot be checked; with two that disagree chrony cannot tell which lies; chrony's FAQ asks for at least three (fact 8) and this course says four, so that one can be wrong while another is down. **Step and slew**: a small error is slewed away (the clock runs a little fast or slow), a big one is stepped (`makestep`), and a step can move time backwards. The lab's one stand-in, said once: the lab's machines share Docker's real clock, so a machine's clock here is an offset, chrony runs as it does anywhere (with `-x`, "measure, don't set"), and a small helper does the kernel's part of applying chrony's correction. `<Check item="mcq-sources-x" />`, `<Check item="est-error-bound" />`.

**Part 2: which clock, and whose (ideas 4 and 5).**

4. **Two clocks on every machine.** The **wall clock** says what time it is and may jump; the **monotonic clock** only says how long since some start, and never goes back. Timeouts, rates and "how long did that take" come from the monotonic clock. **Leap seconds**: 27 so far, the last at the end of 2016, UTC − TAI = −37 s; none at the end of December 2026 (fact 9); the 2022 General Conference on Weights and Measures decided to widen the allowed gap "in, or before, 2035", which ends leap seconds as we know them (fact 10). `<Story>` here (below). The clouds **smear**: Google and AWS spread the second over 24 hours, noon to noon UTC, a change of about 11.6 ppm (facts 11 and 12), so no clock steps; a smeared and an unsmeared source must never be mixed (fact 11). **Where the clouds differ** (facts 12 to 14): AWS, the Amazon Time Sync Service at `169.254.169.123` (and `fd00:ec2::123`), smeared, with an unsmeared PTP hardware clock on supported instances; Google Cloud, `metadata.google.internal`, smeared, and "remove any external NTP servers"; Azure, the host's time through a PTP device (`/dev/ptp_hyperv`) read by chrony, backed by Microsoft's GPS stratum 1 devices, with no smear stated on the page and a pause of up to 30 seconds during host maintenance that the clock must recover from. A paused VM is the cloud's own way of making a clock wrong. `<Check item="mcq-which-clock" />`.
5. **"The latest write".** Multi-leader replication (topic 56) with last-write-wins: each server stamps a change with its wall clock at commit, and on a conflict the bigger stamp is kept. With clocks 8 seconds apart, the second write loses. The worked example shows PostgreSQL logging it: `CONFLICT: remote UPDATE ... Resolution: keep_local`, with both timestamps (fact L5). Then the deeper point: even with clocks 1 ms apart, two writes 0.5 ms apart have no "latest". And two writes made by servers that had not heard of each other's write are **concurrent**: no clock, however good, makes one of them the cause of the other. `<Check item="est-lww-which-wins" />`.

**Part 3: order without clocks (ideas 6 and 7).**

6. **Happened-before and Lamport's clock.** a happened before b when they are on one machine in that order, or a is the sending of a message and b its arrival, or there is a chain of those (Lamport 1978; fact 15). Otherwise they are concurrent. **Lamport timestamps**: each machine keeps a counter; before each event add one; a message carries the sender's count; on receive, take the bigger of your count and the message's, then add one. A worked diagram of two machines and two messages, stamped line by line in the file format the labs use. What it gives: if a happened before b then L(a) < L(b), and sorting by (count, machine name) is one order everybody agrees on. What it does not give: L(a) < L(b) says nothing. `<Figure>` 2 here. `<Check item="est-lamport-receive" />`, `<Check item="mcq-lamport-smaller" />`.
7. **Vector clocks.** One counter a machine, kept in a fixed order. Local event or send: add one to your own. Receive: take the bigger number in each place, then add one to your own. Compare: a happened before b exactly when every number of a is ≤ b's and one is smaller; neither way round means concurrent. The same diagram stamped again. What a database does with it: a **version vector** per value lets Dynamo-style stores keep both of two concurrent writes as siblings instead of throwing one away (topic 56 owns what happens next). The cost: a number for every machine, on every message. `<Check item="typed-compare-vectors" />`.

**Part 4: a clock that admits its error (idea 8).**

8. **TrueTime.** Google's Spanner asks its clock a different question. `TT.now()` returns an interval, earliest to latest, guaranteed to hold the true time (fact 1). GPS and atomic-clock time masters in every datacentre; each machine asks them every 30 seconds and widens its interval between askings by a worst-case drift of 200 µs a second, so the error bound is a sawtooth "from about 1 to 7 ms", 4 ms on average (fact 1). **Commit wait**: a transaction picks a timestamp and then waits until that timestamp has certainly passed everywhere, an expected wait of at least twice the average bound (fact 2), before anyone may see it. Two transactions where one started after the other finished therefore always carry timestamps in the right order: last-write-wins made safe by paying for the uncertainty in latency. The paper measures the wait at about 5 ms (fact 2). The cheaper cousin: a **hybrid logical clock** (a wall-clock reading with a Lamport-style counter behind it) and a configured **maximum offset**; CockroachDB's default is 500 ms, and a node that finds itself out by 80% of it against half the others shuts itself down (fact 16). `<Check item="est-commit-wait" />`.

**`<Story>`: "Cloudflare's leap second, 2017".** Source: https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/ ("How and why the leap second affected Cloudflare DNS", John Graham-Cumming, 2017-01-01; **read as text** 2026-12-12, `sources/cloudflare-leap.html`), `license="linked, not copied"`. What the page says, for the writer to retell in under 200 words: at midnight UTC on New Year's Day 2017 a number inside Cloudflare's DNS software "went negative when it should always have been, at worst, zero"; the code measured how long an upstream lookup took by subtracting two readings of the wall clock (Go's `time.Now()`, which then gave no monotonic reading); during the leap second the clock went back, the negative value reached code that picks a resolver at random by weight, and that code panicked; some lookups for names using CNAME records failed, at peak about 0.2% of DNS queries; the most affected machines were patched in 90 minutes and the fix was everywhere by 06:45 UTC. Their own heading names the belief at fault: that time cannot go backwards. The lesson to keep: elapsed time comes from the monotonic clock.


**`<Figure>` ideas (both new; `web/src/figures` has neither, listed 2026-12-13):**

1. `ntp-exchange`, **to try**: two vertical time lines (client, server) and the four timestamps of one exchange. Two sliders, the delay out and the delay back (0 to 100 ms), and a fixed true offset. Under it the two sums, live, and the line "NTP says the clock is X ms off; it is really Y; the error is half of (out − back)". Its sums go in a file of their own with tests, as `subnet.ts` does. It shows the one thing the lab measures (L2).
2. `event-diagram`, a drawing: three machines as horizontal lines, events as dots, messages as arrows, each dot labelled with its Lamport number above and its vector below, using the lesson's own worked diagram. Two concurrent events are circled.

## 5. Verified facts

Web sources: every row was read **as the page's own text** (`curl -sL`, then searched; files in `sources/`) on the date given, unless it says "summary only".

| # | Claim | Source |
| --- | --- | --- |
| 1 | TrueTime: `TT.now()` returns a `TTinterval` "guaranteed to contain the absolute time during which TT.now() was invoked"; ε is "typically a sawtooth function of time, varying from about 1 to 7 ms over each poll interval", so the average is "4 ms most of the time"; "The daemon's poll interval is currently 30 seconds, and the current applied drift rate is set at 200 microseconds/second, which together account for the sawtooth bounds from 0 to 6 ms. The remaining 1 ms comes from the communication delay to the time masters"; masters have GPS receivers or atomic clocks ("Armageddon masters"); liars are rejected with a variant of Marzullo's algorithm; "analogous to UNIX time with leap-second smearing". | Corbett et al., "Spanner: Google's Globally-Distributed Database", OSDI 2012, section 3. https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf (PDF turned to text with `pdftotext`, read 2026-12-12) |
| 2 | Commit wait: the coordinator "ensures that clients cannot see any data committed by Ti until TT.after(si) is true"; the expected wait "is at least 2 ∗ ε̄"; measured: "commit wait is about 5ms, and Paxos latency is about 9ms" (section 5.1, one replica). | the same paper, sections 4.1.2, 4.2.1, 5.1 |
| 3 | **Worked:** 30 s × 200 µs/s = 6,000 µs = 6 ms of sawtooth; + 1 ms = 7 ms at the top, 1 ms at the bottom, (1 + 7) / 2 = 4 ms average; 2 × 4 = 8 ms expected commit wait. A design with ε̄ = 4 ms and a serial stream of commits on one key commits at most 1000 / 8 = 125 a second. | derived from facts 1 and 2 |
| 4 | Time namespaces "do not virtualize the CLOCK_REALTIME clock. Virtualization of this clock was avoided for reasons of complexity and overhead within the kernel"; they offset only the monotonic and boot-time clocks. | time_namespaces(7), https://man7.org/linux/man-pages/man7/time_namespaces.7.html (read 2026-12-12). **Tried:** `unshare -T --boottime 100000 --monotonic 5000` moved `/proc/uptime` and left `date` alone. |
| 5 | pglogical's `pglogical.conflict_resolution`: `error`, `apply_remote`, `keep_local`, `last_update_wins` ("the version of data with newest commit timestamp will be kept"), `first_update_wins`; the timestamp ones need `track_commit_timestamp`. PostgreSQL licence. | https://raw.githubusercontent.com/2ndQuadrant/pglogical/REL2_x_STABLE/docs/README.md (read 2026-12-12) |
| 6 | NTP: "theta = T(B) - T(A) = 1/2 * [(T2-T1) + (T3-T4)] and the round-trip delay delta = T(ABA) = (T4-T1) - (T3-T2)". | RFC 5905, section 8, https://www.rfc-editor.org/rfc/rfc5905.txt (read 2026-12-12) |
| 7 | chrony's bound, in the `tracking` entry: "clock_error <= \|system_time_offset\| + root_dispersion + (0.5 * root_delay)". In `sources`, `x` is "a source which chronyd thinks is a falseticker (i.e. its time is inconsistent with a majority of other sources)". | https://chrony-project.org/doc/4.5/chronyc.html (read 2026-12-12) |
| 8 | "For reliable operation, the client should have at least three servers"; `makestep` lets chronyd correct a clock far from the true time "by stepping instead of slewing, which would take a very long time"; `minsources` raises the number of selectable sources needed. | https://chrony-project.org/faq.html (read 2026-12-12) |
| 9 | IERS Bulletin C 72 (Paris, 6 July 2026): "NO leap second will be introduced at the end of December 2026"; "from 2017 January 1, 0h UTC, until further notice : UTC-TAI = -37 s". The list's last entry is 1 Jan 2017. | https://datacenter.iers.org/data/latestVersion/bulletinC.txt ; https://hpiers.obspm.fr/iers/bul/bulc/ntp/leap-seconds.list (read 2026-12-13) |
| 10 | CGPM 2022, Resolution 4: "decides that the maximum value for the difference (UT1-UTC) will be increased in, or before, 2035". | https://www.bipm.org/en/cgpm-2022/resolution-4 (read 2026-12-13) |
| 11 | Google: "a 24-hour linear smear from noon to noon UTC"; "The change for the smear is about 11.6 ppm"; "Since 2008, instead of applying leap seconds to our servers using clock steps, we have 'smeared' the extra second". Google Public NTP (`time.google.com`) "is a service without an SLA; we do not provide any commitments about availability or accuracy"; "mixing Google Public NTP with other non-smeared NTP services is not recommended". **Worked:** 1 s / 86,400 s = 11.57 ppm. | https://developers.google.com/time/smear ; https://developers.google.com/time/faq (read 2026-12-12) |
| 12 | AWS: the Amazon Time Sync Service "uses a fleet of satellite-connected and atomic reference clocks"; local endpoints `169.254.169.123` and `fd00:ec2::123` (IPv6 "Only accessible on Nitro-based instances"); public `time.aws.com`; it "automatically smears any leap seconds that are added to UTC"; "The PTP hardware clock, however, does not provide a smeared time option". The 2023 announcement: "designed to deliver clock accuracy in the low double-digit microsecond range within your instance's guest OS" on supported instances. No accuracy number for the plain NTP endpoint was found on the two guide pages. | https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/set-time.html ; https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/configure-ec2-ntp.html ; https://aws.amazon.com/blogs/compute/its-about-time-microsecond-accurate-clocks-on-amazon-ec2-instances/ (16 Nov 2023) (read 2026-12-12 and 13) |
| 13 | Google Cloud VMs use `metadata.google.internal`; when `chronyc sources` shows it beside a public source, "update your sources to remove any external NTP servers". | https://cloud.google.com/compute/docs/instances/configure-ntp (read 2026-12-12) |
| 14 | Azure (ms.date 12/09/2024): "Azure hosts are synchronized to internal Microsoft time servers that take their time from Microsoft-owned Stratum 1 devices, with GPS antennas"; newer Linux images run chronyd against the host through a PTP device, `refclock PHC /dev/ptp_hyperv poll 3 dpoll -2 offset 0 stratum 2`, with `makestep 1.0 -1`; during memory-preserving maintenance "VMs are paused for up to 30 seconds"; Windows images default to "Host time and time.windows.com". The page states no accuracy figure and says nothing of leap smearing. | https://raw.githubusercontent.com/MicrosoftDocs/azure-compute-docs/main/articles/virtual-machines/linux/time-sync.md and `.../windows/time-sync.md` (read 2026-12-12) |
| 15 | Kleppmann's notes define happens-before as this brief's idea 6 does and say: "This is a partial order ... In that case, we call a and b concurrent. Note that here, 'concurrent' does not mean literally 'at the same time'"; the notes are "published under a Creative Commons BY-SA license". | https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf (PDF to text, read 2026-12-12) |
| 16 | CockroachDB: "when a node detects that its clock is out of sync with at least half of the other nodes in the cluster by 80% of the maximum offset allowed, it spontaneously shuts down. This offset defaults to 500ms"; 250 ms is recommended for new multi-region clusters. | https://www.cockroachlabs.com/docs/stable/operational-faqs (read 2026-12-12) |
| 17 | Cloudflare's leap-second incident, as told in section 4's story. | https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/ (read 2026-12-12) |
| 18 | Kleppmann's four lecture videos may be embedded: YouTube's oEmbed address answered 200 with the titles "Distributed Systems 3.1: Physical time", "3.2: Clock synchronisation", "3.3: Causality and happens-before", "4.1: Logical time" (ids `FQ_2N3AQu0M`, `mAyW-4LeXZo`, `OKHIdpOAxto`, `x-D8iFU1d-o`). | `https://www.youtube.com/oembed?format=json&url=...` (asked 2026-12-12) |
| 20 | **Worked:** 1 ppm = 10⁻⁶ × 86,400 s = 0.0864 s = 86.4 ms a day. | arithmetic |
| 21 | **Worked NTP example** (ms on each machine's own clock): T1 = 1000, T2 = 1530, T3 = 1532, T4 = 1062. Delay = (1062 − 1000) − (1532 − 1530) = 60. Offset = ((1530 − 1000) + (1532 − 1062)) / 2 = (530 + 470) / 2 = 500: the server is 500 ms ahead. If the trip out really took 50 and the trip back 10, the true offset is 480, and NTP is wrong by (50 − 10) / 2 = 20 ≤ 60 / 2. | derived from fact 6 |

**What the labs showed (all tried 2026-12-12 or 13; scripts and output in `prototypes/`):**

| # | Finding |
| --- | --- |
| L2 | **chronyd `-x` as a client measures honestly, and with a known truth.** Client and server share the kernel clock, so the true offset is 0 and everything chrony reports is error. No delay: `+/- 26us`. 80 ms added on the server's way back only: `System time : 0.040017884 seconds fast of NTP time`, `Root delay : 0.080074497`, `+/- 40ms`: wrong by half the asymmetry, and exactly at the edge of its own bound. 40 ms one way: 20 ms wrong. Delay added on the **client's own** outgoing interface is invisible (root delay stayed 35 µs): chrony stamps with the kernel as the packet leaves the queue. Delay added to a running client is ignored for a while (its filter drops samples with a suddenly longer delay), so a lab sets the delay before chrony starts. (`exp1/asym.sh`) |
| L3 | **A machine's own clock, measured by real chrony.** A machine with `/etc/faketimerc` `+3` (the identity base's libfaketime model) running `chronyd -x`: journal `System clock wrong by -2.999631 seconds`, `chronyc tracking` `2.999627590 seconds fast of NTP time`. |
| L4 | **Offsets under a second need chronyd to stamp packets itself.** With the kernel's packet timestamps (the real clock) and libfaketime's clock mixed, a server 0.25 s off measured as `-125ms +/- 125ms`. A 20-line preload (`base/lib/daemon-timestamps.c`) refuses `SO_TIMESTAMP*`, chronyd falls back to its own clock (`RX timestamping : Daemon`), and the same server measures `-250ms +/- 135us`. Accuracy on such a machine is about 100 µs instead of 10. |
| L5 | **A helper can do the kernel's part.** `base/lib/clock-follow` (25 lines): when chronyd is synchronised and holds a correction over 100 µs, it moves the machine's `faketimerc` by it, tells chronyd (`chronyc doffset`) and drops chronyd's old samples (`chronyc reset sources`). A clock 3 s out was stepped once and stayed within 0.1 ms; `tracking` then read tens of microseconds, as on a real server. Without `reset sources` it oscillated (+3, −3, +6 s). |
| L6 | **Falsetickers are real.** Three sources, one 250 ms off: `^x 10.0.5.41 ... +250ms`, journal `Detected falseticker 10.0.5.41`. Three sources that all disagree: every one `x`, `Can't synchronise: no majority`. One source that is wrong: followed happily. |
| L7 | **Last-update-wins on real PostgreSQL.** Two PostgreSQL 16 servers under libfaketime, each a pglogical provider and subscriber of the other, `last_update_wins`. Clocks equal, write on a, write on b 3 s later: both hold b's. b's clock 8 s slow: a logs `CONFLICT: remote UPDATE on relation public.prices ... Resolution: keep_local` with `timestamp=01:54:21.58` (local) against `01:54:16.65` (remote) and keeps the **first** write; b keeps its own. **The two servers disagree for good**, which is worse than the textbook's lost write and is what pglogical really does (the earlier write reached b before b's own, so b saw no conflict). (`exp1/pg-setup.sh`, `exp1/lww.sh`) |
| L8 | **A boot artefact, seen once in six boots:** a time server running under libfaketime with offset `+0` served time 8.3 ms off until restarted (cause not found). So honest time servers run on the real clock, with no `faketimerc`; only a machine that needs a wrong clock gets one. After that change the debug's contract ran clean. |

## 6. Resources

| # | Title | URL | Type | Licence | Minutes | Skills | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Distributed Systems 3.3: Causality and happens-before", Martin Kleppmann | https://www.youtube.com/watch?v=OKHIdpOAxto | video, `use: embed` | Standard YouTube licence (official embed); oEmbed 200 | **not timed** (the writer plays it and writes `end:`) | latest-write, lamport-clocks | 2026-12-12 |
| 1 | "Distributed Systems 4.1: Logical time", the same course | https://www.youtube.com/watch?v=x-D8iFU1d-o | video, embed, under "More resources" | the same | not timed | lamport-clocks, vector-clocks | 2026-12-12 |
| 2 | "3.1: Physical time" and "3.2: Clock synchronisation", the same course | `FQ_2N3AQu0M`, `mAyW-4LeXZo` | video, embed, optional | the same | not timed | clock-sync, wall-and-monotonic | 2026-12-12 |
| 3 | Kleppmann, "Distributed Systems" lecture notes, sections 3 and 4 | https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf | reading (PDF) | **CC BY-SA** by its own first page (fact 15; the version number is not on the page I read: the writer confirms it). On `tools/reading_html.py`'s list, but the importer reads HTML, not PDF: linked, optional | 25 | all but truetime | 2026-12-12 |
| 4 | Spanner paper, section 3 ("TrueTime") and 4.1.2 | fact 1's URL | reading | © USENIX and the authors; linked, never excerpted beyond the short quotations above | 10 | truetime | 2026-12-12 |
| 5 | chronyc(1), the `tracking` and `sources` entries | https://chrony-project.org/doc/4.5/chronyc.html | reference | chrony's documentation, GPL-2.0 with the source; linked | 5 | clock-sync | 2026-12-12 |
| 6 | Google, "Leap Smear" | https://developers.google.com/time/smear | reading, optional | Google Developers site content, CC BY 4.0 by the site's footer (**not read in the fetched text; the writer confirms in a browser**); linked | 5 | wall-and-monotonic | 2026-12-12 |

Lamport's 1978 paper and Kleppmann's book (chapter 8) are named under "Go deeper", never excerpted, and were not opened this session. 

## 7. Practice ladder

**Clock labs** boot machines on `lab-base-ds` (`lab: { init: systemd, restart_trial: true }`). **Paper labs** are plain labs with `clock-check` and a text file.

### 7.1 The stamped diagram and `clock-check` (the written artefact; **tried**)

**Why not the estimate sheet.** Tried 2026-12-13 with the estimation prototype's `sheet-check` (`paper/wait.est`): a clock-bound and commit-wait sheet. `reads` passed; `sums` refused `offset + root_disp + root_delay / 2` ("the sum adds or takes away two numbers in different units": the `/ 2` is read as a unit conversion) and, with the half written as a `given half 0.5 x`, refused `commits * wait / 1000` because **`ms` is not one of its time units**. So the sheet format lacks milliseconds and a constant that is not a conversion; this topic's sums are short enough to stay estimates (7.3). And it cannot hold a diagram at all: an event's answer is a number that follows from two other lines by "the bigger, plus one", and a vector. So one small checker more, `clock-check` (`paper/clock-check`, 270 lines of Python, in `tm-check`'s manner: prints `ok` or one sentence, status 0 either way, status 2 for an author's mistake).

**The format** (the tool's own help text is the text to keep):

```text
machines ams nyc sgp                 the machines, in the order of a vector's parts
event a1 ams local    1  1,0,0       NAME MACHINE WHAT LAMPORT VECTOR
event a2 ams send m1  2  2,0,0       WHAT is: local | send MESSAGE | recv MESSAGE
event n2 nyc recv m1  3  2,2,0       a machine's events stand in the order it did them
order a1 s2                          a1 happened before s2
concurrent a1 n1                     neither happened before the other
wall-winner s2                       the write last-write-wins keeps, by the logs' own times
causal-last n5                       the write every other write happened before
```

| Part | Needs the lab's reference | What it decides |
| --- | --- | --- |
| `reads` | no | every line is one of the kinds; each event named once; each message sent once and received once, on two machines; vectors have one number a machine; no line holds `___`; no message is received before it could be sent. The only part a learner can run alone, and the only one that always names a line. |
| `same` | yes | the events are the lab's: same names, machines, messages, in each machine's order. Every later part answers "not yet" until this holds, so nobody is marked on a simpler diagram of their own. |
| `lamport`, `vector` | yes | each stamp is what the rules give, worked out from the file's own events (the reference holds no stamp). In practice labs the sentence names the first wrong event and never the number. |
| `pairs` | yes | each pair the lab asks about is stated once, as `order X Y` (that way round) or `concurrent`, and rightly. |
| `winners` | yes | `wall-winner` and `causal-last` are the lab's. |

The reference is JSON on standard input from `checks.yaml` (events, pairs, the two winners), never a file in the image. With `--quiet` (the build) every failing part says one fixed sentence that names nothing. Run without a reference, the four judged parts say "only the lab's checks hold this diagram's answers", so the tool cannot be used to find a stamp by trial.

### 7.2 `example-two-clocks` (worked example, clock lab, 30 minutes), all skills but `truetime`

Scenery: time servers `time1` to `time3` beside the database servers and `time-far` behind a path with 80 ms on its way back only (a `netem` word on the server's own interface, there before chrony starts: L2); `ams` (clock right, chrony running against all four) and `nyc` (hardware clock 8 s slow, time sync not enabled), each with PostgreSQL 16 and the shop's `prices` table replicating both ways with last-update-wins; `shop-price` (`debug-price/scenery/shop-price`) sets a price on one server or shows what each holds with its commit time. A "what a clock lab is" note first: one stand-in sentence (idea 3) and that `date -s` is refused.

1. **How right is ams?** `on ams chronyc tracking`; pick out *System time*, *Root delay*, *Root dispersion*; work the bound out by hand and save it in `~/example/ams-bound.txt`.
2. **Four servers, one far away.** `on ams chronyc sources`: three at `+/-` tens of microseconds, `time-far` at `+/- 40ms` and about 40 ms from the others. All four have the same clock: the 40 ms is NTP's own error, half the lopsided delay, and chrony's bound admits it.
3. **Two clocks.** `date; on nyc date`: 8 seconds apart. `on nyc chronyc tracking`: `506 Cannot talk to daemon`. Nothing is correcting it.
4. **The later write loses.** `shop-price ams kettle 12`, count three, `shop-price nyc kettle 15`, `shop-price kettle`: ams holds 12, nyc holds 15, and nyc's commit time is the earlier one. `journalctl -u pg@ams | grep CONFLICT`: `Resolution: keep_local`, with both timestamps. Save the line to `~/example/conflict.txt`.
5. **Mend the clock.** `sudo systemctl enable --now chrony@nyc`; `journalctl -u chrony@nyc -n 5` (`System clock wrong by 7.99... seconds`, then the step); `on nyc chronyc tracking`. Repeat step 4 with `toaster`: both hold the later price.
6. **The same four events with no clock.** `nano ~/example/kettle.txt`: the two writes and the two replication messages of step 4 as a diagram, stamped with both clocks, with `concurrent` or `order` for the two writes (ams's write reached nyc before nyc wrote: `order`). `clock-check reads ~/example/kettle.txt`.

Checks (end states): `bound-saved` (the number in `ams-bound.txt` is within 20% of the bound the check computes from `chronyc -c tracking` at that moment), `conflict-saved` (the file holds a `keep_local` line of this container's own journal), `nyc-in-sync` (as the debug's first three checks, for nyc), `later-wins-now` (as the debug's), `diagram` (`clock-check` `same`, `lamport`, `vector`, `pairs` on `kettle.txt`). Wrong fixes: `clock-by-hand.sh`, `not-enabled.sh`, `bound-without-half.sh` (root delay not halved), `diagram-wall-order.sh`. **Not run as one lab**; each mechanism is L2, L3, L5 and L7, and the checks are the debug's and the build's.

### 7.3 Recall

One row an item. Estimates give working, answer, tolerance, mistakes, then variants as (givens) → answer. Multiple choice follows content/README.md's length rules; the writer writes each choice in full and measures.

**`clock-sync`**

| Id | Kind | The idea, the answer, the mistakes |
| --- | --- | --- |
| `est-drift-day` | estimate | A clock drifts 20 ppm. How many ms in a day with no sync? `ppm * 86400 / 1000` = **1728**, 5%. Mistakes: 20 (ppm read as ms), 72 (an hour). Variants: (50) → 4320; (8) → 691.2. |
| `est-ntp-offset` | estimate | T1 1000, T2 1530, T3 1532, T4 1062 (ms). How far ahead is the server? `((t2 - t1) + (t3 - t4)) / 2` = **500**, exactly. Mistakes: 530 (one leg), 60 (the delay). Variants: (5000, 5210, 5214, 5024) → 200; (200, 150, 153, 263) → -80 ("negative if behind"). |
| `est-ntp-delay` | estimate | T1 400, T2 925, T3 930, T4 495: the round-trip delay. `(t4 - t1) - (t3 - t2)` = **90**, exactly. Mistakes: 95 (server's time not taken off), 45 (halved). Variants: (0, 310, 318, 58) → 50; (100, 80, 81, 141) → 40. |
| `est-error-bound` | estimate | `tracking` says system time 3 ms, root delay 80 ms, root dispersion 1 ms. The most the clock can be wrong, in ms? `sys + disp + delay / 2` = **44**, exactly. Mistakes: 84 (delay not halved), 3. Variants: (0.5, 24, 2) → 14.5; (12, 150, 4) → 91. |
| `est-asymmetry` | estimate | True offset 0; 70 ms out, 10 ms back. What offset does NTP report? `(out - back) / 2` = **30**, exactly. Mistakes: 60, 40 (half the round trip, which is the bound, not the error). Variants: (45, 5) → 20; (120, 20) → 50. |
| `est-resync-interval` | estimate, review-only | Drift 50 ppm; the clock must stay within 5 ms. Seconds between syncs at most? `ms * 1000 / ppm` = **100**, 5%. Mistakes: 0.1, 250. Variants: (200, 2) → 10; (20, 10) → 500. |
| `sources-who-is-wrong` | predict_shell | A captured `chronyc -n sources` (the prototype's, four lines, one `^x`, one `^?`) and `grep '^\^[x?]' sources.txt \| awk '{print $1, $2}'`. Prints the falseticker and the unreachable server. |
| `mcq-sources-x` | mcq | `^x` beside a server. Right: its time disagrees with the majority, and chrony ignores it. Wrong: unreachable; chosen as best; too far away to use. |
| `mcq-one-source` | mcq | A server syncs to one time server that is 3 s wrong. Right: it follows it and reports itself synchronised. Wrong: chrony marks it a falseticker; chrony refuses to sync to one source; the kernel rejects a 3 s step. |
| `mcq-reach-zero` | mcq | Every source `^?`, Reach 0, since a firewall change. Right: NTP's UDP port 123 is not allowed out. Wrong: the servers are falsetickers; the drift file is corrupt; TCP 123 is closed. |

**`wall-and-monotonic`**

| Id | Kind | The idea, the answer, the mistakes |
| --- | --- | --- |
| `mcq-which-clock` | mcq | Timing how long a request took. Right: the monotonic clock. Wrong: the wall clock in UTC; the wall clock from a stratum 1 server; the hardware clock. |
| `mcq-negative-duration` | mcq | A log shows a request that took −0.8 s. Right: two wall-clock readings with a backward step between. Wrong: the request was cached; the log is in local time; the clock drifted 0.8 s during the request. |
| `est-smear-rate` | estimate | One second spread evenly over 24 hours: the clock's rate change in ppm? `1000000 / (hours * 3600)` = **11.57**, 2%. Mistakes: 41667 (1/24), 0.0116. Variants: (20) → 13.89; (10) → 27.78. |
| `typed-smear-hours` | typed (text) | "Over how many hours do Google and AWS smear a leap second?" `"24"`. Mistake: `"1"`, `"20"`. |
| `mcq-smear-mix` | mcq | A server lists a smeared and an unsmeared source. Right: around a leap second they disagree by up to half a second. Wrong: chrony converts between them; it only matters on Windows; the smeared one is stratum 1. |
| `typed-aws-time-address` | typed (text) | "Which IPv4 address answers NTP inside every EC2 instance?" `169.254.169.123`. Mistake: `169.254.169.254` ("the metadata address"). |
| `mcq-gcp-time` | mcq | Google Cloud's advice for a VM's chrony. Right: `metadata.google.internal` alone. Wrong: add `pool.ntp.org` as a backup; `time.windows.com`; the VM needs no time sync. |
| `mcq-azure-time` | mcq | Where a current Azure Linux image gets its time. Right: from its host, through a PTP device chrony reads. Wrong: `time.windows.com` over NTP; `169.254.169.123`; the hardware clock, at boot only. |
| `mcq-vm-pause` | mcq, review-only | A VM is paused 28 s for host maintenance. Right: its clock is 28 s behind on resume until time sync steps it. Wrong: clocks run during a pause; monotonic and wall clock both jump back; nothing, NTP slews it in a second. |

**`latest-write`**

| Id | Kind | The idea, the answer, the mistakes |
| --- | --- | --- |
| `est-lww-which-wins` | estimate | A writes; B writes 3 s later; B's clock is 4 s slow. By how many seconds is A's stamp the bigger? `slow - gap` = **1**, exactly. Mistakes: 3, 7. Variants: (2, 5) → 3; (10, 12.5) → 2.5. |
| `est-safe-gap` | estimate | Every clock is within 25 ms of true time. How many ms apart must two writes be for their stamps to be surely in order? `2 * bound` = **50**, exactly. Mistakes: 25, 12.5. Variants: (4) → 8; (250) → 500. |
| `est-edits-lost` | estimate | A server's clock is 7 s fast. One edit there, then an edit every 2 s on a good server. How many of the later edits lose? `fast // every` = **3**, exactly. Mistakes: 7, 4. Variants: (9, 4) → 2; (14, 3) → 4. |
| `conflict-log` | predict_shell | The prototype's captured PostgreSQL journal (four CONFLICT lines) and `grep -o 'Resolution: [a-z_]*' pg.log \| sort \| uniq -c`. Prints the counts of `apply_remote` and `keep_local`. |
| `mcq-concurrent` | mcq | "Concurrent" for two events. Right: neither machine could have known of the other's event when it made its own. Wrong: same millisecond; same machine; their timestamps are equal. |
| `mcq-perfect-clocks` | mcq, review-only | With perfectly equal clocks, is last-write-wins safe? Right: it picks one of two concurrent writes and silently drops the other. Wrong: yes, fully; no, the stamps collide; only below 1,000 writes a second. |

**`lamport-clocks` and `vector-clocks`**

| Id | Kind | The idea, the answer, the mistakes |
| --- | --- | --- |
| `est-lamport-receive` | estimate | Counter 4; a message stamped 9 arrives. The receive event's time? `max(mine, msg) + 1` = **10**, exactly. Mistakes: 5, 9. Variants: (7, 3) → 8; (12, 12) → 13. |
| `est-lamport-chain` | estimate | Counter 2, three local events, then a message stamped 4 arrives. `max(start + locals, msg) + 1` = **6**. Mistakes: 5, 10. Variants: (0, 2, 7) → 8; (5, 1, 6) → 7. |
| `mcq-lamport-smaller` | mcq | L(a) = 3 and L(b) = 8 on two machines. Right: b did not happen before a; nothing more. Wrong: a happened before b; a came first by the wall clock; they are concurrent. |
| `typed-vector-after-receive` | typed (text) | "The third of three machines is at 1,0,2 and receives a message stamped 3,1,0. Type its vector after the receive." `3,1,3`. Mistakes: `3,1,2` (own count not raised), `4,1,2`, `1,0,3`. |
| `typed-compare-vectors` | typed (text) | "a is 2,1,0 and b is 1,3,0. Type before, after or concurrent." `concurrent`. Mistake: `before` ("b's second number is bigger, but its first is smaller"). |
| `mcq-vector-cost` | mcq | What vector clocks cost against Lamport's. Right: one counter for every machine, carried on every message. Wrong: synchronised clocks; a central counter; a round trip per event. |
| `mcq-siblings` | mcq, review-only | A store finds two versions with vectors 2,1 and 1,2. Right: concurrent, so it keeps both for the application to merge. Wrong: keep 2,1; keep the later wall time; add them to 3,3 and keep either. |

**`truetime`**

| Id | Kind | The idea, the answer, the mistakes |
| --- | --- | --- |
| `est-commit-wait` | estimate | Average error bound 4 ms. The expected commit wait in ms? `2 * eps` = **8**, exactly. Mistakes: 4, 16. Variants: (1.5) → 3; (7) → 14. |
| `est-sawtooth` | estimate | Synced every 30 s; 200 µs a second of assumed drift; 1 ms at best. The bound just before a sync, in ms? `base + every * drift / 1000` = **7**. Mistakes: 6, 6001. Variants: (60, 200, 1) → 13; (30, 100, 0.5) → 3.5. |
| `est-serial-commits` | estimate | Each commit to one row waits 8 ms before the next may begin. Most commits a second? `1000 / wait` = **125**, 2%. Mistakes: 8, 250. Variants: (5) → 200; (20) → 50. |
| `mcq-tt-now` | mcq | What `TT.now()` returns. Right: an earliest and a latest time, with the true time between. Wrong: the time to the nanosecond; a Lamport count; the time and a stratum. |
| `mcq-why-wait` | mcq | Why wait out the uncertainty? Right: so a transaction that starts after this one finished can never get a smaller timestamp. Wrong: to let replicas catch up; to slew the clock; to avoid a deadlock. |
| `mcq-max-offset` | mcq, review-only | A CockroachDB node finds its clock 450 ms from most of the cluster, maximum offset 500 ms. Right: it shuts itself down. Wrong: it slews; it carries on and logs; it becomes read-only. |

### 7.4 `fill-stamp-the-refund` (fill-in, paper lab, 15 minutes), skills `lamport-clocks`, `vector-clocks`

`~/refund/refund.txt`: two machines (`till`, `bank`), eight events, three messages, a refund asked for and confirmed. The structure is complete; six stamps are `___` (two Lamport receives, one Lamport local after a receive, two vector receives, one vector send) and one `___ t2 b1` where `order` or `concurrent` belongs. The prompt says the file will not read until every gap is filled, which is true of every gap (`reads` refuses `___`). Checks: `reads`, `same`, `lamport`, `vector`, `pairs`, not quiet. Wrong fixes: `lamport-no-max.sh`, `vector-no-merge.sh`, `vector-no-tick.sh`, `pair-by-numbers.sh`, `gap-left.sh` (the build's, on this diagram). **Not run as a lab**; it is the build's checker on a smaller file.

### 7.5 `write-sync-the-till` (write, clock lab, 20 minutes; a review lab), skill `clock-sync`

A new server, `till`, with an empty `/etc/chrony/chrony.conf`, a hardware clock 90 s fast, time sync neither enabled nor started, and no firewall. The shop's four time servers (one is 2 s wrong, not said). Prompt: the policy (every server asks all four of `time1` to `time4.shop.internal`; time sync starts at boot), the file to edit with `on till nano`, and "when it is in sync, write the most its clock can now be wrong, in milliseconds, in `~/till/bound.txt`". Checks: the debug's `time-sync-running`, `clocks-right`, `bad-server-outvoted`, `starts-at-boot` for `till`; `bound-saved` (within 25% of the check's own reading, and the path to the servers carries 30 ms each way so the right answer is near 30 and a forgotten halving is near 60); `scenery`. Wrong fixes: `one-server.sh`, `not-enabled.sh`, `clock-by-hand.sh`, `bound-not-halved.sh`, `bound-is-system-time.sh`. **Not run as a lab**: its mechanics are the debug's, which ran.

### 7.6 `write-stamp-the-transfer` (write, paper lab, 20 minutes; a review lab), skills `lamport-clocks`, `vector-clocks`, `latest-write`

Three machines' short logs (ten events, three messages) of a stock transfer between two warehouses and head office; the learner writes the whole file from a blank one: machines, events, stamps, the three pairs asked for. No winners lines. Checks as the build's, not quiet. Wrong fixes: five of the build's. **Not run**; the build is the same checker on a bigger diagram.

### 7.7 Ladder order for `topic.yaml`

`example-two-clocks`; `est-drift-day`, `est-ntp-offset`, `est-ntp-delay`, `est-error-bound`, `est-asymmetry`, `sources-who-is-wrong`, `mcq-sources-x`, `mcq-one-source`, `mcq-reach-zero`; `write-sync-the-till`; `mcq-which-clock`, `mcq-negative-duration`, `est-smear-rate`, `typed-smear-hours`, `mcq-smear-mix`, `typed-aws-time-address`, `mcq-gcp-time`, `mcq-azure-time`; `est-lww-which-wins`, `est-safe-gap`, `est-edits-lost`, `conflict-log`, `mcq-concurrent`; `est-lamport-receive`, `est-lamport-chain`, `mcq-lamport-smaller`, `typed-vector-after-receive`, `typed-compare-vectors`, `mcq-vector-cost`; `fill-stamp-the-refund`, `write-stamp-the-transfer`; `est-commit-wait`, `est-sawtooth`, `est-serial-commits`, `mcq-tt-now`, `mcq-why-wait`. That is 33 quick items (17 estimates, 4 typed, 2 predict_shell, 10 multiple choice), a worked example, a fill-in and two writes. Review-only: the five marked so.

### 7.8 Practised before proven

| Skill | Practised in | Proven in |
| --- | --- | --- |
| `clock-sync` | the example's steps 1, 2 and 5; nine items; `write-sync-the-till` | debug |
| `wall-and-monotonic` | eight items | explain |
| `latest-write` | the example's steps 3 and 4; five items; `write-stamp-the-transfer`'s pairs | build (`winners`, `pairs`), debug (`later-change-wins`), explain |
| `lamport-clocks`, `vector-clocks` | the example's step 6; six items; the fill-in; the write | build |
| `truetime` | five items | explain |

## 8. Proofs

### 8.1 Build: `build-order-the-kettle` (paper lab, 40 minutes), skills `lamport-clocks`, `vector-clocks`, `latest-write`. **Whole contract run.**

**Prompt** (what, never how). "On Friday the price of a kettle changed four times in six seconds, on three of the shop's sites, and the price that stuck was not the last one anybody set. `~/sale/` holds each site's log (`ams.log`, `nyc.log`, `sgp.log`), in that site's own clock's time; the clocks did not agree. A line is a price change (`write`), a replication message leaving (`send`) or one arriving (`recv`). Write `~/sale/kettle.txt`: the sites as machines in the order ams, nyc, sgp; every log line as an event, named by its site's first letter and its line number (`a1` is the first line of `ams.log`); each event's Lamport time and vector; for each two of the four price changes, whether one happened before the other or they are concurrent; `wall-winner`, the price change that last-write-wins keeps going by the logs' own times; and `causal-last`, the price change that came after all the others. `clock-check reads ~/sale/kettle.txt` tells you whether the file is in shape; only the lab's checks know whether it is right." The logs (`build-kettle/sale/`): 14 events, 5 messages, nyc's clock 6 s slow, so nyc's log shows a message arriving five seconds before ams's log shows it sent, and the true last write carries the second-smallest time.

**Checks** (`build-kettle/checks.yaml`; all `--quiet` but the first):

| Id | Description shown | The cheapest way round it, and what refuses it |
| --- | --- | --- |
| `reads` | The file reads | none worth having |
| `same` | The diagram holds the three logs' events, each machine's in its log's order | stamping an easier diagram of one's own: every later part is "not yet" until `same` holds (`diagram-simplified.sh`, `send-recv-swapped.sh`) |
| `lamport` | Every event's Lamport time follows from the rules | trial and error against the tool: without the reference it judges nothing, and with `--quiet` the check names no event |
| `vector` | Every event's vector follows from the rules | the same |
| `pairs` | Each pair of the four price changes is stated once, as ordered or concurrent, and rightly | calling everything concurrent, or stating both ways: exactly one line a pair, and `order` has a direction (`all-concurrent.sh`, `pair-missing.sh`) |
| `winners` | The write last-write-wins keeps by the logs' times, and the write that came after all the others, are both named | naming one write for both (`winner-is-the-latest-time.sh`) |

**Contract (run 2026-12-12, `build-kettle/contract-run.txt`):** pristine fails all six; the solution passes, and again after `docker restart`; 14 wrong fixes each fail for their own reason: `lamport-ignores-message` and `lamport-max-no-tick` fail only `lamport`; `vector-no-merge` and `vector-merge-no-tick` only `vector`; `pairs-by-lamport-numbers`, `pairs-by-wall-clock`, `all-concurrent`, `pair-missing` only `pairs`; `winners-swapped`, `winner-is-the-latest-time` only `winners`; `stamps-only` fails `pairs` and `winners`; `diagram-simplified`, `send-recv-swapped` and `gap-left` fail from `same` or `reads` on. **56 s in all, 47 s of container time.**

**One attack left open, module-wide:** a learner with `sudo` could replace `clock-check` itself (section 12, question 5).

### 8.2 Debug: `debug-the-price-that-went-back` (clock lab, 45 minutes), skills `clock-sync`, `latest-write`. **Whole contract run.**

**Prompt** (purpose, symptoms, count, rules; never what or where). "The shop keeps its prices on two database servers, `ams` and `nyc`. Each takes changes and passes them to the other, and when both changed one price the newer change is kept. `shop-price ams kettle 12` sets a price on a server; `shop-price kettle` shows what each server holds. The shop's four time servers are `time1` to `time4.shop.internal`, and its rule is that every server asks all four. Since March the buyers report: a price set in New York seconds after one set in Amsterdam is sometimes thrown away; sometimes the two servers end up holding different prices for good; and it is the same after every reboot. There are three faults. Rules: the time servers are not yours to change; set no clock by hand; `ams`'s firewall must go on refusing everything it refuses today except what the fix needs; the way the databases replicate and settle conflicts stays as it is."

**The faults** (`debug-price/`): (1) `ams`'s firewall has an output chain with `policy drop` and no rule for NTP, so every source is `^?` and its clock free-runs 5 s slow (its hardware clock); (2) `nyc`'s `chrony.conf` names one server, `time2`, the one that is 3 s fast; (3) `chrony@nyc` is not enabled, so after a boot `nyc` runs on its hardware clock (2 s slow), and starting it by hand makes its clock worse, which is the trap. The evidence is all real: `chronyc sources`, `chronyc tracking`, `journalctl -u chrony@ams`, `nft list ruleset`, PostgreSQL's `CONFLICT` lines.

**Checks** (`debug-price/checks.yaml`):

| Id | End state | The shortcut it refuses |
| --- | --- | --- |
| `time-sync-running` | chronyd on ams and nyc is synchronised to a time server (waits up to 20 s; the one wait) | clocks set right by hand with nothing keeping them right (`clock-by-hand.sh`); NTP let in instead of out (`firewall-input-chain.sh`) |
| `clocks-right` | each clock within 50 ms of true time | following the wrong server (`bad-server-kept.sh`) |
| `bad-server-outvoted` | each asks all four servers, at least three are usable, and the one followed is not the one the others disagree with | one good server alone (`one-good-server.sh`); the bad one dropped from the list against the shop's rule (`three-servers.sh`) |
| `starts-at-boot` | `chrony@ams` and `chrony@nyc` are enabled | started by hand (`not-enabled.sh`); the restart trial catches it too |
| `firewall-kept` | `nftables@ams` enabled; the running rules are the file's (`nft_saved`); from ams, TCP to two listeners of the check's own on the office is dropped, and a UDP datagram to port 9999 never arrives (captured on the office) | the output policy opened (`firewall-open.sh`), all UDP allowed (`firewall-udp-wide.sh`), a rule added live and not saved (`firewall-live-only.sh`) |
| `later-change-wins` | the check sets one new price on ams and 2 s later on nyc, then the other way round: both servers hold the later one each time (real PostgreSQL, about 9 s) | any fix that leaves the clocks apart |
| `replication-kept` | both servers still say `last_update_wins` and both subscriptions are `replicating` | changing the rule to "the change that arrives last wins", which passes `later-change-wins` with broken clocks (`rule-changed.sh`) |
| `scenery` | sealed files intact (topology, time servers' files, hardware clocks, PostgreSQL's settings, `shop-price`) and all four time servers running and enabled | mending or silencing the wrong time server (`time-server-stopped.sh`) |

**Contract.** First whole run (2026-12-12, `debug-price/contract-run.txt`, 12 wrong fixes, 584 s of container time): pristine failed six checks; every wrong fix failed for the reason in the table; the solution failed one check, `firewall-kept`, **by a fault of the check and not of the lab**: it printed `ok` and then its own clean-up (`pkill -f`) matched the check's own command line. With the clean-up mended (the check's two listeners now end by themselves), the runs of 2026-12-13 held: `contract-run-3.txt`, **pristine fails five checks, the solution passes all eight and passes again after `docker restart`**, `firewall-open` fails only `firewall-kept` and `not-enabled` only `starts-at-boot` (185 s of container time for four containers and the restart). The other ten wrong fixes were not run again on the mended check: in the first run and in `contract-run-2.txt` each failed its own check with its own sentence, beside the spurious `firewall-kept`. **So the twelve were never all run in one clean pass**; the writer's first `labcheck test` is that pass.

**Over the five-minute aim.** A container costs about 45 s (boot 8 to 16 s, the fix and chrony's first agreement about 10 s, the checks about 20 s), so twelve wrong fixes take about ten minutes. Recommendation: ship eight (`clock-by-hand`, `firewall-open`, `firewall-udp-wide`, `firewall-live-only`, `one-good-server`, `not-enabled`, `rule-changed`, `time-server-stopped`), about six and a half minutes; the four dropped (`firewall-left`, `firewall-input-chain`, `bad-server-kept`, `three-servers`) fail checks the others already prove.

### 8.3 Explain

**Prompt.** "A team wants to run their order database in two regions, both accepting writes, and to settle conflicts by keeping the latest write. Explain to them, in your own words: why two servers' clocks disagree and how wrong a clock synchronised with NTP can still be; what goes wrong with 'the latest write' when clocks are skewed, and what stays wrong even when they are not; how Lamport timestamps and vector clocks order events without a clock, and what each can and cannot tell you; how Spanner's TrueTime makes timestamps safe and what it pays for that; and which clock a program should use to measure how long something took, and why. Say one way the three clouds' time services differ."

| Id | Required | Description |
| --- | --- | --- |
| `clocks-disagree` | yes | drift and skew; NTP estimates the offset from a round trip and can be wrong by up to half of it; several sources so a wrong one is outvoted |
| `latest-is-ambiguous` | yes | last-write-wins keeps the bigger stamp, so a slow clock's later write is lost (or the replicas diverge); writes closer than the clock error, or concurrent, have no true "latest" and one is silently dropped |
| `logical-clocks` | yes | Lamport: count events, take the bigger on receive, plus one; respects happened-before but a smaller number proves nothing. Vector: a counter a machine; tells before, after or concurrent; costs a counter a machine |
| `truetime` | yes | an interval that holds the true time; wait out the uncertainty before showing a commit, so order by timestamp matches real order; paid in latency (about twice the error bound), bought with GPS and atomic clocks |
| `monotonic` | yes | durations from the monotonic clock, because the wall clock can be stepped or go back at a leap second |
| `clouds-differ` | no | for example: AWS and Google smear leap seconds over 24 hours and Azure's page says nothing of smearing; AWS has a link-local address, Google the metadata server, Azure the host's clock through a PTP device; only AWS offers an unsmeared PTP clock beside the smeared NTP one |

## 9. Review pool

Two or more per skill; most are produced answers.

- `clock-sync`: `est-ntp-offset`, `est-error-bound`, `est-asymmetry`, `est-resync-interval`, `sources-who-is-wrong`.
- `wall-and-monotonic`: `est-smear-rate`, `typed-aws-time-address`, `mcq-negative-duration`, `mcq-vm-pause`.
- `latest-write`: `est-lww-which-wins`, `est-safe-gap`, `conflict-log`, `mcq-perfect-clocks`.
- `lamport-clocks`: `est-lamport-receive`, `est-lamport-chain`, `mcq-lamport-smaller`.
- `vector-clocks`: `typed-vector-after-receive`, `typed-compare-vectors`, `mcq-siblings`.
- `truetime`: `est-commit-wait`, `est-sawtooth`, `est-serial-commits`, `mcq-max-offset`.
- `review_labs`: `write-stamp-the-transfer`, `write-sync-the-till`.

## 10. Platform work needed first

**From `lab-base-ds`** (all from Ubuntu 24.04's archive unless said; prototype `base/Dockerfile`, which for speed starts from the identity base):

| # | What | Version, licence | Notes |
| --- | --- | --- | --- |
| D1 | `chrony` | 4.5, GPL-2.0 | its own service disabled. **Only ever run with `-x`**: without it chronyd would slew the real clock of Docker's machine. The `-x` lives in the base's wrapper, never in a lab's file. |
| D2 | `faketime` (libfaketime) and the identity base's `faketime-noshm.so`, `machine-clock`, `machine-clocks.service`, `/etc/clock`, an empty `/etc/faketimerc` | 0.9.10, GPL-2.0 | The network base's `lab-enter` already preloads libfaketime for a machine with a `faketimerc`. These parts must move to (or be shared with) the ds base; the identity base's README, "Clocks", is their documentation. `machine-clock` takes whole seconds; nothing here needs less. |
| D3 | `daemon-timestamps.so` (20 lines of C, `base/lib/daemon-timestamps.c`), `chronyd-machine`, `clock-follow`, and this brief's `chrony@.service` and `clock-follow@.service` (`base/units/`) | ours | L4 and L5. **This `chrony@` differs from the identity base's** (a wrapper, and it wants `clock-follow@`): one of the two names must change, or the identity labs must be shown to pass on the new unit (not tried). A machine with a `faketimerc` gets real chrony as its time sync; the identity base's `timesync` stand-in is then not needed on the ds base. |
| D4 | `postgresql-16`, `postgresql-16-pglogical` | 16 (already asked for); pglogical 2.x, PostgreSQL licence | PostgreSQL's own service disabled; `pg@.service` (`base/units/`) runs a server per machine from `/var/lib/pg/M` through `lab-enter`, so it runs on the machine's clock (tried, L7). `output_plugin_libraries = 'pgoutput, pglogical_output'` is needed on Ubuntu's current 16 or the subscription fails. The two-way wiring cannot be made at image build (it needs both servers on the network): a oneshot unit does it at first boot (`debug-price/scenery/shop-db-wire`, about 5 s). |
| D5 | check helpers in the base's `checklib.sh` | ours | `chrony_synced M`, `clock_near M MS` (reads the machine's `faketimerc`), `chrony_sound M BAD-ADDRESS`, as written out in `debug-price/checks.yaml`. |
| D6 | `clock-check` on the paper base | ours, 270 lines | with tests of its verdicts under `tools/tests/`, from the build's solution and 14 wrong files. |

**Measured on the prototype** (2026-12-13): the debug lab boots in 8 to 16 s the first time (the longer figure includes the replication wiring) and 2 to 9 s after a restart; the booted lab (seven machines, six chronyd, two PostgreSQL) holds **105 MiB** of memory at rest; the prototype base is 1.68 GB against the identity base's 1.35 GB it starts from, so PostgreSQL 16, pglogical and `strace` (not needed) add about **330 MB**; chrony and libfaketime were already in the identity base and their own sizes were not measured apart; the debug lab's two initialised database folders add 90 MB.

**In the app:** two new figures (section 4), one with sliders and a tested sums file. Nothing else: `estimate`, `typed` and `predict_shell` items exist. **In the validator:** nothing.

## 11. Cost and time

- **Money:** none; no cloud account.
- **Learner minutes** (estimates; I did not sit each lab as a learner, see section 13): lesson 32 (4,200 words), main video and one more about 35 (not timed), 33 quick items 50, worked example 30, fill-in 15, two writes 40, build 40, debug 45, explain 20: **about 310**, in four parts.
- **CI container time:** build 47 s (measured); debug about 6.5 minutes with eight wrong fixes (584 s measured with twelve); worked example and `write-sync-the-till` about 4 minutes each (estimated from the debug's 45 s a container); fill-in and paper write under a minute each. **About 17 minutes** for the topic.
- **Image:** the paper lab 268 MB (measured, the plain line plus one script). The clock labs add PostgreSQL, pglogical, chrony and libfaketime to the ds base: see section 10.

## 12. Open questions, each with a recommendation

1. **Real chrony with a helper, or the identity base's stand-in?** The helper (`clock-follow`) is 25 lines and is the one thing in these labs that is not real; with it everything the learner types and reads is chrony's own. **Recommendation:** the helper, named once in the lesson. The risk is L8 (a clock 8 ms off after one boot in six, cause unknown): keep honest time servers off libfaketime, as the debug does, and have the base's builder boot the debug twenty times before it is trusted.
2. **Two `chrony@` units.** **Recommendation:** the ds base's replaces the identity base's after Checkpoint 4 part 2 and federation's example pass on it; until then the ds base names its unit `chrony@` and does not start `FROM lab-base-id`.
3. **pglogical diverges instead of losing a write** (L7). It is the truth of this product and a harsher lesson than the textbook's. Cassandra would show the textbook case and costs a JVM and a gigabyte. **Recommendation:** keep pglogical, and have the lesson say both outcomes exist: "a store that compares stamps on every write loses the later write; one that only compares on a conflict can leave the two sides disagreeing".
4. **The build is on paper.** It is a build from blank (the whole file) but not of running software; the doing skill is proven in the debug. **Recommendation:** accept it, as the designers' brief allows where the skill is judgement on paper; logical clocks worked by hand are that, and no learner here can program one.
5. **A learner with `sudo` can replace `clock-check`.** **Recommendation, for every paper checker of the module:** the first check of each paper lab compares the tool's SHA-256 with one written in `checks.yaml` (`tool-intact`), which costs one line and was not prototyped.
6. **Overlap with 56 (replication).** It owns last-writer-wins and CRDTs; this topic owns why the stamp is untrustworthy and the lab that shows it. If 56's designer also builds a pglogical or multi-leader lab, the two should share one scenery (`pg@`, `shop-db-wire`, `shop-price`) in the base. **With 57:** leases and fencing are its. **With 55:** linearizability is its; TrueTime's "external consistency" is one sentence here.
7. **310 minutes is over the usual line.** **Recommendation:** keep one topic in four parts; if it must shrink, `write-sync-the-till` becomes review-only.
8. **Checkpoint 5** asks nothing of this topic by name. For it to be fair, this topic must have taught "a design that orders writes by wall-clock time across machines has a flaw", so that the reviewer's eye is trained; the fallacies topic's `fal-check` design could plant it as a fourth flaw. **Recommendation:** offer it to the checkpoint's designer as an optional planted flaw, not a required one.

## 13. Not verified

- **No lab ran under the real `tools/labcheck.py`**; the contracts ran under `prototypes/contract.py`, which copies its container start, boot wait, restart and checks.
- **Not run as whole labs:** `example-two-clocks`, `fill-stamp-the-refund`, `write-sync-the-till`, `write-stamp-the-transfer`. Their mechanics and checkers ran (L2 to L7, the two contracts). `time-far`'s one-sided delay was tried with `tc` by hand, not through the topology's `netem` word.
- **No learner timing.** Nobody sat a lab from its prompt; every learner minute is an estimate.
- **The videos were not played or timed**; only their titles and that they may be embedded were confirmed. The CC BY-SA version number of Kleppmann's notes and the licence footer of Google's developer pages were not read.
- **AWS's accuracy for the ordinary NTP endpoint** ("within a millisecond" is what people say) was not found on the pages read; the brief claims only the 2023 announcement's words for the PTP clock. **Azure states no accuracy and no smear policy** on the page read; items say "the page does not say", not "Azure does not smear".
- **"27 leap seconds so far"** is from memory (the list file was fetched and its last entry read, its lines not counted): the writer counts them.
- **L8's cause.** One boot in six gave a libfaketime time server 8.3 ms of error; after honest servers were taken off libfaketime no run showed it, across about twenty boots in the contract runs, but the cause is unknown.
- **GitHub's runner.** The identity base found libfaketime behaving differently there (`/dev/shm`). `daemon-timestamps.so`, `clock-follow` and PostgreSQL under libfaketime ran only on Docker Desktop.
- **The identity base's labs on the new `chrony@` unit**, and `tool-intact`, were not tried.
- **The estimates' sums** were worked by hand, not through `tools/make_variant.py` or the validator.
