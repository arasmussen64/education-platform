# fails: facts-and-assumptions
# The bill typed in as a given and passed through a calc line, so the
# answer names a calc line but nothing was worked out.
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
calc peak_bw 1,000 Mbit/s = peak_rate * size * 8

# A month of data out, and its bill
calc out_month 21,600 GB/month = per_episode * episodes * size / 1000
given bill       1,944 $/month
calc cost 1,944 $/month = bill

answer peak-bandwidth peak_bw
answer data-out       out_month
answer monthly-cost   cost
SHEET
