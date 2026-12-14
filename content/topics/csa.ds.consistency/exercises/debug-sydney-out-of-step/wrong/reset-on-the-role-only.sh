# fails: writes-never-wait
# The page views' setting reset on the role, where it was kept for the role in one database.
on db-lis psql -U postgres -c "alter role clicks reset synchronous_commit"
on db-syd sed -i '/recovery_min_apply_delay/d' /etc/postgresql/16/main/conf.d/tuning.conf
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
