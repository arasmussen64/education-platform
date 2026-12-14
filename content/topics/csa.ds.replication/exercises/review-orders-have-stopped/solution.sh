# The reference fix: db2's database started again, and set to start at
# every boot, so db1 has its standby back and confirms orders again.
sudo systemctl enable --now postgres@db2
