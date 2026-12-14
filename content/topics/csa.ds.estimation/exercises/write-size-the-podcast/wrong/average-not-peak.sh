# fails: peak-bandwidth
# The bandwidth of an average hour of a release day, not its busiest.
cat > ~/sheet.est <<'SHEET'
# What the brief states
given per_day      60,000 downloads/day
given per_episode  60,000 downloads/episode
given size         45 MB/download
given busy         4 x
given episodes     8 episodes/month
given price        0.09 $/GB

# The busiest hour of a release day
calc avg_rate 0.6944 downloads/s = per_day / 86400
calc peak_rate 2.778 downloads/s = avg_rate * busy
calc peak_bw 250 Mbit/s = avg_rate * size * 8

# A month of data out, and its bill
calc out_month 21,600 GB/month = per_episode * episodes * size / 1000
calc cost 1,944 $/month = out_month * price

answer peak-bandwidth peak_bw
answer data-out       out_month
answer monthly-cost   cost
SHEET
