# Inkwell: the homework photos on a napkin

Inkwell lets pupils at 60 schools hand homework in as photos taken on a phone. The app shrinks each photo before it uploads it, and an upload server checks and files it.

What the team knows:

- 52,000 pupils have an Inkwell account. Between them they upload 40,000 photos a day.
- A photo is 1 MB after the app has shrunk it.
- Uploads bunch up after school. The schools say the busiest hour brings between 3 and 5 times an average hour's uploads.
- Every photo is kept for 1 year, in 2 copies, then deleted.
- A load test found one upload server files 3 photos a second before it falls behind (it checks every photo). The team keeps each server at most 60% busy in the busiest hour.
- The upload servers run in 2 zones, the same number in each, never fewer than 3 in a zone, so one can be patched while two serve, and must carry the busiest hour with either zone lost.
- Uploads into the cloud cost nothing; the bill counts storage, the photo checks and the servers.
- The prices are in `~/prices.md`.

Questions (an `answer` line each, on `~/sheet.est`):

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many uploads a second in the busiest hour? | `upload-peak` | photos/s |
| How many upload servers in each zone? | `per-zone` | server/zone |
| How many upload servers in all? | `servers` | server |
| How much storage does a full year of photos take, copies included? | `storage` | GB |
| How much bandwidth do the uploads need in the busiest hour? | `peak-bandwidth` | Mbit/s |
| What is a month's bill once a full year is stored: storage, the photo checks and the servers? | `monthly-cost` | $/month |
