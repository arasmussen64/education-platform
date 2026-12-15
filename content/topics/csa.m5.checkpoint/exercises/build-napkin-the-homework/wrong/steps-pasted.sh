# fails: per-zone
# The steps' sheet with Inkwell's numbers: each zone sized by ceil alone,
# without the floor of three servers a zone.
cat > ~/sheet.est <<'SHEET'
# Inkwell: the homework photos on a napkin.
given  photos      40,000 photos/day
given  size        1 MB/photo              after the app shrinks it
given  keep        1 year
given  copies      2 x
given  per_server  3 photos/s/server       the load test
given  limit       60 %
given  zones       2 zone
given  lost        1 zone                  either zone lost
given  least       3 server/zone           never fewer in a zone
given  store_price 0.02 $/GB/month
given  check_price 0.2 $/thousand/photos   the price sheet's images are our photos
given  vm_price    0.06 $/h/server         a VM is an upload server
assume peak        4 x                     the schools say three to five times

calc   avg         0.463 photos/s          = photos / 86400
calc   up_peak     1.852 photos/s          = avg * peak
calc   usable      1.8 photos/s/server     = per_server * limit / 100
calc   need        1.029 server            = up_peak / usable
calc   left        1 zone                  = zones - lost
calc   for_loss    2 server/zone           = ceil(need / left)
calc   per_zone    2 server/zone           = for_loss
calc   servers     4 server                = per_zone * zones
calc   stored      29,200 GB               = photos * size * keep * 365 * copies / 1000
calc   peak_in     14.81 Mbit/s            = up_peak * size * 8
calc   store_cost  584 $/month             = stored * store_price
calc   checks      1,216,667 photos/month  = photos * 730 / 24
calc   check_cost  243.3 $/month           = checks * check_price / 1000
calc   vm_cost     175.2 $/month           = servers * vm_price * 730
calc   total       1,002.5 $/month           = store_cost + check_cost + vm_cost

answer upload-peak    up_peak
answer per-zone       per_zone
answer servers        servers
answer storage        stored
answer peak-bandwidth peak_in
answer monthly-cost   total
SHEET
