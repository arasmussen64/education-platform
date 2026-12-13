# 1. Require session tokens on the metadata service.
lab-imds-options --tokens required
# 2. Rewrite the backup's credential step to get one token and send it on
#    both requests, so it keeps working now that plain requests are refused.
sudo tee /usr/local/bin/backup-creds > /dev/null <<'EOF'
#!/bin/bash
# backup-creds: prints the instance role's temporary credentials, read from
# the metadata service with a session token (IMDSv2).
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
echo "--- a plain GET is now refused:"
curl -s -o /dev/null -w '%{http_code}\n' http://169.254.169.254/latest/meta-data/instance-id
echo "--- the backup's credentials still come through:"
backup-creds
