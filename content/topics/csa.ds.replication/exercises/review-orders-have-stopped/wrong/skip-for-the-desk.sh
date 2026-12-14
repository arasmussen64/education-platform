# fails: orders-protected
# The order desk's role told not to wait for the standby: its orders flow,
# and each is confirmed before db2 has it. (Changed in a session that
# doesn't wait either: with db2 down, any other commit on db1 waits for ever.)
on db1 env PGOPTIONS="-c synchronous_commit=local" psql -U postgres -c "alter role shop set synchronous_commit = local"
sudo systemctl restart orders@app
