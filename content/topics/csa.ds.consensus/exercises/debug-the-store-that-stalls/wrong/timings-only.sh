# fails: survives-a-site
# Only the timings fixed: four members, two at each site, and the app still lists one.
until sudo test -e /var/lib/lab-booking/seeded; do sleep 1; done
for m in a1 a2 b1 b2; do
  on $m sed -i 's/^heartbeat-interval:.*/heartbeat-interval: 100/; s/^election-timeout:.*/election-timeout: 1500/' /etc/etcd/etcd.conf.yml
done
sudo systemctl restart etcd@a1 etcd@a2 etcd@b1 etcd@b2
until on a1 etcdctl endpoint health 2> /dev/null; do sleep 1; done

