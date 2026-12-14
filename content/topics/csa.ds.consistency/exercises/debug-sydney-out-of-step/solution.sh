# The reference fix: three faults.
# 1. Page views wait for Sydney, in a setting kept for the role clicks in
#    the database shop only (\drds shows it); a reset on the role alone
#    leaves it in place.
on db-lis psql -U postgres -c "alter role clicks in database shop reset synchronous_commit"
# 2. Sydney's copy holds every change back 3 seconds before showing it, so
#    every sale, which waits until Sydney can show it, waits 3 seconds too.
#    The line goes from Sydney's tuning file; a reload applies it.
on db-syd sed -i '/recovery_min_apply_delay/d' /etc/postgresql/16/main/conf.d/tuning.conf
sudo systemctl reload postgres@db-syd
# 3. The depot reads a customer's own address from Sydney's copy first.
#    Lisbon goes first, Sydney only when Lisbon doesn't answer in 2
#    seconds. "tee FILE <<'EOF' ... EOF" writes the lines between the two
#    EOFs into FILE, as root on the depot.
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
