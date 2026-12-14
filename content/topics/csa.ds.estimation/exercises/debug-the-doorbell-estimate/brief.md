# Porchlight: the brief

Porchlight has sold 80,000 video doorbells. A doorbell uploads 12 clips a day, and a clip is 4 MB. Clips are kept for 30 days and then deleted, and 2 copies of every clip are stored. A quarter of all clips (25%) are ever watched, each of those once, which downloads the clip to the owner's phone. Uploads bunch up when people come home: the busiest hour is 3.6 times an average hour. The prices are in `~/prices.md`.

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many clips a second arrive in the busiest hour? | `upload-peak` | clips/s |
| How much storage do the kept clips take, copies included? | `storage` | TB |
| How much bandwidth do uploads need in the busiest hour? | `upload-bandwidth` | Mbit/s |
| What is the monthly bill for storage and for data out to phones? | `monthly-cost` | $/month |
