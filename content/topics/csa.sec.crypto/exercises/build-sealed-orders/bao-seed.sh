#!/bin/bash
# /etc/lab/bao-seed.d/10-shop.sh: what OpenBao and the archive hold when
# the lab starts. The base runs it once, at the machine's first boot, as
# root with OpenBao's root token in BAO_TOKEN.
set -euo pipefail

truth=/usr/local/lib/lab/build
archive=/srv/backups/archive

bao secrets enable transit > /dev/null
bao write -f transit/keys/backups > /dev/null

# seal_backup NUMBER: seals one of the image's backups into the archive, as
# the old sealer did: a data key of its own, wrapped by the backups key's
# version of the moment.
seal_backup() {
  local name="backup-$1.sql" answer
  answer=$(bao write -f transit/datakey/plaintext/backups)
  echo "$answer" | awk '$1 == "ciphertext" {print $2}' > "$archive/$name.key"
  echo "$answer" | awk '$1 == "plaintext" {print $2}' | gcm seal "$truth/plain/$name" "$archive/$name.sealed"
  chmod 644 "$archive/$name.sealed"
}

# Five dumps under version 1, a rotation, five under version 2, another
# rotation, and four under version 3.
for i in $(seq 1 14); do
  seal_backup "$(printf '2026-11-%02d' "$i")"
  case $i in 5 | 10) bao write -f transit/keys/backups/rotate > /dev/null ;; esac
done
chown -R learner:learner "$archive"

# For the checks, where only root reads: each wrapped key as it is now, and
# the checksum of each sealed file.
cp "$archive"/*.key "$truth/keys/"
(cd "$archive" && sha256sum -- *.sealed) > "$truth/sealed.sums"
chmod 600 "$truth"/keys/* "$truth/sealed.sums"
