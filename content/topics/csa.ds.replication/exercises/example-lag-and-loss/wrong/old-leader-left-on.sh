# fails: promoted
# Promoted, but db1's database left to start at boot: a reboot brings back
# a second leader.
netlab show
sudo journalctl -u orders@app -n 3
on db1 psql -U postgres -c '\du'
on db1 tail -n 2 /etc/postgresql/16/main/pg_hba.conf
on db2 tail -n 2 /var/lib/postgresql/16/main/postgresql.auto.conf
on db1 psql -U postgres -c "select slot_name, active from pg_replication_slots"
on db1 psql -U postgres -xc "select application_name, state, sync_state, write_lag from pg_stat_replication"
on db2 psql -U postgres -c "select pg_is_in_recovery()"
on db1 ping -c 3 10.0.2.2
mkdir -p ~/example && echo 15 > ~/example/predicted.txt
sudo netlab power db1 off
sudo timeout 3 journalctl -u orders@app -f -n 0
on db2 psql -U postgres -c "select pg_promote()"
on db2 psql -U postgres -c "select pg_is_in_recovery()"
on app cat /etc/shop/orders.conf
sudo timeout 8 journalctl -u orders@app -f -n 0
sort /var/lib/shop/acked > ~/example/acked.txt
on db2 psql -U postgres -d shop -Atc "select id from orders" | sort > ~/example/have.txt
comm -23 ~/example/acked.txt ~/example/have.txt | wc -l > ~/example/lost.txt
cat ~/example/lost.txt
comm -13 ~/example/acked.txt ~/example/have.txt | wc -l
