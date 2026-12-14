# The shop: the brief

The shop has 600,000 registered customers, and 90,000 of them visit on an ordinary day. A visit makes 25 requests to the shop's API, and a response is 300 KB, with its pictures. Visits bunch up in the evening: nobody has measured it, but the team thinks the busiest hour is between 3 and 5 times an average hour. Customers place 3,000 orders a day; an order is 2 KB, kept for 7 years, in 2 copies. The prices are in `~/prices.md`.

The board asks four questions:

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many API requests a second in the busiest hour? | `peak-requests` | requests/s |
| How much bandwidth do the API's responses need in the busiest hour? | `peak-bandwidth` | Mbit/s |
| How much storage do seven years of orders take, copies included? | `storage` | GB |
| What is the monthly bill once seven years of orders are stored: order storage, the API gateway and the API's data out? | `monthly-cost` | $/month |
