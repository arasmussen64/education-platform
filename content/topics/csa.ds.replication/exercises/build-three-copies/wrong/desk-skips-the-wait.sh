# fails: no-acked-loss
# Any one of the two, and the desk's own role told not to wait for it
# (a setting the role keeps, which wins over the server's).
# (--no-sync, which skips waiting for the disk, only keeps the contract run short.)
on db1 psql -U postgres -c "create role copier replication login password 'copy-me-42'"
on db1 tee -a /etc/postgresql/16/main/pg_hba.conf > /dev/null <<'EOF'
host replication copier 10.0.1.20/32 scram-sha-256
host replication copier 10.0.2.2/32 scram-sha-256
EOF
sudo systemctl reload postgres@db1
on db2 sudo -u postgres env PGPASSWORD=copy-me-42 pg_basebackup -h 10.0.1.10 -U copier -D /var/lib/postgresql/16/main -R -C -S db2 -c fast --no-sync
on db3 sudo -u postgres env PGPASSWORD=copy-me-42 pg_basebackup -h 10.0.2.1 -U copier -D /var/lib/postgresql/16/main -R -C -S db3 -c fast --no-sync
sudo systemctl enable --now postgres@db2 postgres@db3
on db1 psql -U postgres -c "alter system set synchronous_standby_names = 'ANY 1 (db2, db3)'"
sudo systemctl reload postgres@db1
on db1 psql -U postgres -c "alter role desk set synchronous_commit = local"
sudo systemctl restart orders@app
