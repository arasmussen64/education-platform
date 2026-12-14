# Harbour Bikes: the brief

Harbour Bikes hires out 12,000 bikes. Every bike's lock sends 2 position reports a minute, day and night, ridden or not. Nobody has measured a report yet; the lock's maker says "a couple of hundred bytes", which the team reads as somewhere from 150 to 300 bytes. The city's contract says reports are kept for 2 years, and the team keeps 3 copies of everything it stores. The app has been installed by 300,000 people. On an ordinary day riders make 45,000 trips, and the app makes 40 requests to the API in the course of a trip; a response is 50 KB. Trips bunch up in the two rush hours: the team has no figures, only that the busiest hour is between 2 and 5 times an average hour. The prices are in `~/prices.md`.

The review board asks five questions:

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many reports a second must the ingest take? | `ingest-rate` | reports/s |
| How many API requests a second in the busiest hour? | `api-peak` | requests/s |
| How much storage do two years of reports take, copies included? | `storage` | GB |
| How much bandwidth do the API's responses need in the busiest hour? | `peak-bandwidth` | Mbit/s |
| What is the monthly bill once two years of reports are stored: storage, the ingest queue and the API's data out? | `monthly-cost` | $/month |
