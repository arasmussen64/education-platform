# One sheet that answers the five questions. cat > FILE <<'SHEET' writes
# the lines that follow, up to SHEET, into FILE; in the lab you type them
# into the sheet with nano ~/sheet.est. The 300,000 installs answer no
# question, and the price sheet's messages are the brief's reports.
cat > ~/sheet.est <<'SHEET'
# What the brief states
given  bikes        12,000 bikes
given  rate         2 reports/bike/min
given  keep         2 year
given  copies       3 x
given  trips        45,000 trips/day
given  per_trip     40 requests/trip
given  response     50 KB/request
given  store_price  0.02 $/GB/month
given  msg_price    0.25 $/million/reports
given  egress_price 0.09 $/GB
# What I had to choose
assume report_size  250 B/report   the maker says a couple of hundred bytes
assume peak         3 x            rush hours run several times an average hour

calc reports_sec 400 reports/s = bikes * rate / 60
calc api_day 1,800,000 requests/day = trips * per_trip
calc api_avg 20.83 requests/s = api_day / 86400
calc api_peak 62.49 requests/s = api_avg * peak
calc ingest_bytes 100 KB/s = reports_sec * report_size / 1000
calc stored 6,307 GB = ingest_bytes * keep * 86400 * 365 / 1000 / 1000
calc stored_all 18,921 GB = stored * copies
calc peak_out 25 Mbit/s = api_peak * response * 8 / 1000
calc store_cost 378.4 $/month = stored_all * store_price
calc reports_month 1,051,200,000 reports/month = reports_sec * 3600 * 730
calc msg_cost 262.8 $/month = reports_month * msg_price / 1000000
calc egress_month 2,738 GB/month = api_day * response * 730 / 24 / 1000 / 1000
calc egress_cost 246.4 $/month = egress_month * egress_price
calc total 887.6 $/month = store_cost + msg_cost + egress_cost

answer ingest-rate    reports_sec
answer api-peak       api_peak
answer storage        stored_all
answer peak-bandwidth peak_out
answer monthly-cost   total
SHEET
sheet-check reads ~/sheet.est
sheet-check sums ~/sheet.est
