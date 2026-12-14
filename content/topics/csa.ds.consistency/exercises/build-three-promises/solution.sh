# The reference build: three role settings on Madrid's database, and the
# booth's service file.
#
# Sales wait until Singapore's readers can see them (remote_apply); page
# views and saved addresses wait for nothing but Madrid's own disk (local).
# "alter role ... set" keeps the setting for every new session of that role.
on db-mad psql -U postgres -c "alter role sales set synchronous_commit = remote_apply"
on db-mad psql -U postgres -c "alter role clicks set synchronous_commit = local"
on db-mad psql -U postgres -c "alter role members set synchronous_commit = local"
# The booth: every write goes to Madrid (Singapore's copy only answers
# reads); seat counts come from Singapore's own copy; a member's own
# address is read from Madrid, and from Singapore only when Madrid doesn't
# answer within 2 seconds. "tee FILE <<'EOF' ... EOF" writes the lines
# between the two EOFs into FILE, as root on the booth.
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
