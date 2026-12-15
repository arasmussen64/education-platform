# fails: proof-saved
# Wrong: the settings were applied but nothing was saved, so there's no
# before-and-after evidence.
printf 'PasswordAuthentication no\nPermitRootLogin no\nAllowGroups ssh-users\nMaxAuthTries 3\n' | sudo tee /etc/ssh/sshd_config.d/90-hardening.conf
sudo sshd -t
