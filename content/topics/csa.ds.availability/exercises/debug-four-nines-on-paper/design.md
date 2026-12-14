# The courier's parcel-tracking page

What the page needs to answer a customer:

| Part | What it is | Up (from its sheet) |
| --- | --- | --- |
| lb | the balancer, HAProxy on the machine lb | 99.99% |
| app1 | a tracking server, the one that answers | 99.9% |
| app2 | a tracking server, standing by | 99.9% |
| store | the parcel store, which both servers read (not in this lab) | 99.95% |

- The balancer, a tracking server and the parcel store are all needed for a page.
- app1 answers; app2 stands by and takes over when app1 can't answer.
- The page is deployed most days, and each deploy hangs the active server until the standby takes over: about 300 switches a year.
- The courier's contract with its shops says the page is up **99.93% of a year** (365 days).
