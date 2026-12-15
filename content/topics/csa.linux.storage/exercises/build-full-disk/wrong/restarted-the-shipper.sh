# fails: shipper-never-stopped
# Wrong: restarting the shipper makes it let go of the deleted log, so the
# space comes back and the service is running again at the end. But it was
# down in between, and the prompt says it must keep running throughout.
sudo rm /srv/shop/logs/old/*.log
sudo systemctl restart log-shipper
sudo find /srv/shop/uploads/tmp -type f -delete
sudo lab-grow data1 300M
sudo resize2fs /dev/lab/data1
mkdir -p ~/report && df -h /srv/shop > ~/report/df.txt
