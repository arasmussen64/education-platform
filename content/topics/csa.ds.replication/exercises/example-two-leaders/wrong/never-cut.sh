# fails: conflicts-seen
# The first two sales made with the line up: no conflict, each leader
# hears of the other's sale at once, and both end with the same count.
netlab show
on east psql -U postgres -d shop -c "select item, qty from stock"
on west psql -U postgres -d shop -c "select subname, subenabled from pg_subscription"
on east psql -U postgres -d shop -c "update stock set qty = 48 where item = 'pen'"
on west psql -U postgres -d shop -c "select item, qty from stock"
on east psql -U postgres -d shop -c "update stock set qty = 50 where item = 'pen'"
sleep 1
on west psql -U postgres -d shop -c "select item, qty from stock where item = 'pen'"
on east psql -U postgres -d shop -c "update stock set qty = qty - 1 where item = 'pen'"
on west psql -U postgres -d shop -c "update stock set qty = qty - 5 where item = 'pen'"
sleep 5
mkdir -p ~/leaders
on east psql -U postgres -d shop -Atc "select qty from stock where item = 'pen'" > ~/leaders/no-rule.txt
on west psql -U postgres -d shop -Atc "select qty from stock where item = 'pen'" >> ~/leaders/no-rule.txt
cat ~/leaders/no-rule.txt
sudo journalctl -u postgres@east -u postgres@west --since "-1min" | grep -c ERROR
on east psql -U postgres -d shop -c "update stock set qty = 50 where item = 'pen'"
sleep 1
on west psql -U postgres -d shop -c "select item, qty from stock where item = 'pen'"
sudo lab-rule last-writer-wins on
sudo netlab link west eth0 cut
on east psql -U postgres -d shop -c "update stock set qty = qty - 1 where item = 'pen'"
on west psql -U postgres -d shop -c "update stock set qty = qty - 5 where item = 'pen'"
sudo netlab link west eth0 restore
sleep 5
on east psql -U postgres -d shop -Atc "select qty from stock where item = 'pen'" > ~/leaders/lww.txt
on west psql -U postgres -d shop -Atc "select qty from stock where item = 'pen'" >> ~/leaders/lww.txt
cat ~/leaders/lww.txt
on east psql -U postgres -d shop -c "select item, qty, changed from stock where item = 'pen'"
sudo netlab link west eth0 cut
on east psql -U postgres -d shop -c "insert into sales (item, n) values ('pen', 1)"
on west psql -U postgres -d shop -c "insert into sales (item, n) values ('pen', 5)"
sudo netlab link west eth0 restore
sleep 5
on east psql -U postgres -d shop -c "select id, item, n from sales"
on east psql -U postgres -d shop -Atc "select 50 - sum(n) from sales where item = 'pen'" > ~/leaders/rows.txt
on west psql -U postgres -d shop -Atc "select 50 - sum(n) from sales where item = 'pen'" >> ~/leaders/rows.txt
cat ~/leaders/rows.txt
sudo netlab link west eth0 cut
on east psql -U postgres -d shop -c "insert into stock (item, qty) values ('ink', 10)"
on west psql -U postgres -d shop -c "insert into stock (item, qty) values ('ink', 12)"
sudo netlab link west eth0 restore
sleep 5
sudo journalctl -u postgres@east -n 20 | grep ERROR | tail -n 2
on east psql -U postgres -d shop -c "select subname, apply_error_count from pg_stat_subscription_stats"
on east psql -U postgres -d shop -c "update stock set qty = 30 where item = 'pad'"
on west psql -U postgres -d shop -c "select item, qty from stock"
