# Wrong: seal-backup asks for a data key the first time only, keeps the
# answer in ~/.backups-dek, and seals every later backup under the same key.

bao write transit/keys/backups/config auto_rotate_period=2160h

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

cat > ~/bin/seal-backup << 'EOF'
#!/bin/bash
set -euo pipefail
cache=~/.backups-dek
[ -s "$cache" ] || bao write -f transit/datakey/plaintext/backups > "$cache"
awk '$1 == "ciphertext" {print $2}' "$cache" > "$1.key"
awk '$1 == "plaintext" {print $2}' "$cache" | gcm seal "$1" "$1.sealed"
echo "sealed $1"
EOF
cat > ~/bin/open-backup << 'EOF'
#!/bin/bash
set -euo pipefail
wrapped="${1%.sealed}.key"
bao write -field=plaintext transit/decrypt/backups ciphertext="$(cat "$wrapped")" | gcm open "$1" -
EOF
chmod +x ~/bin/seal-backup ~/bin/open-backup

bao write -f transit/keys/backups/rotate
latest=$(bao read -field=latest_version transit/keys/backups)
for file in /srv/backups/archive/*.key; do
  bao write -field=ciphertext transit/rewrap/backups ciphertext="$(cat "$file")" > "$file.new"
  mv "$file.new" "$file"
done
bao write transit/keys/backups/config min_decryption_version="$latest"
