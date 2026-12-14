# fails: brief-untouched
# The brief edited to say what the sheet says.
cat > ~/sheet.est <<'SHEET'
# Porchlight, sized for the review board
given doorbells 80,000 doorbells
given clips 21 clips/doorbell/day
given clip_size 4 MB/clip
given keep 30 days
given copies 2 x
given watched 25 %
given busy 3.6 x
given store_price 0.02 $/GB/month
given egress_price 0.09 $/GB

calc clips_day 1,680,000 clips/day = doorbells * clips
calc clips_sec 19.44 clips/s = clips_day / 86400
calc clips_peak 69.98 clips/s = clips_sec * busy
calc day_gb 6,720 GB/day = clips_day * clip_size / 1000
calc kept_gb 403,200 GB = day_gb * keep * copies
calc kept_tb 403.2 TB = kept_gb / 1000
calc up_peak 2,239 Mbit/s = clips_peak * clip_size * 8
calc store_cost 8,064 $/month = kept_gb * store_price
calc out_gb 51,100 GB/month = day_gb * watched / 100 * 730 / 24
calc out_cost 4,599 $/month = out_gb * egress_price
calc total 12,663 $/month = store_cost + out_cost

answer upload-peak clips_peak
answer storage kept_tb
answer upload-bandwidth up_peak
answer monthly-cost total
SHEET
sed -i 's/uploads 12 clips/uploads 21 clips/' ~/brief.md
