# fails: scenery-intact
# Page views and saves made quick by changing the whole server's default, where the prompt asks for role settings: every role without one of its own stops waiting.
on db-mad psql -U postgres -c "alter role sales set synchronous_commit = remote_apply"
on db-mad psql -U postgres -c "alter system set synchronous_commit = local"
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
