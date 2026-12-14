# The parcel tracker: next season's fleet

Couriers and customers look parcels up on the shop's tracker, `track.shop.test`. Today's busiest hour brings 100 lookups a second, and an answer is about 3 KB. The sales team expects 40% more at next year's peak season.

The tracker runs in three zones, `a`, `b` and `c`, behind one balancer (`lb`). Every server is the same as `a1` and is not to be changed. The policy for next season:

- the fleet carries next season's peak with **any one zone lost**, and then no server is more than **70%** busy;
- every zone runs the same number of servers;
- no more servers than that needs.

Questions (write each answer on your sheet, `~/plan.est`):

| Question | Unit |
| --- | --- |
| `per-zone`: servers to run in each zone | server/zone |
| `servers`: servers in the whole fleet | server |
| `in-flight`: lookups in progress at the balancer at next season's peak, if each takes as long as it does today at today's peak | requests |
