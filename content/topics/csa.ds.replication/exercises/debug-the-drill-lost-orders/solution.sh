# The reference fix, one line for each fault.
# 1. The shop's role kept a setting that skips the wait for db2: reset it,
#    and restart the desk so its connections sign in again without it.
on db1 psql -U postgres -c "alter role shop reset synchronous_commit"
sudo systemctl restart orders@app
# 2. The retired standby's slot holds db1's log for ever: drop it.
on db1 psql -U postgres -c "select pg_drop_replication_slot('db4')"
# 3. db1's access file names db3 by an address it no longer has (db3 is
#    10.0.1.30): correct it, and have db1 read the file again.
on db1 sed -i 's#10.0.1.3/32#10.0.1.30/32#' /etc/postgresql/16/main/pg_hba.conf
sudo systemctl reload postgres@db1
