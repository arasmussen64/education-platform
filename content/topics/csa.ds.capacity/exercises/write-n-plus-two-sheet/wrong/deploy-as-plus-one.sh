# fails: sums-follow
# The deploy's server added as a plain 1 in the sum, not as a line the brief
# states.
cat > ~/plan.est <<'SHEET'
given peak       2,600 requests/s
given per_server 210 requests/s/server   the team's load test of one server
given limit      65 %
given zones      4 zone
given lost       1 zone
given least      3 server/zone           never fewer, so a deploy can take one out
calc usable      136.5 requests/s/server = per_server * limit / 100
calc need        19.05 server            = peak / usable
calc with_deploy 20.05 server            = need + 1
calc left        3 zone                  = zones - lost
calc for_loss    7 server/zone           = ceil(with_deploy / left)
calc per_zone    7 server/zone           = max(for_loss, least)
calc servers     28 server               = per_zone * zones
answer per-zone per_zone
answer servers  servers
SHEET
