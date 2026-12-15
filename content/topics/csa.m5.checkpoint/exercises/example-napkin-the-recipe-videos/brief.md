# Larder: the recipe videos on a napkin

Larder is a recipe app with short cooking videos. Its investors meet next week and want next year on a napkin.

What the team knows:

- 2,000,000 people have a Larder account. On an ordinary day, 80,000 of them open the app.
- A person who opens the app makes 20 requests to Larder's API in the day, and watches 3 videos. A video is 30 MB.
- Suppers bunch the day up. Nobody has measured it; the team says the busiest hour brings between 2 and 3 times an average hour.
- The library holds 12,000 videos today and grows by 300 videos a month. Every video is kept in 2 copies, and the plan covers 2 years.
- A load test found one API server answers 50 requests a second before it falls behind. The team keeps every server at most 70% busy in the busiest hour.
- The API runs in 2 zones, the same number of servers in each, and must carry the busiest hour with either zone lost.
- The prices are in `~/prices.md`.

The investors ask five questions. Answer each on your sheet, `~/sheet.est`, with an `answer` line of its name:

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many API requests a second in the busiest hour? | `api-peak` | requests/s |
| How many API servers in each zone? | `per-zone` | server/zone |
| How much storage will the library take at the end of the plan, copies included? | `storage` | GB |
| How much bandwidth do the videos need in the busiest hour? | `peak-bandwidth` | Mbit/s |
| What is a month's bill at the end of the plan: the library's storage then, the videos' data out at today's rate, and the API servers? | `monthly-cost` | $/month |
