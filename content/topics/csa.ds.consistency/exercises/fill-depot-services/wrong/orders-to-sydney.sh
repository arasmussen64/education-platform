# fails: depot-work-goes-right
# Sales sent to the nearby copy, which only answers reads.
on depot tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
# Where the shop's programs on this machine (the Sydney depot) find each
# database service.
[orders]
host=db-syd.shop.test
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
