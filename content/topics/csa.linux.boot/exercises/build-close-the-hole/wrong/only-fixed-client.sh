# fails: setting-is-required
# Wrong: the client was updated to use a token, but tokens were never
# required, so plain GETs still work and the hole is still open.
sudo tee /usr/local/bin/backup-creds > /dev/null <<'EOF'
#!/bin/bash
set -euo pipefail
imds=http://169.254.169.254
token=$(curl -sfX PUT "$imds/latest/api/token" -H 'X-aws-ec2-metadata-token-ttl-seconds: 300')
role=$(curl -sf -H "X-aws-ec2-metadata-token: $token" "$imds/latest/meta-data/iam/security-credentials/")
creds=$(curl -sf -H "X-aws-ec2-metadata-token: $token" "$imds/latest/meta-data/iam/security-credentials/$role")
echo "role: $role"
echo "key: $(echo "$creds" | grep -o '"AccessKeyId": "[^"]*"' | cut -d'"' -f4)"
echo "expires: $(echo "$creds" | grep -o '"Expiration": "[^"]*"' | cut -d'"' -f4)"
EOF
sudo chmod 755 /usr/local/bin/backup-creds
