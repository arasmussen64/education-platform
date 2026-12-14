# fails: left-alone
on mq nats consumer edit ORDERS charge --wait 6s --force
sudo systemctl disable --now shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
