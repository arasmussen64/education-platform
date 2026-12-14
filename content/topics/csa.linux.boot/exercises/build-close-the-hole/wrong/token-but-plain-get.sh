# fails: client-still-works
# Wrong: the client asks for a token and sends it when it lists the role,
# but fetches the credentials themselves with a plain GET that doesn't
# carry it, which is refused once tokens are required.
lab-imds-options --tokens required
sudo tee /usr/local/bin/backup-creds > /dev/null <<'EOF'
#!/bin/bash
set -euo pipefail
imds=http://169.254.169.254
token=$(curl -sfX PUT "$imds/latest/api/token" -H 'X-aws-ec2-metadata-token-ttl-seconds: 300')
role=$(curl -sf -H "X-aws-ec2-metadata-token: $token" "$imds/latest/meta-data/iam/security-credentials/")
creds=$(curl -sf "$imds/latest/meta-data/iam/security-credentials/$role")
echo "role: $role"
echo "key: $(echo "$creds" | grep -o '"AccessKeyId": "[^"]*"' | cut -d'"' -f4)"
echo "expires: $(echo "$creds" | grep -o '"Expiration": "[^"]*"' | cut -d'"' -f4)"
EOF
sudo chmod 755 /usr/local/bin/backup-creds
