# fails: own-address-always
# A customer's own address read from Sydney's copy, which is quick and can be behind.
on depot tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
# Where the shop's programs on this machine (the Sydney depot) find each
# database service.
[orders]
host=db-lis.shop.test
[clicks]
host=db-lis.shop.test
[accounts]
host=db-lis.shop.test
[accounts-read]
host=db-syd.shop.test
[stock]
host=db-syd.shop.test
EOF
