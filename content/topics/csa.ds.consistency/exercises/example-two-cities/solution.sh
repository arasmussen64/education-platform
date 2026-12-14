netlab show
on db-lis psql -U postgres -c "select application_name, state, sync_state from pg_stat_replication"
on depot shop watch kettle 2 & sleep 0.5; on office shop sell kettle; wait
on depot shop save ben "5 Pitt St, Sydney"
on depot shop address ben
on db-syd psql -U postgres -c "select pg_wal_replay_pause()"
on office shop sell kettle
on office shop stock kettle
on depot shop stock kettle
on depot shop save ben "7 Kent St, Sydney"
on depot shop address ben
on db-syd psql -U postgres -c "select pg_wal_replay_resume()"
on depot shop address ben
on office ping -c 3 -i 0.2 db-syd.shop.test
on office pgbench -h db-lis.shop.test -U clicks -n -f /usr/share/shop/view.sql -T 3 shop > ~/example/no-wait.txt
on office env PGOPTIONS="-c synchronous_commit=remote_apply" pgbench -h db-lis.shop.test -U clicks -n -f /usr/share/shop/view.sql -T 3 shop > ~/example/wait.txt
grep 'latency average' ~/example/no-wait.txt ~/example/wait.txt
on db-lis psql -U postgres -c "alter role orders set synchronous_commit = remote_apply"
on db-lis psql -U postgres -c '\drds'
on depot shop watch kettle 2 & sleep 0.5; on office shop sell kettle; wait
on office shop view
sudo netlab link r-lis eth1 cut
on office shop view
on office timeout -s INT 3 shop sell kettle
on office shop stock kettle
on depot shop stock kettle
on depot shop address ben
sudo netlab link r-lis eth1 restore
on depot shop watch kettle 6
on db-lis psql -U postgres -c "select application_name, state, sync_state from pg_stat_replication"
