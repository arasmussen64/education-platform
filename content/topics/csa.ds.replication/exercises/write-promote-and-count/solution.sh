# The reference fix: the desk and db1's standbys looked at first; the plug
# pulled; the standby that received the most of db1's log found and
# promoted; db1 kept off; and the lost tickets counted, receipts first.
sudo timeout 10 journalctl -u orders@app -f -n 0
on db1 psql -U postgres -xc "select application_name, sync_state, write_lag from pg_stat_replication"
sudo netlab power db1 off
on db2 psql -U postgres -Atc "select pg_last_wal_receive_lsn()"
on db3 psql -U postgres -Atc "select pg_last_wal_receive_lsn()"
on db3 psql -U postgres -c "select pg_promote()"
sudo systemctl disable postgres@db1
sort /var/lib/shop/acked > ~/acked.txt
on db3 psql -U postgres -d tickets -Atc "select id from tickets" | sort > ~/have.txt
comm -23 ~/acked.txt ~/have.txt | wc -l > ~/lost.txt
cat ~/lost.txt
