# failure's build (build-search-survives-a-stutter's prototype, version 2,
# still with the stock numbers: 100 orders a second at a stock service of 4
# workers), rebased on lab-base-ds for the CI spike (P5): Gunicorn comes from
# the base; the stock service, the shoppers and the measuring tools are this
# topic's scenery, in its own folder (scenery/).
FROM lab-base-ds
COPY scenery/stock.py /usr/local/lib/shop/stock.py
COPY scenery/stock scenery/shoppers scenery/stock-stutter scenery/stock-blip scenery/shop-watch scenery/chk-measure /usr/local/bin/
COPY scenery/stock@.service scenery/shoppers@.service /etc/systemd/system/
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN chmod 755 /usr/local/bin/stock /usr/local/bin/shoppers /usr/local/bin/stock-stutter /usr/local/bin/stock-blip /usr/local/bin/shop-watch /usr/local/bin/chk-measure \
 && chmod 644 /usr/local/lib/shop/stock.py /etc/systemd/system/stock@.service /etc/systemd/system/shoppers@.service \
 && mkdir -p /etc/shop \
 && netlab enable && systemctl enable stock@stock shoppers@office \
 && netlab seal /etc/netns/stock/shop/stock.conf /usr/local/lib/shop/stock.py /usr/local/bin/shoppers /usr/local/bin/stock /usr/local/bin/chk-measure /etc/netns/stock/nftables.conf /etc/netns/api1/nftables.conf /etc/netns/api2/nftables.conf
