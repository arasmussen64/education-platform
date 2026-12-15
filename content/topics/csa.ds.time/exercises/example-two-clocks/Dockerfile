# Two clocks (csa.ds.time's worked example): two PostgreSQL price databases
# (ams, nyc) that replicate to each other with pglogical and settle a
# conflict by the newer commit time, and four time servers. ams and nyc have
# clocks of their own (the network base's clock kit: machines/M/faketimerc
# and the sealed clock/hwclock): ams's is right, nyc's hardware clock is 8 s
# slow and its time sync isn't switched on. The time servers run on the real
# clock. shop-price and shop-db-wire are this topic's scenery (a copy in each
# lab that uses them), and clock-check is a copy of the paper base's
# (tools/tests/test_time_labs.py holds the copies equal).
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY scenery/shop-db-wire /usr/local/lib/shop/
COPY scenery/shop-price scenery/clock-check /usr/local/bin/
COPY scenery/shop-db-wire.service /etc/systemd/system/
COPY scenery/time.conf /tmp/time.conf
RUN chmod 755 /usr/local/lib/shop/* /usr/local/bin/shop-price /usr/local/bin/clock-check && chmod 644 /etc/systemd/system/shop-db-wire.service \
 && mkdir -p /var/lib/shop \
 && netlab enable \
 && for m in ams nyc; do \
      install -o postgres -g postgres -m 644 /tmp/time.conf /etc/netns/$m/postgresql/16/main/conf.d/time.conf; \
      sed -i '1i host all all 10.0.5.0/24 trust\nhost replication all 10.0.5.0/24 trust\nhost all all 127.0.0.1/32 trust' /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && rm /tmp/time.conf \
 && systemctl enable shop-db-wire.service \
 && systemctl disable chrony@nyc \
 && netlab seal /etc/netlab/topology /etc/netns/time*/chrony/chrony.conf /etc/netns/*/clock/hwclock /etc/netns/*/hosts \
      /etc/netns/ams/postgresql/16/main/conf.d/time.conf /etc/netns/nyc/postgresql/16/main/conf.d/time.conf \
      /usr/local/bin/shop-price /usr/local/bin/clock-check /usr/local/lib/shop/shop-db-wire
