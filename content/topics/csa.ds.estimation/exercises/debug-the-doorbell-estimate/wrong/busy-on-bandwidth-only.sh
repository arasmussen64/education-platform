# fails: answers-follow
# The busiest hour used for the bandwidth, and the day's average still
# answering the question about the busiest hour's clips.
cat > ~/sheet.est <<'SHEET'
# Porchlight, sized for the review board
given doorbells 80,000 doorbells
given clips 12 clips/doorbell/day
given clip_size 4 MB/clip
given keep 30 days
given copies 2 x
given watched 25 %
given busy 3.6 x
given store_price 0.02 $/GB/month
given egress_price 0.09 $/GB

calc clips_day 960,000 clips/day = doorbells * clips
calc clips_sec 11.11 clips/s = clips_day / 86400
calc clips_peak 40 clips/s = clips_sec * busy
calc day_gb 3,840 GB/day = clips_day * clip_size / 1000
calc kept_gb 230,400 GB = day_gb * keep * copies
calc kept_tb 230.4 TB = kept_gb / 1000
calc up_peak 1,280 Mbit/s = clips_peak * clip_size * 8
calc store_cost 4,608 $/month = kept_gb * store_price
calc out_gb 29,200 GB/month = day_gb * watched / 100 * 730 / 24
calc out_cost 2,628 $/month = out_gb * egress_price
calc total 7,236 $/month = store_cost + out_cost

answer upload-peak clips_sec
answer storage kept_tb
answer upload-bandwidth up_peak
answer monthly-cost total
SHEET
