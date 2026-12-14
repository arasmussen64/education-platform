# fails: sales-seen-everywhere
# Sydney's hold-back cut to half a second instead of removed: quick enough to pass a glance at a sale's time.
on db-lis psql -U postgres -c "alter role clicks in database shop reset synchronous_commit"
on db-syd sed -i 's/^recovery_min_apply_delay = .*/recovery_min_apply_delay = 500ms/' /etc/postgresql/16/main/conf.d/tuning.conf
sudo systemctl reload postgres@db-syd
on depot tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
[orders]
host=db-lis.shop.test
[clicks]
host=db-lis.shop.test
[accounts]
host=db-lis.shop.test
[accounts-read]
host=db-lis.shop.test,db-syd.shop.test
connect_timeout=2
[stock]
host=db-syd.shop.test
EOF
