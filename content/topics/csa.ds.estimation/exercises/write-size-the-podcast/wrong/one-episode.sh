# fails: data-out
# One episode's data out, where the question asks for a month's.
cat > ~/sheet.est <<'SHEET'
# What the brief states
given per_day      60,000 downloads/day
given per_episode  60,000 downloads/episode
given size         45 MB/download
given busy         4 x
given price        0.09 $/GB

# The busiest hour of a release day
calc avg_rate 0.6944 downloads/s = per_day / 86400
calc peak_rate 2.778 downloads/s = avg_rate * busy
calc peak_bw 1,000 Mbit/s = peak_rate * size * 8

# A month of data out, and its bill
calc out_month 2,700 GB/episode = per_episode * size / 1000
calc cost 243 $/episode = out_month * price

answer peak-bandwidth peak_bw
answer data-out       out_month
answer monthly-cost   cost
SHEET
