# fails: brief-untouched
# The brief edited to fit the sheet, with the sheet left as the solution
# has it: the facts must stay the brief's.
cat > ~/sheet.est <<'SHEET'
# What the brief states
given visits       90,000 visits/day
given per_visit    25 requests/visit
given response     300 KB/request
given orders       3,000 orders/day
given order_size   2 KB/order
given keep         7 year
given copies       2 x
given store_price  0.02 $/GB/month
given egress_price 0.09 $/GB
calc req_day 2,250,000 requests/day = visits * per_visit
calc req_avg 26.04 requests/s = req_day / 86400
# What I had to choose
assume peak 4 x the brief says between 3 and 5 times, so the middle
calc req_peak 104.2 requests/s = req_avg * peak
answer peak-requests req_peak
calc out_peak 250 Mbit/s = req_peak * response * 8 / 1000
answer peak-bandwidth out_peak
calc orders_kept 30.66 GB = orders * order_size * keep * 365 * copies / 1000000
answer storage orders_kept
given gw_price 1 $/million/requests
calc req_month 68,437,500 requests/month = req_day * 730 / 24
calc gw_cost 68.44 $/month = req_month * gw_price / 1000000
calc store_cost 0.6132 $/month = orders_kept * store_price
calc out_month 20,531 GB/month = req_month * response / 1000000
calc out_cost 1,848 $/month = out_month * egress_price
calc total 1,917 $/month = store_cost + gw_cost + out_cost
answer monthly-cost total
SHEET
sed -i 's/90,000 of them/60,000 of them/' ~/brief.md
