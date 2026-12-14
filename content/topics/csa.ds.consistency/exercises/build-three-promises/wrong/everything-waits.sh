# fails: nothing-quick-waits
# Sales made to wait by changing the whole server, so page views and saved addresses wait for Singapore too.
on db-mad psql -U postgres -c "alter system set synchronous_commit = remote_apply"
on db-mad psql -U postgres -c "select pg_reload_conf()"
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
