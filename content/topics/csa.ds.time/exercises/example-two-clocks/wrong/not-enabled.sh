# fails: walkthrough-done
# nyc's time sync started but not enabled: the next boot brings back the
# hardware clock, 8 s slow.
sudo systemctl start chrony@nyc
