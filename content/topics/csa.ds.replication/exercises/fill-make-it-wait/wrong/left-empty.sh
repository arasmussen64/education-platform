# fails: waits-for-db2
# db1's gap filled with nothing: db1 waits for no standby, so orders are
# confirmed before db2 has them, and lost if db1 dies.
on db2 tee /etc/postgresql/16/main/conf.d/30-follow.conf > /dev/null <<'EOF'
# db2 is a standby: it follows db1 over the line between them, signing in
# as the replication role.
primary_conninfo = 'host=10.0.2.1 user=replicator password=copy-lab-pw'
# The slot db1 keeps for this standby, so db1 holds on to its log until
# the standby has it.
primary_slot_name = 'db2'
EOF
sudo systemctl reload postgres@db2
on db1 tee /etc/postgresql/16/main/conf.d/20-copies.conf > /dev/null <<'EOF'
# db1's copies. A commit on db1 waits, before the customer is told
# "confirmed", until the standby named here has it on its own disk. A
# standby is named by the name it gives itself when it connects.
synchronous_standby_names = ''
EOF
sudo systemctl reload postgres@db1
mkdir -p ~/fill
sudo journalctl -u orders@app -n 1 > ~/fill/after.txt
cat ~/fill/after.txt
