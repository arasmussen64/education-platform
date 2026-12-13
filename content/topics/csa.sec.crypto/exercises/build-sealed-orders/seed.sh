#!/bin/bash
# Builds the lab's scenery while the image is built: the 14 archived backups
# as they read before sealing, kept where only the checks can read them.
# Worked out from loop counters, never from randomness, so the checks know
# what each sealed backup must open to.
set -euo pipefail

truth=/usr/local/lib/lab/build
install -d -m 700 "$truth" "$truth/plain" "$truth/keys"

for i in $(seq 1 14); do
  day=$(printf '2026-11-%02d' "$i")
  {
    echo "-- shop database, nightly dump of $day"
    echo "INSERT INTO customers VALUES ($((400 + i * 7)), 'customer$((i * 37 % 90 + 10))@example.com');"
    printf "INSERT INTO cards VALUES (%d, '4111-0000-0000-%04d');\n" $((400 + i * 7)) $((i * 709 % 10000))
    echo "INSERT INTO payments VALUES ($((9000 + i)), $((i * 19 % 75 + 12)).00);"
  } > "$truth/plain/backup-$day.sql"
done
chmod 600 "$truth"/plain/*

install -d -o learner -g learner /home/learner/bin
install -d -o learner -g learner /srv/backups /srv/backups/archive /srv/backups/new

# Two new dumps to try the scripts on.
for i in 1 2; do
  day=$(printf '2026-12-%02d' "$i")
  {
    echo "-- shop database, nightly dump of $day"
    printf "INSERT INTO cards VALUES (%d, '4111-0000-0000-%04d');\n" $((600 + i)) $((i * 811 % 10000))
    echo "INSERT INTO payments VALUES ($((9100 + i)), $((i * 23 % 60 + 30)).00);"
  } > "/srv/backups/new/backup-$day.sql"
done
chown -R learner:learner /srv/backups
