# fails: per-zone
# No server out for a deploy: only the zone lost is planned for, N+1 by zone.
# At these numbers it gives the same 7, and is still not worked from the
# numbers that bear on the question.
cat > ~/plan.est <<'SHEET'
given peak       2,600 requests/s
given per_server 210 requests/s/server   the team's load test of one server
given limit      65 %
given zones      4 zone
given lost       1 zone
given least      3 server/zone           never fewer, so a deploy can take one out
calc usable      136.5 requests/s/server = per_server * limit / 100
calc need        19.05 server            = peak / usable
calc left        3 zone                  = zones - lost
calc for_loss    7 server/zone           = ceil(need / left)
calc per_zone    7 server/zone           = max(for_loss, least)
calc servers     28 server               = per_zone * zones
answer per-zone per_zone
answer servers  servers
SHEET
