netlab show
on api cat /etc/shop/api.conf
on office hey -n 100 -c 1 http://10.0.9.10:8000/order
loadtest 10 5
loadtest 14 5
loadtest 14 5
loadtest 30 5 & sleep 2; on api ss -ltn 'sport = :8000'; sleep 2; on api ss -ltn 'sport = :8000'; wait
on api ss -ltn 'sport = :8000'
journalctl -u shop-api@api -n 5 -o cat
on api sed -i 's/^WORKERS=1$/WORKERS=2/' /etc/shop/api.conf
sudo systemctl restart shop-api@api
loadtest 14 5
mkdir -p ~/example
cat > ~/example/curve.est <<'SHEET'
measured service 57 ms/request one at a time with hey, 100 requests
calc capacity 17.5 requests/s = 1000 / service
given rate_low 10 requests/s
calc busy_low 0.57 x = rate_low * service / 1000
calc predict_low 133 ms/request = service / (1 - busy_low)
measured mean_low 114 ms/request from loadtest 10 5, one worker
given rate_high 14 requests/s
calc busy_high 0.8 x = rate_high * service / 1000
calc predict_high 282 ms/request = service / (1 - busy_high)
measured mean_high 260 ms/request from loadtest 14 5, one worker
given target 150 ms/request
calc limit 10.9 requests/s = (1 - service / target) / service * 1000
answer limit limit
SHEET
sheet-check sums ~/example/curve.est
