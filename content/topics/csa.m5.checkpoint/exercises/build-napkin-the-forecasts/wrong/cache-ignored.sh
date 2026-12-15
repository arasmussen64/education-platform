# fails: per-zone
# Servers sized for every request, as if there were no cache.
cat > ~/sheet.est <<'SHEET'
# Skyline: the forecast API on a napkin.
given  active      2,000,000 phones/day
given  per_phone   12 requests/phone
given  hit         90 %                    answered by the CDN's cache
given  size        8 KB/request
given  per_server  30 requests/s/server 
given  limit       75 %
given  zones       3 zone
given  lost        1 zone
given  req_price   0.75 $/million/requests
given  out_price   0.06 $/GB
given  vm_price    0.1 $/h/server          a VM is an API server
assume peak        2.5 x                   the team thinks two to three times

calc   req_day     24,000,000 requests/day  = active * per_phone
calc   edge        694.4 requests/s         = req_day / 86400 * peak
calc   origin      69.44 requests/s         = edge * (100 - hit) / 100
calc   usable      22.5 requests/s/server    = per_server * limit / 100
calc   need        30.86 server             = edge / usable
calc   left        2 zone                   = zones - lost
calc   per_zone    16 server/zone            = ceil(need / left)
calc   servers     48 server                 = per_zone * zones
calc   peak_out    44.44 Mbit/s             = edge * size * 8 / 1000
calc   req_month   730,000,000 requests/month = req_day * 730 / 24
calc   req_cost    547.5 $/month            = req_month * req_price / 1000000
calc   out_month   5,840 GB/month           = req_month * size / 1000000
calc   out_cost    350.4 $/month            = out_month * out_price
calc   vm_cost     3,504 $/month              = servers * vm_price * 730
calc   total       4,402 $/month            = req_cost + out_cost + vm_cost

answer edge-peak      edge
answer origin-peak    origin
answer per-zone       per_zone
answer peak-bandwidth peak_out
answer monthly-cost   total
SHEET
