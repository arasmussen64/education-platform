# fails: time-sync-running
#!/bin/bash
echo +0 | sudo tee /etc/netns/ams/faketimerc > /dev/null
echo +0 | sudo tee /etc/netns/nyc/faketimerc > /dev/null
