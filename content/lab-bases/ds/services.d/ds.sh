# lab-base-ds's services (content/lab-bases/ds), for netlab and lab-enter.
# ETC_OF: the /etc folders or files each machine that runs the service gets
# a copy of ("netlab enable"). STATE_OF: its state folders, each machine's
# own (lab-enter binds them; a machine that doesn't run the service gets an
# empty copy, since the image's folders are emptied at build). seed_NAME
# runs after the copy, at "netlab enable".
ETC_OF[postgres]="postgresql"
STATE_OF[postgres]="/var/lib/postgresql"
ETC_OF[pgbouncer]="pgbouncer"
STATE_OF[pgbouncer]=""
ETC_OF[valkey]="valkey"
STATE_OF[valkey]="/var/lib/valkey"
ETC_OF[etcd]="etcd"
STATE_OF[etcd]="/var/lib/etcd"
ETC_OF[nats]="nats"
STATE_OF[nats]="/var/lib/nats"
ETC_OF[flagd]="flagd"
STATE_OF[flagd]=""
# A database cluster of its own, from the template made at image build.
seed_postgres() { /usr/local/lib/dslab/pg-seed "$1"; }
