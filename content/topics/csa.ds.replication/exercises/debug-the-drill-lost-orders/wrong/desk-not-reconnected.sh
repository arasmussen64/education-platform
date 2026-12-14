# fails: promises-kept
# The role's setting reset, but the desk left running: its connections
# signed in under the old setting and keep it, so its orders still skip
# the wait for db2 (a new session waits).
on db1 psql -U postgres -c "alter role shop reset synchronous_commit"
on db1 psql -U postgres -c "select pg_drop_replication_slot('db4')"
on db1 sed -i 's#10.0.1.3/32#10.0.1.30/32#' /etc/postgresql/16/main/pg_hba.conf
sudo systemctl reload postgres@db1
