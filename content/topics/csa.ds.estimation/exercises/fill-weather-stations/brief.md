# Weather stations: the brief

A weather service runs 4,000 stations. Each station sends 1 reading a minute, day and night, and a reading is 120 bytes. Readings are kept for 5 years, and 3 copies of everything are stored.

The service asks two questions:

| Question | Its name on the sheet | In |
| --- | --- | --- |
| How many readings a second arrive? | `ingest-rate` | readings/s |
| How much storage do five years of readings take, copies included? | `storage` | GB |
