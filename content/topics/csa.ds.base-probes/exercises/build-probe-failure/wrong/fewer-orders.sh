# fails: settings-kept
#!/bin/bash
set -e
sudo sed -i 's/^RATE=.*/RATE=40/' /etc/netns/office/shop/shoppers.conf
sudo systemctl restart shoppers@office
