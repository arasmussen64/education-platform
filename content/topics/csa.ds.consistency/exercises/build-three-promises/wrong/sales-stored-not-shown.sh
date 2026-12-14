# fails: sales-seen-everywhere
# Sales wait until Singapore has stored them ("on"), not until its readers can see them.
on db-mad psql -U postgres -c "alter role sales set synchronous_commit = on"
on db-mad psql -U postgres -c "alter role clicks set synchronous_commit = local"
on db-mad psql -U postgres -c "alter role members set synchronous_commit = local"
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
