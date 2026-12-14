# fails: both-follow
# Two new, empty databases that merely run: nothing follows db1.
# (--no-sync, which skips waiting for the disk, only keeps the contract run short.)
on db2 sudo -u postgres /usr/lib/postgresql/16/bin/initdb --no-sync -D /var/lib/postgresql/16/main > /dev/null
on db3 sudo -u postgres /usr/lib/postgresql/16/bin/initdb --no-sync -D /var/lib/postgresql/16/main > /dev/null
sudo systemctl enable --now postgres@db2 postgres@db3
on db1 psql -U postgres -c "alter system set synchronous_standby_names = 'ANY 1 (db2, db3)'"
sudo systemctl reload postgres@db1
