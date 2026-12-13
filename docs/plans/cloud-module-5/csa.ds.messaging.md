# Writing brief: `csa.ds.messaging` (topic 61), Queues and streams

Design only; nothing here is in the repository. Sources were fetched with `curl` on 2026-12-13 into `sources/` and searched as their own text (`totext.py`); each fact says "text" or what it rests on. Lab mechanics marked **tried** ran on 2026-12-13 in Docker 29.10.1 (Docker Desktop, kernel 6.18.33.2-microsoft-standard-WSL2) on the owner's PC, in privileged systemd containers `FROM lab-base-net`, started as `labcheck` starts them (`--privileged --cgroupns=private --tmpfs /run --tmpfs /run/lock … /sbin/init`), while other designers' containers ran on the same machine. Every container and image I made (`m5proto-msg-*`) was removed afterwards.

Prototype files, under `prototypes/`: `base/` (the messaging layer asked of `lab-base-ds`: its `Dockerfile`, the scenery `shop-worker`, a JetStream pull consumer in 150 lines of standard-library Python, `shop-bank`, the card network's stand-in, `ledger`, and three units); `debug/` and `build/` (each lab whole: topology, broker config, story, `checklib-msg.sh`, `checks.yaml`, `solution.sh`, `wrong/`); `contract.py` and `contract_b.py` (the partitioning designer's stand-in for `labcheck test`, renamed to my containers); `rmq/`, `nats/` (the two broker images compared); `captured/` (the contract runs).

## 1. What the learner will be able to do

1. Tell a **message queue**, a **stream** and **publish-subscribe** apart, say what each is for, and name each cloud's service for each.
2. Explain the **delivery guarantees** from where the consumer acknowledges, and why **exactly-once delivery** can't be promised and what the clouds sell under the name.
3. Make processing effectively once with an **idempotency key** from the business, checked where the side effect happens, and a broker's **deduplication window** for resends; say what each misses, and size both.
4. Say when **order** holds and how it's lost; keep it per **ordering key**, and pay for it in throughput.
5. Handle a **poison message** with a delivery limit, a **dead-letter queue**, an alarm and a redrive.
6. Work out a **backlog**'s growth and drain time, and bound it so that the producer is refused (**backpressure**), never so that waiting work is dropped or expires.

**The six-month core**, which the review pool is built around:

- Acknowledge after the work, never before. Then a crash means a repeat, not a loss, and every consumer must expect repeats.
- A broker can't deliver exactly once, because it can't tell "the work was done and the acknowledgement was lost" from "the work wasn't done". Exactly-once is a promise about processing, made by the consumer with an idempotency key.
- The key is the business's id (order 1234), stored by whoever does the side effect (the bank, the database) for longer than any repeat can arrive. A broker's deduplication window (SQS FIFO 5 minutes, Service Bus 10 minutes by default, NATS 2 minutes) catches only the producer's resends inside it.
- Order holds for one consumer at a time per key. More consumers, or one redelivery, and it's gone; an ordering key gets it back per key, at one in flight per key.
- A message that fails every time goes to a dead-letter queue after N tries (SQS `maxReceiveCount`, Service Bus `MaxDeliveryCount` 10, Pub/Sub 5 to 100), and someone is alerted. Keep the dead-letter queue longer than the source.
- Backlog grows at (arrivals − service) a second. Bound it, and when it's full refuse the producer; never drop the oldest and never let retention delete work nobody did.

## 2. Prerequisites and terms

**Recommended `prerequisites:`** `[csa.ds.concurrency]` (topic 52): it owns service time, arrival rate, utilization and the queueing curve, and it shows an unbounded queue growing and stops at "what to do when it's full". This topic's backlog arithmetic is the same rate sum, applied to a broker. If the module's order wants topic 61 to stand on fallacies too (54: "the network is reliable" is why acknowledgements get lost), add `csa.ds.fallacies`; the lesson only needs it in one sentence.

**Builds on (for the writer, not `prerequisites:`):**

| Topic | What this topic uses |
| --- | --- |
| `csa.net.http-semantics` (Module 3) | **idempotent** and **idempotency key** are in its glossary (searched 2026-12-13): "a random value a client sends with every try of one `POST` … so the server recognises a repeat". Use theirs, and widen it in a sentence: a message's key is the business's own id, not a random value per send. |
| `csa.linux.scripting` (Module 1) | **idempotency** in its glossary ("safe to repeat"). Use it. |
| `csa.ds.concurrency` (52) | service time, arrival rate, utilization, "in progress = rate × time", the listen queue. |
| `csa.ds.partitioning` (59) | **partition key** (59 owns it). An ordering key is a partition key whose job is order; Kinesis and Event Hubs keep order per partition. |
| `csa.ds.fallacies` (54) | "the network is reliable": a lost acknowledgement is that fallacy in one message. |
| `csa.linux.services` | `systemctl kill -s KILL`, `journalctl -u … -f`, units and their `Restart=`. |

**Terms this topic defines** (searched every `content/topics/*/glossary.yaml` on 2026-12-13: none is taken, but `broker` is `fin.markets.trading`'s, hence `message broker`; section 12, question 10): message; producer (alias publisher); consumer (alias subscriber); **message broker**; **message queue**; work queue (alias competing consumers); **stream** (alias log; a history kept for its retention period and read by position); offset (alias sequence number); publish-subscribe (alias pub/sub, fan-out); **acknowledgement** (alias ack); negative acknowledgement (alias nak); redelivery; in flight (alias unacknowledged); **visibility timeout** (aliases ack wait, acknowledgement deadline, lock duration); **at-most-once**; **at-least-once**; **exactly-once** (with "effectively once" in its definition); Two Generals problem; **deduplication window** (alias duplicate detection window); **poison message**; **dead-letter queue** (alias DLQ, dead-letter topic); maximum deliveries (aliases `maxReceiveCount`, `MaxDeliveryCount`, max deliver); redrive; **ordering key** (aliases message group, session); FIFO queue; **backlog** (alias consumer lag); **backpressure**; **bounded queue**; prefetch (alias max ack pending); retention period.

**Terms a neighbour should own, used here in a sentence each:**

| Term | Owner | How this topic uses it |
| --- | --- | --- |
| retry, backoff, jitter, retry storm | `csa.ds.failure` (62) | A producer's resend is "a retry, which topic 62 designs"; this topic only asks how long the resends go on, to size a window. |
| load shedding, admission control | 62 | A bounded queue that refuses the producer is backpressure; what the producer then does (tell the customer, shed, queue locally) is 62's. |
| Little's law | `csa.ds.capacity` (64) | Not named. The backlog sums are rate × time, as topic 52 does it. |
| partition, partition key, hot partition | 59 | An ordering key with one very busy value is a hot partition; one sentence. |

## 3. Skills

| Skill | What it covers |
| --- | --- |
| `queues-and-streams` | Queue, stream, pub/sub; competing consumers; what each cloud offers for each and when an architect picks which (SQS or Kinesis; Service Bus or Event Hubs or Event Grid; a Pub/Sub subscription or a topic with retention). Mostly multiple choice and the explain. |
| `delivery-guarantees` | Acknowledge before or after the work; the three guarantees; redelivery after a crash or an expired visibility timeout; choosing the timeout from the work's time; why exactly-once delivery is impossible and what "exactly-once" products really promise. **A calculation skill: three estimates.** |
| `idempotency` | The idempotency key from the business; where the key is checked (at the side effect); the broker's deduplication window and what slips past it; sizing a window and a key store. **A calculation skill: four estimates.** |
| `ordering` | When order holds and how it is lost; ordering keys, message groups, sessions, partition keys; one in flight per key; throughput with order; a poison message blocking its group. **A calculation skill: three estimates.** |
| `dead-letters` | Poison against passing failures; maximum deliveries; dead-letter queues and their retention; alarms; redrive; NATS's advisory where the clouds move the message. **A calculation skill: three estimates.** |
| `backpressure` | Backlog growth and drain time; bounded queues, refuse-new against drop-old; retention as a silent bound; limits on what a consumer holds; reading a backlog. **A calculation skill: four estimates.** |

Six skills. Each is taught in the lesson, practised (section 7.6), proven (section 8) and has at least two come-back questions (section 9).

## 4. Lesson plan

About 4,200 words (32 minutes), in two parts cut after idea 5's question. The labs' broker is **NATS with JetStream** (section 10.2 says why); the lesson uses its words only where a lab needs them, always beside the clouds' words for the same thing.

**Puzzle** (first in `<Intro>`; 40 words, answer 95):

> `<Puzzle question="A payments worker takes an order from a queue, charges the card, and then tells the queue it's done. It crashes in the half-second between the two. What happens to the customer, and why?">`
>
> They're charged twice. The queue never heard "done", so after a while it hands the order to another worker, which charges it again. The queue can't tell "the worker died before charging" from "it died after", so it does the safe thing for the order (never lose it) and the wrong thing for the customer. No queue can solve this on its own: the charge has to recognise a repeat, with a key that is the same every time the order comes round.

**Part 1 (about 2,100 words).**

1. **Why a queue.** The shop's checkout used to call the card network itself, so when the bank slowed at lunch, checkout slowed, and when it failed, orders failed. A **message broker** between them lets checkout (the **producer**) hand over each order as a **message** and answer at once, while payment workers (**consumers**) take orders at their own pace: the sides fail separately, a rush is smoothed, workers can be added. Picture a kitchen's order rail. Three shapes: a **message queue** (each message to one consumer: a work queue); **publish-subscribe** (a copy to every subscriber); a **stream** (a history kept for a set time, each reader keeping its own place, so a new reader can start from last Tuesday). The clouds' names in a table: SQS; SNS and EventBridge; Kinesis Data Streams; Service Bus queues and topics, Event Grid, Event Hubs; Pub/Sub topics and subscriptions. One line each on choosing: a queue for work done once, pub/sub for "tell everyone", a stream when the history matters (replay, independent readers, order per key). `<Check item="mcq-which-shape" />`
2. **The acknowledgement decides the guarantee.** A taken message is **in flight** until the consumer **acknowledges** it; if no acknowledgement comes within the **visibility timeout** (Service Bus: lock duration; Pub/Sub: acknowledgement deadline; NATS: ack wait), the broker offers it again: a **redelivery**. Acknowledge before the work, and a crash loses the message (**at-most-once**); after it, and a crash between work and acknowledgement repeats the work (**at-least-once**). Every cloud queue is at-least-once; SQS says a standard queue may even hand a message over twice with no crash at all (fact 1). `<Check item="mcq-ack-before-work" />`
3. **Setting the timeout.** Too short: a slow, healthy worker's message goes to a second worker while the first is still on it (the debug's first fault). Too long: a crashed worker's message waits the whole timeout. Rule: above the work's slowest normal time with margin, short enough that a crash is noticed in time. Defaults: SQS 30 s (0 to 12 h), Service Bus 1 min, Pub/Sub 10 s (10 to 600), NATS 30 s (facts 3, 11, 16, 18); long jobs renew their lease rather than set a huge timeout. `<Figure name="delivery-timeline" … />` then `<Check item="est-visibility-timeout" />`
4. **Why exactly-once delivery can't be promised.** The **Two Generals problem** in a paragraph: however many acknowledgements of acknowledgements cross a valley where messengers can be caught, the last one may be lost. A worker's "done" is that last messenger; if it's lost the broker must repeat or give up. So what is sold as **exactly-once** is narrower: (a) **deduplication on the way in**: SQS FIFO for 5 minutes, Service Bus for a window you choose (20 s to 7 days, 10 minutes by default), NATS for 2 minutes by default (facts 2, 10, 18); (b) **Pub/Sub's exactly-once delivery**, within a region, for pull subscriptions: an acknowledged message isn't redelivered and the subscriber learns whether its acknowledgement succeeded (fact 14), which says nothing about a charge made by a worker that then died; (c) Kafka's transactions, inside Kafka only (one sentence; Module 14). Keep **effectively once** = at-least-once + a consumer that recognises repeats. `<Check item="mcq-exactly-once-claim" />`
5. **Idempotency keys for messages.** Module 3's key is "a value sent with every try of one `POST`". A message's key must be the same every time *that work* arrives, whoever sent it and however often: the **business's id** (order A1043), not the delivery's number (new at each redelivery), not the broker's message number (new when the producer resends). It is checked **where the side effect happens**: the bank keeps the keys it has seen and answers a repeat with the first answer, as card networks' APIs do. Two sources of duplicates: the producer resends (its confirmation was lost) → the broker's window, *if* the resend lands inside it; the consumer gets a redelivery → only the key. Keep keys longer than any repeat can arrive; store size = rate × time × bytes (estimate). `<Check item="mcq-which-key" />`

**Part 2 (about 2,100 words).**

6. **Order.** One queue, one consumer, nothing redelivered: arrival order. A second consumer breaks it (each finishes when it finishes), and so does a redelivery (the message that came back is handled after later ones). Most work doesn't care; "set the kettle's stock to 9, then to 7" does. Order **per key**: messages with one **ordering key** go one at a time, keys in parallel: SQS FIFO's message group id, Service Bus sessions, Pub/Sub ordering keys, the partition key of Kinesis and Event Hubs (topic 59's word). The cost: one in flight per key, so one key's throughput is 1 ÷ (time per message), and a poison message blocks its key until it's dead-lettered. Pub/Sub expects far more ordering keys than partitions (fact 15); SQS FIFO is 300 calls a second per partition without batching (fact 6). `<Check item="mcq-consumers-added" />`
7. **Poison messages and dead-letter queues.** A **poison message** fails every time (unreadable, names a product that doesn't exist); a passing failure succeeds later. At-least-once offers poison again and again, so the broker counts deliveries and after a **maximum** moves it to a **dead-letter queue**: SQS's `maxReceiveCount`, Service Bus's `MaxDeliveryCount` (10 by default, with the reason), Pub/Sub's dead-letter topic after 5 to 100 attempts, EventBridge's 24 hours and 185 tries (facts 5, 9, 11, 13, 17). Three habits: alarm on the DLQ's depth; keep the DLQ longer than the source (SQS keeps the original enqueue time, fact 5); redrive after the fix, and expect repeats. A poison message holds its key for maximum deliveries × timeout (estimate). NATS differs, and the labs show it: after `max deliver` it **announces** the give-up (an advisory naming the message's number) and leaves the message where it was; the labs keep the announcements in a stream of their own. Say plainly: the clouds move the message, NATS points at it. `<Check item="est-poison-holds-group" />`
8. **Backlog and backpressure.** Backlog after t seconds = (arrivals − service) × t; after the rush it drains at (service − arrivals). An unbounded queue grows until memory, disk or the **retention period** ends it, and retention deletes work nobody did (SQS 4 days by default, 14 at most; Pub/Sub 7 days; NATS forever unless limited; facts 4, 16, 18): silent loss, the story's subject. **Backpressure** is the consumer's slowness reaching the producer so it can act (slow down, tell the customer "busy"): a **bounded queue** that **refuses new** messages does that; one that **drops the oldest** (NATS's default `discard old`) loses work silently. On the consumer's side, a limit on what each holds in flight (prefetch; NATS's max ack pending, 1,000) stops a slow worker sitting on hundreds that all come back when it dies. What a refused producer does is topic 62's. `<Figure name="backlog-to-try" … />` then `<Check item="mcq-reject-or-drop" />`
9. **The three clouds side by side:** a table of each cloud's queue, fan-out and stream with the visibility timeout, retention, message size, deduplication, ordering and dead-lettering numbers of section 5.

**`<Story>`** (after idea 8, about 190 words): **GitHub's webhooks, October 2018**, from GitHub's "October 21 post-incident analysis" (https://github.blog/news-insights/company-news/oct21-post-incident-analysis/, read as text 2026-12-13; licence: linked, not copied). What the source says, for the writer's own words: a network break led to a cross-country database failover and a day of degraded service; to protect data GitHub **paused webhook delivery and Pages builds** on purpose; on resuming there were "over five million hook events and 80 thousand Pages builds queued"; draining had to be balanced against "overloading our ecosystem partners with notifications"; it "processed ~200,000 webhook payloads that had outlived an internal TTL and were dropped", then paused and raised the TTL; everything pending was processed by 23:03 UTC on 22 October. The lesson: a queue buys time and retention spends it; a backlog that outlives retention loses work silently; draining fast can overload the consumer at the far end. **Overlap:** topics 55 to 57 may tell this incident for its failover (section 12, question 9). Alternative: Microsoft's "Email Stuck in Exchange On-premises Transport Queues" (1 January 2022, https://techcommunity.microsoft.com/blog/exchange/email-stuck-in-exchange-on-premises-transport-queues/3049447, read as text): the malware engine couldn't convert the signature version `2201010001` to a long, and mail sat in transport queues until a script reset the engine; the queue held every message rather than losing it.

**`<Figure>` ideas** (both new; section 10.3): `delivery-timeline`, a drawing of one order in three rows (ack before charging: crash, order lost; ack after: crash, redelivery after the timeout, charged twice; ack after with the order id as the bank's key: crash, redelivery, "replayed"), with the lesson's numbers (work 2 s, timeout 6 s). `backlog-to-try`, sliders for arrivals and service a second (0 to 100), minutes of rush (0 to 60) and a bound, drawing the backlog and, with a bound, the refused (refuse new) or lost (drop old) messages; sums in `backlog.ts` with tests; starts at the lesson's 50, 40, 20 minutes (12,000).

## 5. Verified facts

All read on 2026-12-13 unless marked; "text" means fetched with `curl` and quoted from the page's own text (`sources/`).

| # | Claim | Source |
| --- | --- | --- |
| 1 | SQS standard queues are at-least-once: "you might get that message copy again when you receive messages. Design your applications to be idempotent". Text. | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html |
| 2 | SQS FIFO deduplication: "within a 5-minute deduplication window, only one instance of a message with the same deduplication ID is processed and delivered". Text. | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/using-messagededuplicationid-property.html |
| 3 | SQS visibility timeout "default … 30 seconds. The minimum is 0 seconds. The maximum is 12 hours." Text. | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html |
| 4 | SQS retention: "By default, a message is retained for 4 days. The minimum is 60 seconds (1 minute). The maximum is 1,209,600 seconds (14 days)." Maximum message size "1,048,576 bytes (1 MiB)". Text. (The 256 KiB figure in older material is out of date.) | same page |
| 5 | SQS dead-letter queues: `maxReceiveCount` is the number of receives before a message moves; a message that spent 1 day in the source "is deleted from the dead-letter queue after 3 days" when the DLQ keeps 4, so "always set the retention period of a dead-letter queue to be longer"; for standard queues with `maxReceiveCount` above 3, a message received 3 or more times without being deleted is moved to the back of the queue. Text. | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html |
| 6 | SQS FIFO throughput: "Each partition in a FIFO queue is limited to 300 transactions per second, per API action" (non-high-throughput mode); "If you use batching … up to 3,000 messages per second … 300 API calls, each with a batch of 10 messages". In flight: FIFO "a maximum of 120,000 in-flight messages"; standard "approximately 120,000". No quota on message groups. Text. | quotas-messages.html (above); https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-fifo.html ; …/quotas-queues.html |
| 7 | Kinesis Data Streams: "two primary reasons why records may be delivered more than one time … producer retries and consumer retries"; "embed a primary key within the record to remove duplicates later when processing". Text. | https://docs.aws.amazon.com/streams/latest/dev/kinesis-record-processor-duplicates.html |
| 8 | Kinesis: a shard takes up to 1 MB/s or 1,000 records/s of writes and 2 MB/s of reads; retention minimum 24 hours, maximum 8,760 hours (365 days). Text (table rows flattened; the writer confirms the 24-hour default on the day). | https://docs.aws.amazon.com/streams/latest/dev/service-sizes-and-limits.html |
| 9 | EventBridge: "By default, EventBridge retries sending the event for 24 hours and up to 185 times with an exponential back off and jitter"; after that "the event is dropped" unless a DLQ is set. Text. | https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-rule-retry-policy.html |
| 10 | Service Bus duplicate detection: keeps the application-controlled `MessageId` of every message for a window; the window "defaults to 10 minutes for queues and topics, with a minimum value of 20 seconds and a maximum value of 7 days"; the id should be anchored "to the business process", such as a purchase order number. Text, ms.date 2026-10-06. Licence of the page's source (MicrosoftDocs/azure-docs): CC BY 4.0 (the GitHub repository's licence, read through its API). | https://learn.microsoft.com/en-us/azure/service-bus-messaging/duplicate-detection |
| 11 | Service Bus: `MaxDeliveryCount` default 10; "When the delivery count exceeds the limit, the message is moved to the DLQ. The dead-letter reason … is set to MaxDeliveryCountExceeded" (ms.date 2026-07-16). Lock duration default 1 minute, renewable. Text. | https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues ; https://learn.microsoft.com/en-us/azure/service-bus-messaging/message-transfers-locks-settlement |
| 12 | Service Bus sessions "enable joint and ordered processing of unbounded sequences of related messages … in first in, first out (FIFO)"; not on the Basic tier. Queue size up to 80 GB; message size 256 KB on Standard, up to 100 MB on Premium over AMQP (ms.date 2026-10-13). Text. | https://learn.microsoft.com/en-us/azure/service-bus-messaging/message-sessions ; https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-quotas |
| 13 | Event Grid "tries to deliver each message at least once"; doesn't guarantee order; the default retry time-to-live is 1,440 minutes, and with dead-lettering set it dead-letters after the TTL or the maximum delivery attempts, whichever comes first (the page's example: 30 minutes or 5 attempts). Text; the default attempt count (30, from memory) is unconfirmed. | https://learn.microsoft.com/en-us/azure/event-grid/delivery-and-retry |
| 14 | Pub/Sub exactly-once delivery: "No redelivery occurs after the message is successfully acknowledged. No redelivery occurs while a message is outstanding"; "Pub/Sub supports exactly-once delivery, within a cloud region"; "Push and export subscriptions don't support exactly-once delivery". Page licence: "Creative Commons Attribution 4.0 License". Text. | https://cloud.google.com/pubsub/docs/exactly-once-delivery |
| 15 | Pub/Sub ordering: messages with the same ordering key in the same region are delivered in order; "An ordering key is not equivalent to a partition … ordering keys are expected to have a much higher cardinality than partitions"; publishing on one ordering key is limited to 1 MBps. Text. | https://cloud.google.com/pubsub/docs/ordering |
| 16 | Pub/Sub subscription properties: acknowledgement deadline default 10 seconds, maximum 600; message retention default 7 days, minimum 10 minutes, maximum 31 days. Text. | https://cloud.google.com/pubsub/docs/subscription-properties |
| 17 | Pub/Sub dead-letter topics: maximum delivery attempts "Default value = 5 Maximum value = 100 Minimum value = 5"; attempts are counted only when the dead-letter topic is set up with the right permissions. Text. | https://cloud.google.com/pubsub/docs/handling-failures |
| 18 | NATS JetStream: "Duplicate Window: 2m0s. For two minutes after a message is stored, the server turns away a second message that carries the same Nats-Msg-Id header" (the docs for 2.15); retention policies Limits, Interest and WorkQueue ("WorkQueue keeps a message only until one consumer acks it"; "Limits still apply under all three"). Text. **Tried** on nats-server 2.10.7: the second publish printed `Stored in Stream: ORDERS Sequence: 1 Duplicate: true`; with a 5-second window, the same id 6 s later was stored as sequence 2. Defaults read from `nats stream info` and `nats consumer info` on 2.10.7: Discard Policy Old, Duplicate Window 2m, Ack Wait 30 s, Max Ack Pending 1,000, max deliver unlimited. | https://docs.nats.io/nats-concepts/jetstream/streams ; https://docs.nats.io/learn/jetstream/retention-policies ; prototype |
| 19 | NATS max deliveries: "When a message on the shipping consumer exhausts its delivery attempts, the server publishes one advisory here: `$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.ORDERS.shipping`", naming the stream, consumer, `stream_seq` and `deliveries`; "Advisories are transient: you only see events that fire while you are attached" (hence a stream to keep them). Text. **Tried:** with `--max-deliver 3`, a stream on that subject held `{"type":"io.nats.jetstream.advisory.v1.max_deliver",…,"stream":"ORDERS","consumer":"charge","stream_seq":1,"deliveries":3}`. | https://docs.nats.io/learn/monitoring/advisories-and-events ; prototype |
| 20 | NATS on resends: if a publish's acknowledgement was lost "but the message was actually stored, re-publishing stores a second copy. Give each publish a stable Nats-Msg-Id … and the server drops the repeat". Text. | https://docs.nats.io/learn/jetstream/advanced-publishing |
| 21 | **Tried:** a NATS stream with `--max-msgs 3 --discard new` refuses the fourth publish: `nats: error: maximum messages exceeded (10077)`; with `discard old` it accepts every publish and deletes the oldest (the debug lab's pristine runs: the checkout was never refused). | prototype; `captured/contract-debug-1.txt` |
| 22 | Tyler Treat, "You Cannot Have Exactly-Once Delivery", 2015-03-25 (© Tyler Treat; no licence stated): link only. | https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/ |
| 23 | GitHub's October 2018 post-incident analysis, as quoted in section 4's story. Text. | https://github.blog/news-insights/company-news/oct21-post-incident-analysis/ |
| 24 | Ubuntu 24.04's archive: `nats-server` 2.10.7-1ubuntu0.3 (universe, Apache-2.0, 12.9 MB installed); `rabbitmq-server` 3.12.1-1ubuntu1.7 (MPL-2.0; with Erlang); `valkey-server` 7.2.14; **no `nats` CLI** (`natscli`) package. `apt-cache policy` and the package's `copyright`, in a container. | prototype |
| 25 | natscli v0.5.2, released 2026-11-18 (25 days before today), `nats-0.5.2-linux-amd64.zip` SHA-256 `9dddf92072bba154c11a08165718fb6ee42af1f25ce4f1bb284d2fc141abcff2` (from the release's `SHA256SUMS`, and `sha256sum -c` passed at build). Licence Apache-2.0 (the repository's; confirm in the zip's LICENSE). The newest nats-server is v2.15.3 (2026-11-11). | https://github.com/nats-io/natscli/releases/tag/v0.5.2 (GitHub API) |

**Formulas.** Each is derived in the lesson and worked in exact arithmetic in its estimate's row (7.5): backlog = (arrivals − service) × time, (50 − 40) × 1,200 = 12,000; drain = backlog ÷ (service − arrivals), 12,000 ÷ 15 = 800 s; key store = rate × time × bytes, 300 × 86,400 × 100 = 2.592 GB; a poison message holds its key for deliveries × timeout, 10 × 60 = 600 s; one key's throughput = 1 ÷ time a message, 1 ÷ 0.25 = 4 a second.

**Sources:** NATS's documentation was reorganised for 2.15 (old URLs land on a contents page); the facts are from pages that answered with the quoted text, and every behaviour was tried on the labs' 2.10.7.

## 6. Resources

| # | Title | URL | Type | Licence (read on the page or its repository) | Minutes | Skills |
| --- | --- | --- | --- | --- | --- | --- |
| 0 (main) | "Duplicate detection" (Azure Service Bus): "How it works" and "Duplicate detection window size" | https://learn.microsoft.com/en-us/azure/service-bus-messaging/duplicate-detection | reading, **copied** with `tools/import_reading.py` (`learn.microsoft.com` is already in its `SITES`) | CC BY 4.0 (MicrosoftDocs/azure-docs, read through GitHub's API: `cc-by-4.0`) | 5 (about 600 of its 917 words) | idempotency |
| 1 | "Competing Consumers pattern" (Azure Architecture Center): "Issues and considerations", optional | https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers | reading | **to confirm**: its source repository (`architecture-center`) is not public; until a licence is read, linked | 8 | queues-and-streams, ordering, dead-letters |
| 2 | Tyler Treat, "You Cannot Have Exactly-Once Delivery" (2015), optional | https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/ | reading | © Tyler Treat, no licence. Linked | 7 | delivery-guarantees |
| 3 | "Exactly-once delivery" (Google Cloud Pub/Sub), the first section, optional | https://cloud.google.com/pubsub/docs/exactly-once-delivery | reading | CC BY 4.0 (page footer, text) | 4 | delivery-guarantees |
| 4 | "Using dead-letter queues in Amazon SQS", optional | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html | reading | © Amazon. Linked | 5 | dead-letters |
| 5 | Kleppmann, *Designing Data-Intensive Applications*, chapter 11 ("Stream Processing"), "Messaging Systems" and "Fault tolerance" sections, optional | publisher's page | book | all rights reserved; read and linked, never excerpted | — | all |

The lesson's own text carries every skill (resource 0 covers only the deduplication window). No video was found and watched; none is assigned.

## 7. Practice ladder

Every lab is a systemd lab on the shared base (`FROM lab-base-ds`, section 10) with `lab: { init: systemd, restart_trial: true }`. Machines: `shop` (checkout), `mq` (NATS, `nats@mq`), `pay1` to `pay3` (`shop-worker@payN`), `bank` (`shop-bank@bank`); the learner works as an administrator with `on mq nats …` (the CLI's default server is the machine's own 127.0.0.1:4222), `on pay3 nano /etc/shop/worker.conf`, `ledger` (what the bank did) and `journalctl -u 'shop-worker@*' -f`. Scaled time, said in every prompt: a charge and its receipt take 2 seconds (real: up to a minute); the labs' ack waits are seconds where real ones are 30 s to minutes.

**Every lab's first prompt says:** JetStream saves a stream's and a consumer's settings to disk as they change; a worker reads its file only when it starts (`sudo systemctl restart shop-worker@MACHINE`).

### 7.1 `example-charged-twice` (worked example, 30 minutes), skills `delivery-guarantees`, `idempotency`, `ordering`

The debug's scenery without its faults: ack wait 6 s, key `none` on every worker, `discard new`, and a 20-second duplicate window (the lab's stand-in for 2 minutes). Labelled steps:

1. **See the pipeline:** `netlab show`; `on mq nats stream info ORDERS` (Subjects, Retention, Duplicate Window, Messages); `on mq nats consumer info ORDERS charge` (Ack Wait, Max Ack Pending, Unprocessed).
2. **Place an order:** `on mq nats pub --jetstream orders.new '{"order":"A100","amount":25}' -H Nats-Msg-Id:A100`; `ledger`; `journalctl -u 'shop-worker@*' -n 5`.
3. **Crash between charge and acknowledgement:** follow the workers' journal in a second shell; place A101; when a worker logs `charge A101 … sending the receipt`, `sudo systemctl kill -s KILL shop-worker@payN`; about 6 s later another logs `delivery 2`; `ledger A101` shows **two charges**. **Tried** (the contracts' crash checks).
4. **The key:** `IDEMPOTENCY_KEY=order` in `/etc/shop/worker.conf`, restart the workers, repeat with A102: `bank says replayed`, one charge. **Tried.**
5. **The producer resends:** A103 twice with one `Nats-Msg-Id`: `Duplicate: true`. **Tried.**
6. **After the window:** 25 s later, A103 again: stored as new, handled, `replayed` at the bank, one charge. "The window caught the quick resend; only the key caught the late one." **Tried** (expiry on 2.10.7; the replay in the build's `resent-later-paid-once`).
7. **Order:** nine orders S1 to S9 in a loop; `ledger | grep ' S'` isn't 1 to 9 with three workers; `on mq nats consumer edit ORDERS charge --max-pending 1 --force` and T1 to T9 come out in order, three times slower (`time`); then back to 1000. **Not tried:** with a fixed 2-s job the order may survive by luck, so the base's bank should take 0 to 1.2 s by a hash of the order id (10.1).

Checks: `key-is-order` (the bank's lines for a check's own two orders carry `key=<id>`); `a101-twice-a102-once`; `max-pending-restored`. Wrong fixes: `key-left-none.sh`, `pending-left-at-one.sh`. Contract about 2 minutes (estimate).

### 7.2 Recall on queues, streams and guarantees

Multiple-choice text is the writer's; each row gives the right answer and distractor ideas. Measure lengths first (content/README.md: right answer longest in at most a third).

| Id | Type | Skill | Question and right answer; distractors |
| --- | --- | --- | --- |
| `mcq-which-shape` | mcq | queues-and-streams | Payments, the warehouse and email each need every order, and a fraud team wants to rerun last week's. Right: a stream. Distractors: one work queue with three consumers; a FIFO queue; three queues checkout writes to (can't replay). |
| `mcq-ack-before-work` | mcq | delivery-guarantees | A worker acknowledges each message as soon as it arrives, then charges. It crashes mid-charge. Right: that order is never charged (at-most-once). Distractors: charged twice; redelivered after the timeout; moved to the DLQ. |
| `mcq-timeout-too-short` | mcq | delivery-guarantees | Charges take 40 s at worst; the visibility timeout is 30 s. Right: slow orders are offered to a second worker while the first is still on them. Distractors: they're dead-lettered; they're lost; the queue waits for the first worker. |
| `mcq-exactly-once-claim` | mcq | delivery-guarantees | A vendor says its queue delivers exactly once. Right: a worker that charged and died before acknowledging still causes a repeat, so the charge needs a key. Distractors: so consumers needn't be idempotent; only within one zone; only for small messages. |
| `typed-two-generals` | typed (text) | delivery-guarantees | Name the thought experiment about two armies whose messengers can be captured, which shows that no number of acknowledgements makes both sides certain. Answers: Two Generals problem, two generals. Mistake: Byzantine generals ("a different problem: liars, not lost messengers; topic 57's neighbourhood"). |
| `est-visibility-timeout` | estimate | delivery-guarantees | Below. |
| `est-worst-repeats` | estimate | delivery-guarantees | Below. |

### 7.3 Recall on idempotency

| Id | Type | Skill | Question and right answer; distractors |
| --- | --- | --- | --- |
| `mcq-which-key` | mcq | idempotency | Which key lets the bank recognise a repeated charge whether it came from a redelivery or a resend by checkout? Right: the order's id. Distractors: the delivery's number; the broker's message number; a random value the worker makes per charge. Explanation names what each misses (the lab's `delivery` and `message`). |
| `mcq-where-checked` | mcq | idempotency | Where must the key be checked? Right: where the side effect happens (the bank, the database write), atomically with it. Distractors: in the worker's memory (lost when it dies, and other workers can't see it); in the broker's deduplication window only; in checkout. |
| `mcq-window-miss` | mcq | idempotency | SQS FIFO; the till resends an unconfirmed order 7 minutes later. Right: the queue accepts it as new (its window is 5 minutes); the key at the bank must stop it. Distractors: refused as a duplicate; delivered to the same consumer; dead-lettered. |
| `typed-nats-msg-id` | typed (command-like text, `case: sensitive`) | idempotency | Which header does a NATS publisher set so JetStream drops a repeat within its duplicate window? Answer: `Nats-Msg-Id`. Mistakes: `Message-Id`; `Idempotency-Key` ("HTTP's header, Module 3"). |
| `typed-sqs-window` | typed (text) | idempotency | How many minutes is SQS FIFO's deduplication window? Answers: `5`, `five`. Mistakes: `10` (Service Bus's default), `2` (NATS's). |
| `est-key-store` | estimate | idempotency | Below. |
| `est-window-from-resends` | estimate | idempotency | Below. |

### 7.4 `fill-email-dead-letters` (fill-in lab, 20 minutes), skills `dead-letters`, `backpressure`

Another story: the shop's email stream EMAILS, consumer `send`, two workers with `ACTION=email` (an action and a mail stand-in to add; **not built**). `~/mq/emails.sh` creates them with four gaps the prompt names by purpose: the number of tries, where the give-up notices are kept (the prompt gives the advisory subject's pattern from the lesson), what the stream does when full, how many may wait. The learner fills them, runs the script, publishes an unreadable email and watches it set aside. Checks: `poison-set-aside` (the build's check at 3 tries), `full-refuses` (at 50), `script-ran` (the live settings equal the script's, so a hand fix not saved in it fails). Wrong fixes: `discard-old`, `tries-unlimited`, `dead-subject-wrong`. Mechanics tried in the build.

### 7.5 Recall on order, dead letters and backlog

| Id | Type | Skill | Question and right answer; distractors |
| --- | --- | --- | --- |
| `mcq-consumers-added` | mcq | ordering | Stock updates for each product must apply in order; the team adds two consumers to keep up. Right: updates for one product can now be applied out of order. Distractors: order holds because the queue is FIFO; only messages that are redelivered are affected; the queue refuses a second consumer. |
| `mcq-redelivery-reorders` | mcq | ordering | One consumer, one queue; message 7's worker dies, messages 8 and 9 are handled meanwhile. Right: 7 is handled after 9. Distractors: 8 and 9 wait for 7; 7 is lost; 7 goes to the DLQ. |
| `mcq-ordering-key-choice` | mcq | ordering | A bank's transfers must apply in order per account. Right: the account number as the ordering key (message group id). Distractors: the transfer's id (unique, so no order); the branch (few keys, so little parallelism and a hot key); no key and one consumer (right, but throughput collapses). |
| `est-key-throughput` | estimate | ordering | Below. |
| `est-ordered-backlog` | estimate | ordering | Below. |
| `mcq-poison-or-passing` | mcq | dead-letters | Which belongs in the DLQ after 5 tries? Right: an order naming a product id that doesn't exist. Distractors (each a passing failure): the bank answered 503 for two minutes; the database was failing over; the worker was being restarted. |
| `mcq-dlq-quiet` | mcq | dead-letters | The DLQ has held 300 messages for a week and nobody noticed. Right: there was no alarm on its depth; every one is an order nobody was charged for. Distractors: the DLQ's retention is too long; the maximum deliveries is too high; DLQs are only read by the broker. |
| `est-poison-holds-group` | estimate | dead-letters | Below. |
| `est-dlq-lifetime` | estimate | dead-letters | Below. |
| `typed-sb-max-delivery` | typed (text) | dead-letters | Service Bus's default maximum delivery count? Answers: `10`. Mistakes: `5` ("Pub/Sub's default attempts"), `3`. |
| `mcq-reject-or-drop` | mcq | backpressure | The order stream is full at lunch. Right: refuse new orders, so checkout can tell the customer. Distractors: drop the oldest waiting order (silent loss); grow without limit (until retention or disk ends it); slow every consumer. |
| `est-backlog-at-lunch` | estimate | backpressure | Below. |
| `est-drain-time` | estimate | backpressure | Below. |
| `est-retention-gap` | estimate | backpressure | Below. |

**The estimates** (one row each; variants are the numbers and the answer only; every working is over the givens, so variants use it):

| Id | Skill | Prompt's numbers → answer (tolerance) | Working | Mistakes | Variants |
| --- | --- | --- | --- | --- | --- |
| `est-visibility-timeout` | delivery-guarantees | A worker's slowest normal job is 40 s; the team adds 50% for margin. Smallest visibility timeout, in seconds? Exactly. → **60** | `slowest * (1 + margin / 100)` | 40 (no margin: "the slowest job then races the timeout"), 20 | 90 s, 20% → 108; 8 s, 25% → 10 |
| `est-worst-repeats` | delivery-guarantees | 4 workers each hold up to 25 messages; a deploy kills them all at once. Most messages offered again? Exactly. → **100** | `workers * prefetch` | 25 (one worker), 4 | 6 × 10 → 60; 3 × 50 → 150 |
| `est-key-store` | idempotency | 300 charges a second; keys kept 24 hours; 100 bytes each. GB? Within 5%. → **2.592** | `rate * hours * 3600 * size / 1000000000` | 0.108 (one hour), 0.0018 (one minute: "3600 missed") | 50/s, 72 h, 120 B → 1.5552; 800/s, 6 h, 80 B → 1.3824 |
| `est-window-from-resends` | idempotency | The till resends an unconfirmed order after 2 s, then waits 4, 8, 16 and 32 s between later tries. Seconds from the first send to the last resend? Exactly. → **62** | `a + 2*a + 4*a + 8*a + 16*a` with `a` = 2 | 32 (only the last wait), 30 | a = 1 → 31; a = 3 → 93. The explanation: a 1-minute window misses the last resend; topic 62 designs the waits. |
| `est-key-throughput` | ordering | Each message takes 0.25 s; one in flight per account; 40 accounts busy. Most messages a second? Exactly. → **160** | `keys / seconds` | 4 (one key), 10 | 0.5 s, 120 keys → 240; 0.1 s, 15 keys → 150 |
| `est-ordered-backlog` | ordering | One consumer for strict order, 50 ms a message; 35 arrive a second for 10 minutes. Backlog at the end? Within 2%. → **9000** | `(rate - 1 / seconds) * minutes * 60` | 21000 (all arrivals), 12000 (service × time) | 80 ms, 20/s, 5 min → 2250; 25 ms, 55/s, 15 min → 13500 |
| `est-poison-holds-group` | dead-letters | Service Bus session; lock 60 s; maximum delivery count 10; a poison message whose every try ends when the lock expires. Minutes its session is held up? Exactly. → **10** | `count * lock / 60` | 1 (one lock), 0.1667 | 30 s, 5 → 2.5; 300 s, 4 → 20 |
| `est-dlq-lifetime` | dead-letters | SQS: a message spent 30 hours in the source queue before moving to a DLQ with 4 days' retention. Hours it stays in the DLQ? Exactly. → **66** | `dlq_days * 24 - hours_before` | 96 (retention counted from the move: "SQS keeps the original enqueue time"), 30 | 2 days, 10 h → 38; 14 days, 100 h → 236 |
| `est-backlog-at-lunch` | backpressure | 50 orders a second arrive for 20 minutes; workers finish 40 a second. Backlog at the end? Exactly. → **12000** | `(arrive - serve) * minutes * 60` | 60000 (arrivals only), 600 (minutes forgotten) | 30, 25, 15 → 4500; 80, 70, 10 → 6000 |
| `est-drain-time` | backpressure | 12,000 waiting; arrivals fall to 25 a second; workers finish 40. Minutes to empty? Within 5%. → **13.33** | `backlog / (serve - arrive) / 60` | 5 (ignores new arrivals), 8 (divides by arrivals) | 4,500, 10, 25 → 5; 6,000, 50, 70 → 5 (**collides**: use 6,000, 40, 70 → 3.333) |
| `est-retention-gap` | backpressure | The worker stopped 130 hours ago; the SQS queue has the default retention. Hours of orders already deleted unhandled? Exactly. → **34** | `stopped - 96` (4 days, a known number) | 0 ("queues keep messages"), 130 | 100 → 4; 200 → 104 |

Ten estimates and five calculation skills; each calculation skill has at least two in the ladder and one in review (section 9). Per ADR-0024 rule 6, no proof reuses these numbers (the labs ask behaviour, not sums). Not run through `tools/make_variant.py` or the validator.

### 7.6 Ladder order for `topic.yaml`

`example-charged-twice`, `mcq-which-shape`, `mcq-ack-before-work`, `mcq-timeout-too-short`, `est-visibility-timeout`, `mcq-exactly-once-claim`, `typed-two-generals`, `mcq-which-key`, `mcq-where-checked`, `typed-nats-msg-id`, `est-key-store`, `est-window-from-resends`, `mcq-consumers-added`, `mcq-redelivery-reorders`, `est-key-throughput`, `fill-email-dead-letters`, `mcq-poison-or-passing`, `est-poison-holds-group`, `mcq-reject-or-drop`, `est-backlog-at-lunch`, `est-drain-time`. That is 19 quick items (about 29 minutes), a worked example and a fill-in. Review-only: `est-worst-repeats`, `mcq-window-miss`, `typed-sqs-window`, `mcq-ordering-key-choice`, `est-ordered-backlog`, `mcq-dlq-quiet`, `est-dlq-lifetime`, `typed-sb-max-delivery`, `est-retention-gap`. Placed in the lesson (stay in `practice:`): `mcq-which-shape`, `mcq-ack-before-work`, `est-visibility-timeout`, `mcq-exactly-once-claim`, `mcq-which-key`, `mcq-consumers-added`, `est-poison-holds-group`, `mcq-reject-or-drop` (eight).

**There is no write lab in this ladder.** The ordering lab (`write-stock-in-order`, section 7.7) is designed and its key mechanic tried, but its scenery isn't built; content/README.md asks for "a fill-in exercise, and a write exercise". Section 12, question 3.

**Practised before proven:**

| Skill | Practised in | Proven in |
| --- | --- | --- |
| queues-and-streams | items; the explain | explain |
| delivery-guarantees | worked example steps 2 to 4; four items | build `crash-picked-up`; debug's ack-wait fault |
| idempotency | worked example steps 4 to 6; five items | build `resend-stored-once`, `resent-later-paid-once`; debug's key fault |
| ordering | worked example step 7; three items | explain; review lab if 7.7 is built |
| dead-letters | fill-in; three items | build `unreadable-set-aside` |
| backpressure | fill-in; three items | build and debug `backlog-bounded-not-lost` |

### 7.7 `write-stock-in-order` (write lab, 30 minutes; designed, mechanic tried), skill `ordering`

Stock updates (`stock.<product>`, absolute counts) applied by three workers end with wrong counts. The learner keeps per-product order with all three busy: a mapping in `mq`'s `/etc/nats/nats.conf` (`mappings { "stock.*": "stock.{{partition(3,1)}}.{{wildcard(1)}}" }`), a reload, a stream on `stock.*.*`, a consumer per partition, each worker's own file naming its consumer. **Tried** on 2.10.7: the same product always landed on the same partition (`prices.0.kettle 2`). Checks: `final-counts-right` (30 updates over 6 products), `still-parallel` (done within half the one-at-a-time time, refusing one consumer or max ack pending 1), `mapping-saved`. Needs `ACTION=stock` and a `/stock` endpoint at the bank (about 25 lines). Not built.

## 8. Proofs

### 8.1 Build: `build-refunds-pipeline` (systemd lab, 50 minutes), skills `delivery-guarantees`, `idempotency`, `dead-letters`, `backpressure`. **Whole contract run.**

**Story.** Refunds, not orders (another story than the practice): two tills, a broker `mq`, two workers `ref1` and `ref2` running the shop's worker with `ACTION=refund` (`/etc/shop/worker.conf`, shared), and the bank. Nothing is set up on the broker. The prompt (what must be true, never the commands):

> The shop is moving refunds onto the broker. Set it up so that:
>
> 1. Refunds are kept on `mq` in a stream called `REFUNDS`, on the subjects `refunds.>`, on disk, and each is removed once a worker has finished it. The workers take them through a consumer called `refund` (they already look for it).
> 2. A till that hears nothing back resends the refund with the same message id, sometimes up to a minute later: that resend must be stored once.
> 3. A till sometimes sends a refund again much later, as a new message. The customer must still be paid once, whichever worker takes each copy.
> 4. If a worker dies in the middle of a refund, the refund is taken up again within 10 seconds (a refund and its receipt take about 2 seconds) and paid once.
> 5. A refund no worker can read is tried at most 4 times. Then the broker gives up on it, and the notice that it gave up, with the refund's number, is kept on disk where the office can read it. The refunds after it keep flowing.
> 6. At most 200 refunds wait at once. When that many are waiting, the till is refused, so it can tell the customer; a refund already waiting is never thrown away to make room.
> 7. Everything lasts a restart of the lab. Don't change the shop's programs or the workers' units.
>
> The lab's times are scaled: a real till resends for a few minutes, and a real refund's work takes up to a minute.

**Checks** (prototype `build/checks.yaml`; descriptions state end states):

| Id | What it does | Shortcut it refuses |
| --- | --- | --- |
| `left-alone` | `netlab intact` (programs, units, topology sealed); both workers enabled, active, no drop-ins | editing the worker; stopping a worker so the other never races it |
| `resend-stored-once` | the stream's duplicate window ≥ 60 s (read from `nats stream info -j`); a fresh refund published twice with one id: the second answer is `Duplicate: true` | a short window (20 s passes the behaviour, fails the read: the behaviour can't wait a minute in CI) |
| `resent-later-paid-once` | two rounds: one refund id published as two messages with different message ids; both handled (two `receipt sent` lines); the bank has one line | key `none`, `delivery` or `message` |
| `crash-picked-up` | publishes; waits for a worker's `refund ID` line; `systemctl kill -s KILL` that worker; another `refund ID` line within 13 s; one bank line | an ack wait of an hour; `max deliver 1` |
| `unreadable-set-aside` | publishes a refund whose amount isn't a number, then a good one; the good one is paid within 15 s; some stream holds a `MAX_DELIVERIES` advisory for `REFUNDS`/`refund` whose `stream_seq` is the bad one's, and that stream is `file` storage; the workers' journal shows 1 to 4 tries | unlimited tries; no stream for the notices; a stream in memory (a restart loses it) |
| `backlog-bounded-not-lost` | stops both workers (restarted in an `EXIT` trap), publishes 211 drill refunds (the worker acknowledges a drill without paying, so they drain in a second): at most 200 waiting, at least one refused, the first one still there (`nats stream get REFUNDS SEQ`) | `discard old`; no limit |

**Wrong fixes** (`build/wrong/`, each the solution with one change): `short-window` (20 s), `no-key`, `key-message`, `tries-forever`, `no-dead-stream`, `dead-in-memory`, `discard-old`, `unbounded`, `ack-wait-hour`. Nine.

**Contract (`captured/contract-build-1.txt`): holds.** Pristine fails five checks; the solution passes, and again after `docker restart`; every wrong fix fails the check in the table's row for it (`ack-wait-hour` also fails `unreadable-set-aside`, since the killed worker's refund is held for the hour). **703 s** of wall time beside the debug's contract on a loaded machine; a run of the checks took 39 to 70 s. Trims toward five minutes: drop `key-message` (`no-key` covers it) and `dead-in-memory` (publish a poison refund before the restart trial instead), and one round in `resent-later-paid-once`: about 4.5 minutes, estimated.

**Attacks considered and not checked:** a learner with `sudo` could append to the bank's ledger, or publish a fake advisory to their own stream; both cost more than the work, as in the 2026-12-12 decisions. A memory-storage `REFUNDS` stream would pass every behaviour check and lose waiting refunds at a restart: the restart trial doesn't catch it (the stream is empty then), so **add** `on-disk` (`config.storage == "file"` for `REFUNDS`) and `wrong/refunds-in-memory.sh`; not run.

### 8.2 Debug: `debug-charged-twice-at-lunch` (systemd lab, 45 minutes), skills `delivery-guarantees`, `idempotency`, `backpressure`. **Whole contract run.**

**Prompt** (purpose, symptoms, count; never what or where):

> The shop's payments, set up by a colleague who has left. Every part is described, broken or not; `netlab show` lists the machines.
>
> - **Checkout** on `shop` publishes each order to the broker on `orders.new`, with the order's id as its message id.
> - **The broker**, NATS with JetStream on `mq` (`nats@mq`), keeps orders in the stream `ORDERS`; the workers share the consumer `charge`. `on mq nats stream info ORDERS` and `on mq nats consumer info ORDERS charge` show their settings.
> - **Three payments workers**, `pay1` to `pay3` (`shop-worker@pay1` …), each take one order at a time, ask the bank to charge it, send the receipt (about 2 seconds in all), and then acknowledge it. Their settings are in `/etc/shop/worker.conf`, read when a worker starts; `journalctl -u 'shop-worker@*' -f` shows what they do.
> - **The bank** (`shop-bank@bank`) charges cards and recognises a repeated idempotency key. `ledger` shows every charge it made.
>
> What the support team has heard: some customers are charged twice for one order, more of them at lunchtime; many customers get two receipts; and after last Friday's lunchtime rush, a few customers' orders were never charged, and nobody was told.
>
> There are three faults. Rules: keep three workers; never let more than 100 orders wait at once; an order whose worker dies must still be charged; don't change the shop's programs or the workers' units. Every fix must last a restart of the lab. Then run the checks: one of them stops the workers for a few seconds to fill the queue.

**The faults** (`debug/story.sh`, first boot; `debug/machines/pay3/shop/worker.conf`):

1. Consumer `charge` has an ack wait of **1 s** against 2 s of work: every order is offered again while it's being handled (two receipts; a second charge when the other worker's key differs). Evidence: `delivery 2` lines a second after `delivery 1`, `Ack Wait: 1.00s`.
2. **pay3 has its own `/etc/shop/worker.conf`** with `IDEMPOTENCY_KEY=delivery`; the shared file says `order`. Evidence: the ledger's `key=charge-17` lines beside `key=A2`; the worker's start line names its key.
3. Stream ORDERS: `--max-msgs 100 --discard old`: at a rush, the oldest waiting orders are deleted. Evidence: `Discard Policy: Old`; the stream's first sequence jumps.

**Checks** (prototype `debug/checks.yaml`):

| Id | End state | Fails on |
| --- | --- | --- |
| `left-alone` | programs, units, topology unchanged; three workers enabled and active; no drop-ins | stopping pay3; editing the worker |
| `one-charge-one-receipt` | six fresh orders: each charged once and its receipt sent once | fault 1 |
| `resent-order-not-charged` | three rounds of one order sent as two messages: one charge | fault 2 (when pay3 takes one copy; three rounds make that likely) and key `message` |
| `crash-picked-up` | a worker killed mid-order: another takes it within 13 s, one charge | ack wait raised to an hour; `max deliver 1` |
| `backlog-bounded-not-lost` | workers stopped (trap restarts them); 111 drills: ≤ 100 waiting, ≥ 1 refused, the first still there | fault 3; the limit removed |

**Wrong fixes** (`debug/wrong/`): `ack-wait-hour`, `deliver-once`, `key-message`, `pay3-stopped`, `unbounded`, `old-left` (faults 1 and 2 fixed), `shared-file-only` (the shared file edited; pay3's own copy still wins), `worker-edited`. Eight; to trim first, drop `old-left` (`unbounded` covers the same check).

**Contract (`captured/contract-debug-2.txt`; run 1, before a check was fixed, is `-1.txt`): holds.** Pristine fails `one-charge-one-receipt` ("receipt was sent 2 times"), `resent-order-not-charged` ("charged 3 times") and the backlog check ("never refused"); the solution passes, and again after `docker restart` (checks 34 s each time); every wrong fix fails its row's check (`unbounded`: "111 orders were waiting"; `worker-edited`: "changed: /usr/local/bin/shop-worker"). **495 s** of wall time. Trims: drop `old-left` and `pay3-stopped`, and three orders instead of six: about 4.5 minutes, estimated.

**A determinism gap.** `resent-order-not-charged` catches fault 2 only when pay3 takes a copy; it did in every run, but that isn't guaranteed. The builder sends rounds until the journal shows every worker has handled one, up to six.

### 8.3 Explain

**Prompt.** "The shop's architect asks you to move order payments from a direct call to the card network onto a queue. Explain, in your own words: what the queue gains and what it costs; when a worker should acknowledge a message and what each choice risks; why no queue can promise to deliver each order exactly once, and how you would still make sure no customer is charged twice (which key, checked where, kept how long, and what the queue's own deduplication window does and doesn't catch); what happens to order when you add workers and how you would keep it where it matters; what happens to a message that can never be processed; and what the queue should do when the workers can't keep up. Name each idea's service on two clouds."

**Rubric:**

| Id | Required | Description |
| --- | --- | --- |
| `why-queue` | yes | the two sides fail separately and a rush is smoothed; the cost is a new component, latency, and duplicates or reordering to design for; queue against stream against pub/sub in a sentence |
| `ack-and-guarantees` | yes | ack after the work (at-least-once), before it loses work (at-most-once); a timeout longer than the work and short enough to notice a crash |
| `exactly-once` | yes | the acknowledgement can be lost, so the broker can't know whether the work happened; effectively once = at-least-once + an idempotency key from the business, checked atomically where the side effect happens, kept longer than any repeat can arrive; a dedup window catches resends only within it |
| `order-poison-backlog` | yes | more consumers or a redelivery break order; an ordering key keeps it per key at one in flight; poison → maximum deliveries → DLQ with an alarm and redrive; a bounded queue that refuses new work, never one that drops or lets retention expire it |
| `two-clouds` | no | the right names: SQS (FIFO with message groups and a 5-minute dedup window, redrive to a DLQ), Service Bus (duplicate detection, sessions, `MaxDeliveryCount`), Pub/Sub (ordering keys, dead-letter topics, exactly-once within a region), Kinesis or Event Hubs for a stream |

## 9. Review pool

Two or more per skill, mostly produced answers.

- queues-and-streams: `mcq-which-shape`, and two review-only items to add: `mcq-stream-or-queue-cloud` (Kinesis or SQS for orders each charged once, never replayed? SQS) and `mcq-fanout-service` (tell payments, the warehouse and email about each order on Azure? a Service Bus topic with three subscriptions).
- delivery-guarantees: `mcq-timeout-too-short`, `est-visibility-timeout`, `est-worst-repeats` (review-only), `typed-two-generals`.
- idempotency: `est-key-store`, `est-window-from-resends`, `mcq-window-miss` (review-only), `typed-sqs-window` (review-only).
- ordering: `est-key-throughput`, `mcq-redelivery-reorders`, `est-ordered-backlog` (review-only), `mcq-ordering-key-choice` (review-only).
- dead-letters: `est-poison-holds-group`, `est-dlq-lifetime` (review-only), `mcq-dlq-quiet` (review-only), `typed-sb-max-delivery` (review-only).
- backpressure: `est-backlog-at-lunch`, `est-drain-time`, `est-retention-gap` (review-only).
- `review_labs`: `debug-charged-twice-at-lunch` is 45 minutes, too long; `fill-email-dead-letters` (about 15 once the learner has done it). If 7.7 is built, it's the second.

## 10. Platform work needed first

### 10.1 What this topic asks of `lab-base-ds`

One more `RUN` and a few files on the base (`prototypes/base/Dockerfile`):

| What | Package and version | Licence | Disk | Memory running | Boot |
| --- | --- | --- | --- | --- | --- |
| NATS server | `nats-server` 2.10.7-1ubuntu0.3, Ubuntu 24.04's archive (universe) | Apache-2.0 (the package's `copyright`) | 12.9 MB installed (13 MB binary) | **16 to 18 MB** RSS idle with three streams (`ps`, `docker stats`: the whole container 15.8 MiB) | starts in well under a second; the unit's `ExecStartPost` waits for port 4222 |
| NATS CLI | `nats` 0.5.2, **pinned download** from GitHub releases, SHA-256 `9dddf920…bcff2` (fact 25) | Apache-2.0 (confirm in the zip) | 27 MB | runs per command | |
| `unzip`, `curl`, `ca-certificates` | archive | | at build only (`unzip` purged) | | |

The layer is **45 MB**; the image 721 MB as Docker reports it, against the network base's 659. A six-machine lab (broker, bank, three workers, shop) booted to `running` and served its first order within about 3 s.

**Units and helpers:** `nats@.service` (through `lab-enter`, store `/var/lib/nats-lab/%i`, settings the machine's own `/etc/nats/nats.conf`, `ExecReload` = HUP, `ExecStartPost` waits for the port), `shop-worker@.service` (`Restart=always`, `RestartSec=1`; it is what a check kills), `shop-bank@.service`, `/usr/local/bin/shop-worker`, `shop-bank`, `ledger`, an empty `/etc/nats` and `/etc/shop` on the lab machine (a machine's own folder is laid over one that must exist), and `checklib-msg.sh` (`js`, `newid`, `publish`, `charges`, `cursor`, `since`, `wait_until`, `stream_json`, `consumer_json`). The worker and the bank are sealed scenery in standard-library Python (the archive has no NATS client for Python).

**Changes for the base's builder:** the bank answers in 0 to 1.2 s by a hash of the order id (7.1 step 7); `ACTION=stock` if 7.7 is built; scenery in the base, topology and story in each lab.

**Kernel and runner needs:** nothing new: no `tc`, no module. **Nothing here has run on a GitHub runner.** The tightest wait is the crash check's 13 s (ack wait 6 s plus a 2-s job); ask for the debug lab in the module's CI spike.

### 10.2 Why NATS (tried against RabbitMQ; Valkey streams considered)

| | NATS JetStream | RabbitMQ |
| --- | --- | --- |
| Archive, licence | server 2.10.7, Apache-2.0; CLI is one pinned download | 3.12.1 with `rabbitmqadmin` and `amqp-tools`, MPL-2.0 |
| Layer, memory idle, start | 45 MB; 16 to 18 MB; under a second | 105 MB (Erlang); **146 MB** (`beam.smp`); **7 s** |
| Deduplication window | **built in**, prints `Duplicate: true`, and expires (tried) | none without a plugin outside the archive |
| Poison → dead letters | `max deliver` + an advisory kept in a stream (tried); the message stays | **built in**: quorum `delivery-limit` + dead-letter exchange; dead-lettered after the 4th delivery with a limit of 3 (tried) |
| Bounded, refuse new | `--discard new`: "maximum messages exceeded" (tried) | `overflow reject-publish`: "rejected … Check queue limits" (tried) |

**Choice: NATS.** The topic's headline is "exactly-once is a myth; keys and deduplication windows fix it", and only NATS lets the learner watch a broker's window catch a resend and then, after it closes, miss one. It is also an eighth of RabbitMQ's memory and starts at once, which matters at four labs to a runner. The cost: its dead letters differ from the clouds' (it announces, they move), which the lesson says, and one pinned download. RabbitMQ is the choice if the critic ranks dead-lettering above deduplication: its quorum queues match SQS, Service Bus and Pub/Sub closely and the rest of this brief carries over. Valkey streams (already in the base, BSD-3) were not tried: every idea but ordering would live in our scenery's code, not the broker.

### 10.3 App and validator

- Two new figures, `delivery-timeline` (drawing) and `backlog-to-try` (with `backlog.ts` and tests), built in `web/src/figures/` before the lesson names them.
- Nothing else: estimates, variants and typed items exist. A `typed` item with `case: sensitive` (`Nats-Msg-Id`) exists in ADR-0027.

## 11. Cost and time

- **Money:** none. No cloud account is touched.
- **Learner minutes** (estimates, not timed by a person working from the prompts): lesson 32, copied reading 5, 19 quick items 29, worked example 30, fill-in 20, build 50, debug 45, explain 20: **231**. With 7.7 built, 261.
- **What was timed (machine times):** the debug's checks take 28 to 34 s a run; the build's about 40 to 65 s. A learner's own waiting in the debug: each order takes about 2 s; the crash experiment about 10 s.
- **CI container time, measured:** debug **495 s with eight**; build **703 s with nine wrong fixes** (both on a machine other designers were loading). Worked example and fill-in about 2 minutes each (estimates). About 24 (about 13 after the trims in section 8) minutes for the topic.
- **Image:** 721 MB as Docker reports it for the base this topic needs (45 MB over the network base); each lab adds kilobytes.

## 12. Open questions, each with a recommendation

1. **NATS or RabbitMQ** (10.2). **Recommendation:** NATS, for the window the learner watches expire, and its size and start. RabbitMQ if dead-lettering ranks first; the window then lives only in the lesson.
2. **A check that stops scenery.** `backlog-bounded-not-lost` stops the workers for seconds and restarts them in an `EXIT` trap, a new exception to "checks only read" of the standing of a cut link (ADR-0018, third amendment). **Recommendation:** accept it, with the trap and the drills (acknowledged without acting, so the backlog drains in a second); reading `discard` and `max_msgs` alone is a weaker proof.
3. **No write lab yet.** **Recommendation:** build `write-stock-in-order` (7.7), the only lab where ordering is done rather than watched; its mapping was tried. Until then ordering is proven by items and the explain only.
4. **The build is close to the practice** (the 2026-12-07 audit's concern). **Recommendation:** keep it: it asks for every piece from needs, in another story with other numbers, and no practice lab creates a stream or consumer from nothing. The writer checks no practice prompt holds a sentence the build needs.
5. **Topic 62.** Retries, backoff and load shedding are 62's; this topic takes "the till resends for so long" as given and stops at "the producer is refused". `est-window-from-resends` adds a backoff's waits, which 62 also does. **Recommendation:** keep it as a sum over given numbers; tell 62.
6. **Topics 52 and 64.** 52 shows an unbounded queue; this topic bounds it. **Recommendation:** 52 owns the curve, this topic the broker's bound and backlog sums; neither names Little's law (64's).
7. **Topic 59.** **Recommendation:** 59 owns partition key and hot keys; this topic defines "ordering key" with the clouds' names and points back.
8. **Module 14** (`csa.int.queues`, `csa.int.patterns`, Checkpoint 14's poison message and duplicates). **Recommendation:** this topic is the theory on a local broker; Module 14 builds on real clouds, adds the outbox pattern, and repeats only names.
9. **The GitHub story** may be a neighbour's too (its failover). **Recommendation:** keep it here for its queue half; the Exchange story is the spare.
10. **"Broker"** is the finance track's term. **Recommendation:** `message broker` here; the critic rules on a bare "broker" in cloud lessons showing the finance definition.
11. **Checkpoint 5** (a retry storm, a hot partition, a single point of failure). This topic must say, in a sentence each: a failing consumer sends its messages round again, so a queue is where a retry storm piles up (the backlog sum shows it); one broker without replicas is a single point of failure (real ones run three or more nodes, topics 56 and 57; the labs' single broker is a simplification the first prompt states); an ordering key with one busy value is a hot partition.

## Not verified

- **No lab ran under the real `tools/labcheck.py`**, only under `contract.py`, which copies it (pristine, solution, `docker restart`, each wrong fix). Nothing ran on a GitHub runner.
- **Run as labs:** the debug and the build, whole. **Mechanics tried, labs not built:** the worked example (its steps 2 to 6 rest on the debug's and build's runs and the 2.10.7 trials; step 7's ordering is not tried), the fill-in, the write lab (only its subject mapping). Not tried at all: `max-pending 1` restoring order; RabbitMQ's redelivery after a consumer is killed (my attempt printed nothing and I removed the container without retrying); Valkey streams.
- **No lab was timed by a person working from its prompt.** Learner minutes are estimates.
- **Facts not confirmed as text:** Event Grid's default attempt count; Kinesis's default retention of 24 hours (the page's minimum is 24 hours); natscli's licence file in the zip; the Competing Consumers page's licence; the 2.10.7 docs (the pages read are 2.15's; each behaviour cited was tried on 2.10.7).
- **Multiple-choice lengths were not measured.** Every choice above is an idea, not final text.
- **The estimates** were worked by hand; none has been through `make_variant.py` or the validator.
- **Glossary collisions** were checked for the words searched (queue, message, idempotency, dead, backpressure, delivery, consumer, producer, broker, offset, stream, acknowledgement, visibility, deduplication, poison, publish, event, retry, order, lag, duplicate) in `content/topics/*/glossary.yaml` only, not in the other briefs' proposed terms.
