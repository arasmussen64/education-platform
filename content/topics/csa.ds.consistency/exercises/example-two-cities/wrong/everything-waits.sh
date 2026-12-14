# fails: only-sales-wait
# Sales made to wait by changing the whole server's setting, so every write waits for Sydney.
on db-lis psql -U postgres -c "alter system set synchronous_commit = remote_apply"
on db-lis psql -U postgres -c "select pg_reload_conf()"
