# fails: switch-is-cheaper
# The walkthrough's hang, and app1 never woken: HAProxy has taken it out and
# the standby answers everything, with no standby left behind it.
sudo systemctl kill -s SIGSTOP shop-app@app1
