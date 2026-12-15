# The walkthrough's commands, in order. cat >> FILE <<'EOF' adds the lines
# that follow, up to EOF, to the end of FILE; sed -i 's|OLD|NEW|' FILE puts
# NEW in place of OLD in FILE. In the lab you can type the same lines into
# the sheet with nano ~/sheet.est instead.
cat ~/brief.md ~/prices.md
sheet-check --help
cat >> ~/sheet.est <<'EOF'
# What the brief states
given  active      80,000 people/day       not the 2,000,000 accounts
given  per_person  20 requests/people
given  watches     3 videos/people
given  size        30 MB/video
given  library     12,000 videos
given  new         300 videos/month
given  term        2 year
given  copies      2 x
given  per_server  50 requests/s/server
given  limit       70 %
given  zones       2 zone
given  lost        1 zone
given  store_price 0.02 $/GB/month
given  free        500 GB/month
given  out_price   0.05 $/GB
given  vm_price    0.09 $/h/server         the price sheet's VM is our server
EOF
sheet-check reads ~/sheet.est
cat >> ~/sheet.est <<'EOF'
# What I had to choose
assume peak        2.5 x                   suppers bring two to three times
calc   req_avg     18.52 requests/s        = active * per_person / 86400
calc   req_peak    46.3 requests/s         = req_avg * peak
answer api-peak    req_peak
EOF
sheet-check sums ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc   usable      35 requests/s/server    = per_server * limit / 100
calc   need        1.323 server            = req_peak / usable
calc   left        1 zone                  = zones - lost
calc   per_zone    1.323 server/zone       = ceil(need / left)
EOF
sheet-check sums ~/sheet.est
sed -i 's|^calc   per_zone .*|calc   per_zone    2 server/zone           = ceil(need / left)|' ~/sheet.est
sheet-check sums ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc   servers     4 server                = per_zone * zones
answer per-zone    per_zone
calc   videos_end  19,200 videos           = library + new * term * 12
calc   stored      1,152 GB                = videos_end * size * copies / 1000
answer storage     stored
calc   peak_video  1,667 Mbit/s            = active * watches / 86400 * peak * size * 8
answer peak-bandwidth peak_video
EOF
sheet-check sums ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc   store_cost  23.04 $/month           = stored * store_price
calc   out_month   219,000 GB/month        = active * watches * size * 730 / 24 / 1000
calc   out_cost    10,925 $/month          = (out_month - free) * out_price
calc   vm_cost     262.8 $/month           = servers * vm_price * 730
calc   total       11,211 $/month          = store_cost + out_cost + vm_cost
answer monthly-cost total
EOF
sheet-check reads ~/sheet.est
sheet-check sums ~/sheet.est
