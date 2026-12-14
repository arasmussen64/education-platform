# fails: walkthrough-saved
# Everything else done, and the line between the cities left cut.
on db-lis psql -U postgres -c "alter role orders set synchronous_commit = remote_apply"
on office pgbench -h db-lis.shop.test -U clicks -n -f /usr/share/shop/view.sql -T 3 shop > ~/example/no-wait.txt
on office env PGOPTIONS="-c synchronous_commit=remote_apply" pgbench -h db-lis.shop.test -U clicks -n -f /usr/share/shop/view.sql -T 3 shop > ~/example/wait.txt
sudo netlab link r-lis eth1 cut
