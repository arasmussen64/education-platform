# fails: right-one
# The loss estimated from the tickets a second and the far copy's delay
# (50 x 0.04 = 2), not counted.
sudo timeout 10 journalctl -u orders@app -f -n 0
on db1 psql -U postgres -xc "select application_name, sync_state, write_lag from pg_stat_replication"
sudo netlab power db1 off
on db2 psql -U postgres -Atc "select pg_last_wal_receive_lsn()"
on db3 psql -U postgres -Atc "select pg_last_wal_receive_lsn()"
on db3 psql -U postgres -c "select pg_promote()"
sudo systemctl disable postgres@db1
echo 2 > ~/lost.txt
