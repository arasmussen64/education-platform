# fails: slots-and-access
# The retired slot capped at 32 MB rather than dropped: it is still kept,
# with nothing reading it.
on db1 psql -U postgres -c "alter role shop reset synchronous_commit"
sudo systemctl restart orders@app
on db1 psql -U postgres -c "alter system set max_slot_wal_keep_size = '32MB'"
sudo systemctl reload postgres@db1
on db1 sed -i 's#10.0.1.3/32#10.0.1.30/32#' /etc/postgresql/16/main/pg_hba.conf
sudo systemctl reload postgres@db1
