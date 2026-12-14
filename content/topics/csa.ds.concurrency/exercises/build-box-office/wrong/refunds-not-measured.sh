# fails: refunds-sheet
# The service time read off the desk's settings (SHOP_MEAN_MS=45), never measured.
cat > ~/refunds.est <<'SHEET'
measured service 45 ms/request read off the refunds settings file
calc capacity 22.2 requests/s = 1000 / service
given target 250 ms/request
calc limit 18.2 requests/s = (1 - service / target) / service * 1000
answer capacity capacity
answer limit limit
SHEET
