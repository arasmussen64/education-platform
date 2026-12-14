# fails: per-zone
# No zone lost: the need and the deploy spread over all four zones.
cat > ~/plan.est <<'SHEET'
given peak       2,600 requests/s
given per_server 210 requests/s/server   the team's load test of one server
given limit      65 %
given zones      4 zone
given deploy     1 server                one out for a deploy at the same time
given least      3 server/zone           never fewer, so a deploy can take one out
calc usable      136.5 requests/s/server = per_server * limit / 100
calc need        19.05 server            = peak / usable
calc with_deploy 20.05 server            = need + deploy
calc for_loss    6 server/zone           = ceil(with_deploy / zones)
calc per_zone    6 server/zone           = max(for_loss, least)
calc servers     24 server               = per_zone * zones
answer per-zone per_zone
answer servers  servers
SHEET
