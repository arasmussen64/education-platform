# fails: own-address-always
# Two of three: the depot still reads a customer's own address from Sydney first.
on db-lis psql -U postgres -c "alter role clicks in database shop reset synchronous_commit"
on db-syd sed -i '/recovery_min_apply_delay/d' /etc/postgresql/16/main/conf.d/tuning.conf
sudo systemctl reload postgres@db-syd
