# The walkthrough's commands, in order. cat >> FILE <<'EOF' adds the lines
# that follow, up to EOF, to the end of FILE; sed -i 's|OLD|NEW|' FILE puts
# NEW in place of OLD in FILE. In the lab you can type the same lines into
# the sheet with nano ~/sheet.est instead.
cat ~/brief.md ~/prices.md
sheet-check --help
cat >> ~/sheet.est <<'EOF'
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
EOF
sheet-check reads ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc req_day 2,250,000 requests/day = visits * per_visit
calc req_avg 26.04 requests/s = req_day / 86400
EOF
sheet-check sums ~/sheet.est
cat >> ~/sheet.est <<'EOF'
# What I had to choose
assume peak 4 x the brief says between 3 and 5 times, so the middle
calc req_peak 104.2 requests/s = req_avg * peak
answer peak-requests req_peak
EOF
sheet-check sums ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc out_peak 31.25 Mbit/s = req_peak * response / 1000
EOF
sheet-check sums ~/sheet.est
sed -i 's|^calc out_peak .*|calc out_peak 250 Mbit/s = req_peak * response * 8 / 1000|' ~/sheet.est
sheet-check sums ~/sheet.est
echo 'answer peak-bandwidth out_peak' >> ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc orders_kept 30.66 GB = orders * order_size * keep * 365 * copies / 1000000
answer storage orders_kept
EOF
sheet-check sums ~/sheet.est
sed -i 's|25 requests/visit|25 requests/customer|' ~/sheet.est
sheet-check sums ~/sheet.est
sed -i 's|25 requests/customer|25 requests/visit|' ~/sheet.est
cat >> ~/sheet.est <<'EOF'
given gw_price 1 $/million/calls
calc req_month 68,437,500 requests/month = req_day * 730 / 24
calc gw_cost 68.44 $/month = req_month * gw_price / 1000000
EOF
sheet-check sums ~/sheet.est
sed -i 's|1 \$/million/calls|1 $/million/requests|' ~/sheet.est
sheet-check sums ~/sheet.est
cat >> ~/sheet.est <<'EOF'
calc store_cost 0.6132 $/month = orders_kept * store_price
calc out_month 20,531 GB/month = req_month * response / 1000000
calc out_cost 1,848 $/month = out_month * egress_price
calc total 1,917 $/month = store_cost + gw_cost + out_cost
answer monthly-cost total
EOF
sheet-check reads ~/sheet.est
sheet-check sums ~/sheet.est
