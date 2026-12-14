# fails: line-cut
# A member's own address read from Madrid and nowhere else.
on db-mad psql -U postgres -c "alter role sales set synchronous_commit = remote_apply"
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
host=db-mad.shop.test
[seats]
host=db-sin.shop.test
EOF
