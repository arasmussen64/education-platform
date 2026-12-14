# fails: holds-in-a-stutter
# A retry budget in the apps, and nothing else: the edge and the API
# machines still retry every try three times each.
on office sed -i 's/^BACKOFF_MS=.*/BACKOFF_MS=100/; s/^BACKOFF_CAP_MS=.*/BACKOFF_CAP_MS=1000/; s/^JITTER=.*/JITTER=full/; s/^RETRY_BUDGET=.*/RETRY_BUDGET=10/' /etc/shop/shoppers.conf
sudo systemctl restart shoppers@office
