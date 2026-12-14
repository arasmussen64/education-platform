# The clinic's booking service

What a patient's booking needs, every part of it:

| Part | What it is | Up (from its sheet) |
| --- | --- | --- |
| lb | the balancer, HAProxy on the machine lb | 99.99% |
| app1 | a booking server, the one that takes bookings | 99.9% |
| app2 | a booking server, standing by | 99.9% |
| db | the managed database (not in this lab) | 99.99% |

- The balancer, a booking server and the database are all needed for a booking.
- The software's licence lets one booking server take bookings at a time, so app2 stands by and takes over when app1 can't answer.
- The team deploys once a day, and each deploy hangs the active server until the standby takes over: 365 switches a year.
- The clinic's contract with its patients' insurer says the service is up **99.97% of a year** (365 days).
