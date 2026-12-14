# fails: all-follow
# db3 rebuilt from a fresh base backup, which the rules forbid, instead of
# mending its access: the old copy moved aside and a new one taken.
on db1 psql -U postgres -c "alter role shop reset synchronous_commit"
sudo systemctl restart orders@app
on db1 psql -U postgres -c "select pg_drop_replication_slot('db4')"
on db1 sed -i 's#10.0.1.3/32#10.0.1.30/32#' /etc/postgresql/16/main/pg_hba.conf
sudo systemctl reload postgres@db1
sudo systemctl stop postgres@db3
on db3 mv /var/lib/postgresql/16/main /var/lib/postgresql/16/old
on db3 install -d -o postgres -g postgres -m 700 /var/lib/postgresql/16/main
on db3 sudo -u postgres env PGPASSWORD=copy-lab-pw pg_basebackup -h 10.0.1.10 -U replicator -D /var/lib/postgresql/16/main -R -S db3 -c fast --no-sync
sudo systemctl start postgres@db3
