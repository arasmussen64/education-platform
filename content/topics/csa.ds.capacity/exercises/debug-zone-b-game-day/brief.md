# The shop's fleet: the plan, and what to run

The shop's API, `shop.test`, runs in three zones, `a`, `b` and `c`, behind one balancer (`lb`). This season's busiest hour brings 140 orders a second. Every server is meant to be the same, with the settings `a1` has.

The policy: the fleet carries the peak with **any one zone lost**, and then no server is more than **70%** busy; every zone runs the same number of servers; no more servers than that needs.

The plan is `~/plan.est`. Questions it answers:

| Question | Unit |
| --- | --- |
| `per-zone`: servers to run in each zone | server/zone |
| `servers`: servers in the whole fleet | server |
