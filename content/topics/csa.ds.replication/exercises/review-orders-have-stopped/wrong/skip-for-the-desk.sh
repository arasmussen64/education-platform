# fails: never-unprotected
# The order desk's role told not to wait for the standby: its orders flow,
# and each is confirmed before db2 has it.
on db1 psql -U postgres -c "alter role shop set synchronous_commit = local"
sudo systemctl restart orders@app
