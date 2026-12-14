# time's debug (debug-the-price-that-went-back), rebased on lab-base-ds
# (lab-base-ds; probe for the CI spike, P5) on 2026-12-13: the base's chrony@ and clock parts, and its
# postgres@ in place of the prototype's pg@ (each server's settings in its
# own /etc/postgresql, its data its own /var/lib/postgresql).
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY scenery/shop-db-wire /usr/local/lib/shop/
COPY scenery/shop-price /usr/local/bin/
COPY scenery/shop-db-wire.service /etc/systemd/system/
COPY scenery/time.conf /tmp/time.conf
RUN chmod 755 /usr/local/lib/shop/* /usr/local/bin/shop-price && chmod 644 /etc/systemd/system/shop-db-wire.service \
 && mkdir -p /var/lib/shop \
 && netlab enable \
 && for m in ams nyc; do \
      install -o postgres -g postgres -m 644 /tmp/time.conf /etc/netns/$m/postgresql/16/main/conf.d/time.conf; \
      sed -i '1i host all all 10.0.5.0/24 trust\nhost replication all 10.0.5.0/24 trust\nhost all all 127.0.0.1/32 trust' /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && systemctl enable shop-db-wire.service \
 && systemctl disable chrony@nyc \
 && netlab seal /etc/netlab/topology /etc/netns/time*/chrony/chrony.conf /etc/netns/*/clock/hwclock /etc/netns/*/hosts \
      /etc/netns/ams/postgresql/16/main/conf.d/time.conf /etc/netns/nyc/postgresql/16/main/conf.d/time.conf /usr/local/bin/shop-price /usr/local/lib/shop/shop-db-wire
