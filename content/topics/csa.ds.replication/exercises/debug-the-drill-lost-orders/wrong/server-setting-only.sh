# fails: promises-kept
# The wait switched on for the whole server, which a setting the shop's
# role keeps still overrides.
on db1 psql -U postgres -c "alter system set synchronous_commit = on"
sudo systemctl reload postgres@db1
sudo systemctl restart orders@app
on db1 psql -U postgres -c "select pg_drop_replication_slot('db4')"
on db1 sed -i 's#10.0.1.3/32#10.0.1.30/32#' /etc/postgresql/16/main/pg_hba.conf
sudo systemctl reload postgres@db1
