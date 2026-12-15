# fails: no-gaps
# Wrong: left the gaps in. sshd -t rejects the bad values and the ... remain.
sudo sshd -t || true
