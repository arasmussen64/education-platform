# The depot's service file, filled in. In the lab you would edit the four
# gaps with nano (on depot nano /etc/postgresql-common/pg_service.conf);
# here "tee FILE <<'EOF' ... EOF" writes the whole file, as root on the
# depot. Sales go to Lisbon, the only database that takes writes; a
# customer's own address is read from Lisbon, and from Sydney only when
# Lisbon doesn't answer within 2 seconds; stock comes from Sydney's copy.
# The file's own comment at the top is left as it was, as nano would.
on depot tee /etc/postgresql-common/pg_service.conf > /dev/null <<'EOF'
# Where the shop's programs on this machine (the Sydney depot) find each
# database service. Fill in every ___ before you use the shop's command
# here: until then, every action at the depot stops with an error.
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
on depot shop sell kettle
on depot shop stock kettle
on depot shop save ben "5 Pitt St, Sydney"
on depot shop address ben
