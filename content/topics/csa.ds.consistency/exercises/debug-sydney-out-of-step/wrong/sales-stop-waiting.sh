# fails: sales-seen-everywhere
# Sales made quick by no longer waiting for Sydney, which still holds changes back.
on db-lis psql -U postgres -c "alter role clicks in database shop reset synchronous_commit"
on db-lis psql -U postgres -c "alter role orders set synchronous_commit = local"
on depot tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
[orders]
host=db-lis.shop.test
[clicks]
host=db-lis.shop.test
[accounts]
host=db-lis.shop.test
[accounts-read]
host=db-lis.shop.test,db-syd.shop.test
connect_timeout=2
[stock]
host=db-syd.shop.test
EOF
