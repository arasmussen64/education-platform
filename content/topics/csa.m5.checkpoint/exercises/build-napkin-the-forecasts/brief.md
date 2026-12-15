# Skyline: the forecast API on a napkin

Skyline sells a weather forecast API to the makers of phone apps. A phone asks for the forecast where it is; a content delivery network (CDN) in front of Skyline answers from its cache when it can, and sends the rest to Skyline's API servers.

What the team knows:

- Skyline's customers' apps are installed on 5,000,000 phones. On an ordinary day, 2,000,000 of them ask for a forecast, 12 times a day each.
- Mornings are busiest. Nobody has a figure; the team thinks the busiest hour brings between 2 and 3 times an average hour.
- The CDN's dashboard says it answers 90% of requests from its cache. The rest reach the API servers.
- A forecast is 8 KB.
- A load test found one API server answers 30 requests a second before it falls behind (each forecast is worked out fresh). The team keeps servers at most 75% busy in the busiest hour.
- The API servers run in 3 zones, the same number in each, and must carry the busiest hour with any one zone lost.
- The prices are in `~/prices.md`.

Questions (an `answer` line each, on `~/sheet.est`):

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many requests a second reach the CDN in the busiest hour? | `edge-peak` | requests/s |
| How many of those reach the API servers? | `origin-peak` | requests/s |
| How many API servers in each zone? | `per-zone` | server/zone |
| How much bandwidth does the CDN send phones in the busiest hour? | `peak-bandwidth` | Mbit/s |
| What is a month's bill: the CDN's requests, its data out, and the servers? | `monthly-cost` | $/month |
