# One worker and its customers (csa.ds.concurrency's worked example). The
# shop's API, loadtest and sheet-check are the base's scenery.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN printf 'URL=http://10.0.9.10:8000/order\n' > /etc/shop/loadtest.conf \
 && netlab enable \
 && systemctl enable shop-api@api \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-api /usr/local/share/dslab/shop_api.py \
      /usr/local/bin/loadtest /etc/shop/loadtest.conf /usr/local/bin/sheet-check
