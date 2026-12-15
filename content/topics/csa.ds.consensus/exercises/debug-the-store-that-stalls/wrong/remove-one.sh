# fails: survives-a-site
# Timings fixed, and b2 taken out to make an odd number: three members, two at North.
until sudo test -e /var/lib/lab-booking/seeded; do sleep 1; done
for m in a1 a2 b1 b2; do
  on $m sed -i 's/^heartbeat-interval:.*/heartbeat-interval: 100/; s/^election-timeout:.*/election-timeout: 1500/' /etc/etcd/etcd.conf.yml
done
sudo systemctl restart etcd@a1 etcd@a2 etcd@b1 etcd@b2
until on a1 etcdctl endpoint health 2> /dev/null; do sleep 1; done

id=$(on a1 etcdctl member list | awk -F', ' '$3 == "b2" {print $1}')
on a1 etcdctl member remove $id
sudo systemctl disable --now etcd@b2
on office sed -i 's/^endpoints=.*/endpoints=10.7.1.11:2379,10.7.1.12:2379,10.7.2.11:2379/' /etc/booking/store.conf
sudo systemctl restart booking-app@office
