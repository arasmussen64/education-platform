# The ticket shop, a year on

To sell a ticket, the shop needs all of this at once:

| Part | What it is | Up (from its sheet) |
| --- | --- | --- |
| dns | the shop's DNS | 99.99% |
| lb | the load balancer | 99.99% |
| app | the one app server | 99.9% |
| db | the database | 99.95% |
| db2 | the database's standby | 99.95% |
| pay | the payment provider | 99.5% |

- **The database now has a standby, db2.** It takes over when db fails, about 4 times a year, and each switch leaves the shop unable to sell for a while. Last month's failover drill was watched with the probe (10 requests a second); its log is `~/drill/probe.log`.
- **The target:** the shop must be up 99.9% of a 30-day month.
- **The money:** the team may spend up to 400 a month on these, from this list. Each is bought once at most.

| To buy | What it is | Up | A month |
| --- | --- | --- | --- |
| pay2 | a second payment provider; the checkout can use either, and moves to the other at once | 99.5% | 150 |
| app2 | a second app server behind the balancer, which sends a request to the other at once if one fails | 99.9% | 200 |
| lb-premium | a better load balancer, in place of lb | 99.999% | 400 |

The money is made up for the exercise.
