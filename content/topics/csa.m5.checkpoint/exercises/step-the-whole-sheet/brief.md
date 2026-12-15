# Pagewell: next year on a napkin

Pagewell lends e-books for the fourteen libraries of a city region. A member borrows a title in the app, the app downloads the title's file, and the loan ends by itself after 21 days. The libraries' board meets on Friday and wants the numbers for next year.

What the team knows:

- 900,000 people hold a library card. On an ordinary day, 150,000 of them open the app.
- A member who opens the app makes 24 requests to Pagewell's API in the course of the day: searching, browsing, borrowing.
- Members borrow 9,000 titles a day, and each title borrowed is downloaded once. A title's file is 10 MB on average.
- Everything people do bunches into the evening. Nobody has measured it; the libraries' web team says the busiest hour carries between 2 and 4 times an average hour.
- The catalogue holds 250,000 titles today, and the publishers add 2,500 titles a month. Each title is stored as one file, kept in 3 copies. The libraries' contract with Pagewell runs for 3 years.
- A load test of one API server found it answers 40 requests a second before it falls behind. The team keeps every server at most 70% busy in the busiest hour.
- The API runs in 3 zones, with the same number of servers in each, and must carry the busiest hour with any one zone lost.
- The API's own answers are small: the data out that the bill counts is the files members download.
- The prices are in `~/prices.md`.

The board asks six questions. Answer each on your sheet, `~/sheet.est`, with an `answer` line of its name:

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many API requests a second in the busiest hour? | `api-peak` | requests/s |
| How many API servers in each zone? | `per-zone` | server/zone |
| How many API servers in all? | `servers` | server |
| How much storage will the catalogue take at the end of the contract, copies included? | `storage` | GB |
| How much bandwidth do the downloads need in the busiest hour? | `peak-bandwidth` | Mbit/s |
| What is a month's bill at the end of the contract: the catalogue's storage then, the downloads' data out at today's rate, and the API servers you sized? | `monthly-cost` | $/month |
