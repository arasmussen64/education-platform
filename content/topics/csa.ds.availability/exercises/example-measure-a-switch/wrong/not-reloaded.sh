# fails: switch-is-cheaper
# The faster settings written into the file, and HAProxy never reloaded: it
# still runs the slow ones.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
