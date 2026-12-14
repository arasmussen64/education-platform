netlab show
on lb cat /etc/haproxy/haproxy.cfg
for i in 1 2 3; do on office curl -s http://10.0.9.1/; done
echo "show stat" | on lb socat stdio /run/haproxy/admin.sock | cut -d, -f1,2,18
mkdir -p ~/example; on office avprobe -o ~/example/quiet.log http://10.0.9.1/ 3
(sleep 2; sudo systemctl kill -s SIGSTOP shop-app@app1) & on office avprobe -o ~/example/slow.log http://10.0.9.1/ 14; wait
awk '$2 != 200' ~/example/slow.log | head -n 3; grep -c '  000  ' ~/example/slow.log
echo "show stat" | on lb socat stdio /run/haproxy/admin.sock | cut -d, -f1,2,18
sudo systemctl kill -s SIGCONT shop-app@app1; sleep 5
echo "show stat" | on lb socat stdio /run/haproxy/admin.sock | cut -d, -f1,2,18
awk 'BEGIN { pair = 99.92 / (0.9999 * 0.9995); printf "the pair must reach %.6f%%, so a switch may cost %.2f s\n", pair, (1 - pair / 100 - 0.005 ^ 2) * 31536000 / 730 }'
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
on lb grep -A 4 '^backend' /etc/haproxy/haproxy.cfg
on lb haproxy -c -f /etc/haproxy/haproxy.cfg && sudo systemctl reload haproxy@lb
sleep 1; (sleep 2; sudo systemctl kill -s SIGSTOP shop-app@app1) & on office avprobe -o ~/example/fast.log http://10.0.9.1/ 6; wait
sudo systemctl kill -s SIGCONT shop-app@app1; sleep 3
(sleep 2; sudo systemctl stop shop-app@app1) & on office avprobe -o ~/example/dead.log http://10.0.9.1/ 5; wait
sudo systemctl start shop-app@app1; sleep 3
cat > ~/example/budget.av <<'EOF'
part lb 99.99
part app1 99.5
part app2 99.5
part db 99.95
failover pair 99.9882 app1 app2 730 4
series shop 99.9283 lb pair db
whole shop
downtime 31.0 month
first db
EOF
av-check sums ~/example/budget.av
av-check first ~/example/budget.av
ls ~/example
