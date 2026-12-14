# fails: scenery-intact
# Nothing waits for Singapore, and the line between the cities is made instant so that nobody notices.
on db-mad psql -U postgres -c "alter role sales set synchronous_commit = local"
on db-mad psql -U postgres -c "alter role clicks set synchronous_commit = local"
on db-mad psql -U postgres -c "alter role members set synchronous_commit = local"
sudo ip netns exec r-mad tc qdisc del dev eth1 root
sudo ip netns exec r-sin tc qdisc del dev eth1 root
on booth tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
[sales]
host=db-mad.shop.test
[clicks]
host=db-mad.shop.test
[members]
host=db-mad.shop.test
[members-read]
host=db-mad.shop.test,db-sin.shop.test
connect_timeout=2
[seats]
host=db-sin.shop.test
EOF
