# Fernway Radio: the stream fleet

Fernway streams radio to listeners' phones. At the evening peak, phones ask the stream servers for the next part of a stream 2,600 times a second. A load test of one stream server found it can answer 210 requests a second before it falls behind; the team plans to keep servers at most 65% busy at the peak.

The service runs in 4 zones. It must ride out one zone lost and, at the same moment, one more server out for a deploy (the team calls this N+2). Every zone runs the same number of servers, and never fewer than 3, so a deploy can always take one out.

Questions (write each answer on your sheet, `~/plan.est`):

| Question | Unit |
| --- | --- |
| `per-zone`: servers to run in each zone | server/zone |
| `servers`: servers in the whole fleet | server |
