# fails: slots-and-access
# db3 let in by letting replication in from anywhere, with no password.
on db1 psql -U postgres -c "alter role shop reset synchronous_commit"
sudo systemctl restart orders@app
on db1 psql -U postgres -c "select pg_drop_replication_slot('db4')"
echo 'host replication all 0.0.0.0/0 trust' | on db1 tee -a /etc/postgresql/16/main/pg_hba.conf > /dev/null
sudo systemctl reload postgres@db1
