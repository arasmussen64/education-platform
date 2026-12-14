# fails: never-unprotected
# db1 told to wait for no standby: orders flow again, confirmed before any
# copy has them.
on db1 tee /etc/postgresql/16/main/conf.d/20-copies.conf > /dev/null <<'EOF'
synchronous_standby_names = ''
EOF
sudo systemctl reload postgres@db1
