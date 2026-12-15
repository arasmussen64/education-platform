# Inkwell: uploads, and what they may promise

The schools want homework uploads to work **99.85% of the time, measured over a 30-day month**. An upload needs each of these, every time:

| Part | What it does | Availability |
| --- | --- | --- |
| DNS (`dns`) | finds `upload.inkwell.test` | 99.99% |
| Balancer (`lb`) | in front of the upload servers | 99.995% |
| Upload server (`app`) | one server, which receives the photo | 99.5% |
| Photo index (`meta`) | one database server, which records who handed in what | 99.9% |
| Photo check (`check`) | the image checking service, which looks at every photo before the upload is accepted | 99.0% |

The team may spend **up to 550 a month** (made-up money) on any of these:

| Name for your budget | What it is | Availability | A month |
| --- | --- | --- | --- |
| `app2` | A second upload server. The balancer sends each upload to either, and resends a failed one to the other at once, inside the same upload. | 99.5% | 200 |
| `meta2` | A standby photo index, which copies `meta` and takes over when it fails, leaving nobody served for a few seconds each time. It would switch about 12 times a year. | 99.9% | 150 |
| `queue` | A queue in place of the check: an upload is accepted into the queue, and photos are checked from it afterwards, so the check no longer stops an upload. The queue itself is then needed. | 99.95% | 180 |
| `lb-premium` | A premium balancer, in place of `lb` | 99.999% | 250 |

A drill on a copy of the photo index and its standby, set up as it would run, left `~/drill/probe.log`: 10 requests a second for 30 seconds, the active server hung 5 seconds in; each line is the seconds since the start, the status (`000` is no answer) and the milliseconds.
