# One sheet that answers the three questions. cat > FILE <<'SHEET' writes
# the lines that follow, up to SHEET, into FILE; in the lab you type them
# into the sheet with nano ~/sheet.est. The brief gives the downloads
# twice, as a release day's and as an episode's: the bandwidth needs the
# day's (a rate), the month's data out the episode's (a count).
cat > ~/sheet.est <<'SHEET'
# What the brief states
given per_day      60,000 downloads/day
given per_episode  60,000 downloads/episode
given size         45 MB/download
given busy         4 x
given episodes     8 episodes/month
given price        0.09 $/GB

# The busiest hour of a release day
calc avg_rate   0.6944 downloads/s = per_day / 86400
calc peak_rate  2.778 downloads/s = avg_rate * busy
calc peak_bw    1,000 Mbit/s = peak_rate * size * 8

# A month of data out, and its bill
calc out_month  21,600 GB/month = per_episode * episodes * size / 1000
calc cost       1,944 $/month = out_month * price

answer peak-bandwidth peak_bw
answer data-out       out_month
answer monthly-cost   cost
SHEET
sheet-check reads ~/sheet.est
sheet-check sums ~/sheet.est
