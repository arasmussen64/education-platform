# fails: catalog-stale
# The catalog's copies made fresh for an hour, instead of served when the catalog fails.
# Otherwise the reference fix: four lines in three files, each changed with sed -i
# (in the lab, nano does the same).
set -e
# 1. The recommendations fallback named a file that isn't there, so nginx's
#    error page answered 404 and shop-web failed the page.
on edge sed -i 's|/fallback/recommended.html|/fallback/recs.html|' /etc/nginx/sites-enabled/gateway
# 2. Stored copies only for the catalog's own error answers: a stopped
#    catalog (error) and a hung one (timeout) never got one.
on edge sed -i 's|proxy_cache catalog;|proxy_cache catalog; proxy_ignore_headers Cache-Control Expires; proxy_cache_valid 200 1h;|' /etc/nginx/sites-enabled/gateway
# 3. Sign-in failed open: when it couldn't answer, account pages were served
#    anyway. With the line gone, an unanswered check is a 500: closed.
on edge sed -i '/error_page 500 502 503 504 = @account-anyway;/d' /etc/nginx/sites-enabled/shop
on edge nginx -t
sudo systemctl reload nginx@edge
# 4. A DISABLED flag is answered with no value, so shop-web used its code's
#    default, open. ENABLED, its defaultVariant (paused) is the answer.
on flags sed -i 's/"state": "DISABLED"/"state": "ENABLED"/' /etc/flagd/flags.json
