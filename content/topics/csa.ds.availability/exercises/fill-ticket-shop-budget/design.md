# The ticket shop, as it is

To sell a ticket, the shop needs every one of these, all at once:

| Part | What it is | Up (from its sheet) |
| --- | --- | --- |
| dns | the shop's DNS | 99.99% |
| lb | the load balancer | 99.99% |
| app | the one app server | 99.9% |
| db | the one database | 99.95% |
| pay | the payment provider | 99.5% |

Nothing has a standby or a second copy, and nothing can be done without. Downtime is counted over a 30-day month.
