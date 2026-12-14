# Fernway's plan. Each server may do 65% of 210, 136.5 a second; the peak
# needs 2,600 / 136.5 = 19.05 servers' worth. One more is out for a deploy,
# so 20.05, and with a zone lost the 3 zones left carry all of it: 6.68 a
# zone, rounded up to 7. The floor of 3 a zone doesn't bite here, but the
# plan says so with max( , ), so it would at a quieter hour. 7 in each of
# the 4 zones: 28.
# "cat > FILE <<'SHEET' ... SHEET" writes the lines between the two SHEETs
# into FILE; in the lab you type them with nano ~/plan.est.
cat > ~/plan.est <<'SHEET'
given peak       2,600 requests/s
given per_server 210 requests/s/server   the team's load test of one server
given limit      65 %
given zones      4 zone
given lost       1 zone
given deploy     1 server                one out for a deploy at the same time
given least      3 server/zone           never fewer, so a deploy can take one out
calc usable      136.5 requests/s/server = per_server * limit / 100
calc need        19.05 server            = peak / usable
calc with_deploy 20.05 server            = need + deploy
calc left        3 zone                  = zones - lost
calc for_loss    7 server/zone           = ceil(with_deploy / left)
calc per_zone    7 server/zone           = max(for_loss, least)
calc servers     28 server               = per_zone * zones
answer per-zone per_zone
answer servers  servers
SHEET
sheet-check reads ~/plan.est
sheet-check sums ~/plan.est
