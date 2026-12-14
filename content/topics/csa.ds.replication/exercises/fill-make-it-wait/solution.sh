# The reference fill-in: both gaps filled, each machine told to read its
# files again, and the desk's line saved. The slot db1 keeps for db2 is
# called db2 (select slot_name from pg_replication_slots on db1), and db2's
# name is its own, db2. "tee FILE <<'EOF' ... EOF" writes the lines between
# the two EOFs into FILE, as root on the machine.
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
synchronous_standby_names = 'db2'
EOF
sudo systemctl reload postgres@db1
sleep 15
mkdir -p ~/fill
sudo journalctl -u orders@app -n 1 > ~/fill/after.txt
cat ~/fill/after.txt
