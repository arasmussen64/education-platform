# fails: all-follow
# db3 named as db2's stand-in (FIRST 1 (db2, db3)): whenever db2 is gone,
# orders are confirmed on the reports copy in db1's own building.
on db1 psql -U postgres -c "alter role shop reset synchronous_commit"
sudo systemctl restart orders@app
on db1 psql -U postgres -c "select pg_drop_replication_slot('db4')"
on db1 sed -i 's#10.0.1.3/32#10.0.1.30/32#' /etc/postgresql/16/main/pg_hba.conf
sudo systemctl reload postgres@db1
on db1 tee /etc/postgresql/16/main/conf.d/20-copies.conf > /dev/null <<'EOF'
synchronous_standby_names = 'FIRST 1 (db2, db3)'
EOF
sudo systemctl reload postgres@db1
