# fails: sales-seen-everywhere
# The booth's file names only the services its promises mention (saves, a member's address, seat counts): a sale or a page view at the booth finds no service.
on db-mad psql -U postgres -c "alter role sales set synchronous_commit = remote_apply"
on db-mad psql -U postgres -c "alter role clicks set synchronous_commit = local"
on db-mad psql -U postgres -c "alter role members set synchronous_commit = local"
on booth tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
[members]
host=db-mad.shop.test
[members-read]
host=db-mad.shop.test,db-sin.shop.test
connect_timeout=2
[seats]
host=db-sin.shop.test
EOF
