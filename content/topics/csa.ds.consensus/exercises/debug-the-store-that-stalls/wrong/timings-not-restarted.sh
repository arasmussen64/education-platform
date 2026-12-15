# fails: timings-fit
# The files given the right timings and the app every member's address, with
# nothing restarted and no fifth member: the members still run 20 and 100.
until sudo test -e /var/lib/lab-booking/seeded; do sleep 1; done
for m in a1 a2 b1 b2; do
  on $m sed -i 's/^heartbeat-interval:.*/heartbeat-interval: 100/; s/^election-timeout:.*/election-timeout: 1500/' /etc/etcd/etcd.conf.yml
done
on office sed -i 's/^endpoints=.*/endpoints=10.7.1.11:2379,10.7.1.12:2379,10.7.2.11:2379,10.7.2.12:2379/' /etc/booking/store.conf
sudo systemctl restart booking-app@office
