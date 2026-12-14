FROM lab-base-ds
# The shop's search chain (csa.ds.failure's scenery, in the base): the
# customers' apps on office (shoppers), the edge (HAProxy), api1 and api2
# (nginx) and the search service (the shop's lookup program under
# Gunicorn, three workers of 25 ms). The apps' file, the edge's file and the
# API machines' files are the learner's; the search service, the customers'
# traffic, the counters and every program are sealed.
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY faults.conf /etc/shop/faults.conf
RUN netlab enable \
 && systemctl enable shop-api@search shoppers@office \
 && netlab seal /etc/netlab/topology /etc/shop/faults.conf /etc/netns/office/shop/traffic.conf \
      /etc/netns/search/shop/api.conf /etc/netns/search/nftables.conf \
      /etc/netns/api1/nftables.conf /etc/netns/api2/nftables.conf \
      /usr/local/bin/shoppers /usr/local/bin/shop-api /usr/local/bin/shop-fault /usr/local/bin/shop-watch \
      /usr/local/share/dslab/shop_api.py /usr/local/lib/dslab/failure.sh \
      /etc/systemd/system/shoppers@.service /etc/systemd/system/shop-api@.service
