# fails: service-running
# Wrong: started the service but didn't enable it, so it won't come back
# after a reboot.
sudo systemctl start shop-api
