# The reference, in the prompt's four jobs.
# (cat > FILE << 'EOF' writes the lines up to EOF into FILE, as they are.)

# 1. The key rotates itself every 90 days (2,160 hours). It was made so that
# it can't be exported, and it stays that way: nothing here switches that
# on.
bao write transit/keys/backups/config auto_rotate_period=2160h

# 2. Two policies, one path each. "update" is what bao write needs.
bao policy write backup-writer - << 'EOF'
path "transit/datakey/plaintext/backups" {
  capabilities = ["update"]
}
EOF
bao policy write backup-reader - << 'EOF'
path "transit/decrypt/backups" {
  capabilities = ["update"]
}
EOF

# 3. The two scripts. seal-backup asks for a data key once, keeps the
# wrapped copy beside the file, and pipes the key itself into gcm.
# open-backup has OpenBao unwrap the key and pipes it into gcm.
cat > ~/bin/seal-backup << 'EOF'
#!/bin/bash
# seal-backup FILE: FILE.sealed, and its data key, wrapped, in FILE.key.
set -euo pipefail
answer=$(bao write -f transit/datakey/plaintext/backups)
echo "$answer" | awk '$1 == "ciphertext" {print $2}' > "$1.key"
echo "$answer" | awk '$1 == "plaintext" {print $2}' | gcm seal "$1" "$1.sealed"
echo "sealed $1"
EOF
cat > ~/bin/open-backup << 'EOF'
#!/bin/bash
# open-backup FILE.sealed: prints the backup, with the key in FILE.key.
set -euo pipefail
wrapped="${1%.sealed}.key"
bao write -field=plaintext transit/decrypt/backups ciphertext="$(cat "$wrapped")" | gcm open "$1" -
EOF
chmod +x ~/bin/seal-backup ~/bin/open-backup

# 4. Rotate, rewrap every archived key, and only then retire the old
# versions. OpenBao rewraps inside itself: no data key comes out.
bao write -f transit/keys/backups/rotate
latest=$(bao read -field=latest_version transit/keys/backups)
for file in /srv/backups/archive/*.key; do
  bao write -field=ciphertext transit/rewrap/backups ciphertext="$(cat "$file")" > "$file.new"
  mv "$file.new" "$file"
done
bao write transit/keys/backups/config min_decryption_version="$latest"

# Look: a new backup sealed and opened as the shop's programs will, and an
# archived one opened with its rewrapped key.
BAO_TOKEN=$(bao token create -policy=backup-writer -ttl=10m -field=token) ~/bin/seal-backup /srv/backups/new/backup-2026-12-01.sql
BAO_TOKEN=$(bao token create -policy=backup-reader -ttl=10m -field=token) ~/bin/open-backup /srv/backups/new/backup-2026-12-01.sql.sealed
cut -c 1-9 /srv/backups/archive/backup-2026-11-01.sql.key
~/bin/open-backup /srv/backups/archive/backup-2026-11-01.sql.sealed
