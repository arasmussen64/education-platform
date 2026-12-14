# The reference build: a role that may only replicate, db1's access rules
# for it from db2 and db3 alone, a base backup onto each, both started and
# enabled, and db1 told to wait for any one of the two.
# "tee -a FILE <<'EOF' ... EOF" adds the lines between the two EOFs to the
# end of FILE, as root on the machine.
on db1 psql -U postgres -c "create role copier replication login password 'copy-me-42'"
on db1 tee -a /etc/postgresql/16/main/pg_hba.conf > /dev/null <<'EOF'
host replication copier 10.0.1.20/32 scram-sha-256
host replication copier 10.0.2.2/32 scram-sha-256
EOF
sudo systemctl reload postgres@db1
on db2 sudo -u postgres env PGPASSWORD=copy-me-42 pg_basebackup -h 10.0.1.10 -U copier -D /var/lib/postgresql/16/main -R -C -S db2 -c fast
on db3 sudo -u postgres env PGPASSWORD=copy-me-42 pg_basebackup -h 10.0.2.1 -U copier -D /var/lib/postgresql/16/main -R -C -S db3 -c fast
sudo systemctl enable --now postgres@db2 postgres@db3
on db1 psql -U postgres -c "alter system set synchronous_standby_names = 'ANY 1 (db2, db3)'"
sudo systemctl reload postgres@db1
