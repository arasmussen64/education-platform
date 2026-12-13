# Wrong: the writer's policy also lets it read and change the key's
# settings ("so the script can check the version").

bao write transit/keys/backups/config auto_rotate_period=2160h

bao policy write backup-writer - << 'EOF'
path "transit/datakey/plaintext/backups" {
  capabilities = ["update"]
}
path "transit/keys/backups/*" {
  capabilities = ["read", "update"]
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
answer=$(bao write -f transit/datakey/plaintext/backups)
echo "$answer" | awk '$1 == "ciphertext" {print $2}' > "$1.key"
echo "$answer" | awk '$1 == "plaintext" {print $2}' | gcm seal "$1" "$1.sealed"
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
