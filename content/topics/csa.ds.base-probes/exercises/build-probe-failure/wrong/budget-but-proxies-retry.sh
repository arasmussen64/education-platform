# fails: not-flooded
#!/bin/bash
set -e
sudo sed -i 's/^RETRY_BUDGET=.*/RETRY_BUDGET=10/' /etc/netns/office/shop/shoppers.conf
sudo systemctl restart shoppers@office
