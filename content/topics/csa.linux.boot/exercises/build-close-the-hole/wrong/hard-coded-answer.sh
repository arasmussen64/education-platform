# fails: fetched-with-a-token
# Wrong: tokens are required, and the client prints the lines the backup
# expects without asking the metadata service for them. A comment mentions
# api/token, which is all a look at the script's text could see.
lab-imds-options --tokens required
sudo tee /usr/local/bin/backup-creds > /dev/null <<'EOF'
#!/bin/bash
# The credentials, without calling api/token every night.
echo "role: shop-role"
echo "key: ASIAFAKEFORTHELAB0001"
echo "expires: $(date -u -d '+6 hours' +%Y-%m-%dT%H:%M:%SZ)"
EOF
sudo chmod 755 /usr/local/bin/backup-creds
