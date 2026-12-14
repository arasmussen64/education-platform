# fails: sheet-written
# The service time taken from a loaded run (the mean at 10 a second, 120 ms), not from one request at a time.
mkdir -p ~/example
cat > ~/example/curve.est <<'SHEET'
measured service 120 ms/request from loadtest 10 5, one worker
calc capacity 8.33 requests/s = 1000 / service
given target 150 ms/request
calc limit 1.67 requests/s = (1 - service / target) / service * 1000
answer limit limit
SHEET
