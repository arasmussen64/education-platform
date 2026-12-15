# One sheet that answers the questions. cat > FILE <<'SHEET' writes the
# lines that follow, up to SHEET, into FILE; in the lab you type them into
# the sheet with nano ~/sheet.est.
cat > ~/sheet.est <<'SHEET'
# Pagewell: next year on a napkin. Every line is yours.
#
# 1. What the brief and the price sheet state, one given line each, in its
#    own units. Where the price sheet's word for a thing differs from the
#    brief's, write the brief's word.
# 2. What you had to choose, one assume line, with your reason.
# 3. The busiest hour's requests: a day's requests, the average second, the
#    busiest hour's.
# 4. Servers: what one may carry, how many the busiest hour needs, the zones
#    left when one is lost, each zone rounded up, then the whole fleet.
# 5. The catalogue at the end of the contract, copies included.
# 6. The downloads' bandwidth in the busiest hour.
# 7. The month's bill, a line each: storage, data out after the free part,
#    servers, and the total.
# 8. Six answer lines, one for each of the board's questions.


# What the brief states
given  active      150,000 members/day     people who open the app on an ordinary day
given  per_member  24 requests/member      each, in the course of a day
given  loans       9,000 titles/day        each downloaded once
given  size        10 MB/title
given  titles      250,000 titles          in the catalogue today
given  new         2,500 titles/month      added by the publishers
given  term        3 year                  the contract
given  copies      3 x
given  per_server  40 requests/s/server    the load test of one API server
given  limit       70 %                    no server busier than this
given  zones       3 zone
given  lost        1 zone                  any one zone lost
given  store_price 0.023 $/GB/month
given  free        100 GB/month            data out that costs nothing
given  out_price   0.08 $/GB
given  vm_price    0.08 $/h/server         the price sheet calls a server a VM

# What I had to choose
assume peak        3 x                     the web team says two to four times

# Load and servers
calc   req_day     3,600,000 requests/day   = active * per_member
calc   req_avg     41.67 requests/s         = req_day / 86400
calc   req_peak    125 requests/s           = req_avg * peak
calc   usable      28 requests/s/server     = per_server * limit / 100
calc   need        4.464 server             = req_peak / usable
calc   left        2 zone                   = zones - lost
calc   per_zone    3 server/zone            = ceil(need / left)
calc   servers     9 server                 = per_zone * zones

# Storage at the end of the contract
calc   added       90,000 titles            = new * term * 12
calc   titles_end  340,000 titles           = titles + added
calc   stored      10,200 GB                = titles_end * size * copies / 1000

# Bandwidth in the busiest hour
calc   peak_out    25 Mbit/s                = loans / 86400 * peak * size * 8

# The month's bill
calc   store_cost  234.6 $/month            = stored * store_price
calc   out_month   2,737.5 GB/month         = loans * size * 730 / 24 / 1000
calc   billed_out  2,637.5 GB/month         = out_month - free
calc   out_cost    211 $/month              = billed_out * out_price
calc   vm_cost     525.6 $/month            = servers * vm_price * 730
calc   total       971.2 $/month            = store_cost + out_cost + vm_cost

answer api-peak       req_peak
answer per-zone       per_zone
answer servers        servers
answer storage        stored
answer peak-bandwidth peak_out
answer monthly-cost   total
SHEET
sheet-check reads ~/sheet.est
sheet-check sums ~/sheet.est
