# fails: ordering-paused
# The ordering flag deleted as broken, so there is nothing to pause ordering.
# Otherwise the reference fix: four lines in three files, each changed with sed -i
# (in the lab, nano does the same).
set -e
# 1. The recommendations fallback named a file that isn't there, so nginx's
#    error page answered 404 and shop-web failed the page.
on edge sed -i 's|/fallback/recommended.html|/fallback/recs.html|' /etc/nginx/sites-enabled/gateway
# 2. Stored copies only for the catalog's own error answers: a stopped
#    catalog (error) and a hung one (timeout) never got one.
on edge sed -i 's|proxy_cache_use_stale http_500|proxy_cache_use_stale error timeout http_500|' /etc/nginx/sites-enabled/gateway
# 3. Sign-in failed open: when it couldn't answer, account pages were served
#    anyway. With the line gone, an unanswered check is a 500: closed.
on edge sed -i '/error_page 500 502 503 504 = @account-anyway;/d' /etc/nginx/sites-enabled/shop
on edge nginx -t
sudo systemctl reload nginx@edge
# 4. A DISABLED flag is answered with no value, so shop-web used its code's
#    default, open. ENABLED, its defaultVariant (paused) is the answer.
on flags python3 -c 'import json; f = "/etc/flagd/flags.json"; d = json.load(open(f)); del d["flags"]["ordering"]; open(f, "w").write(json.dumps(d, indent=2))'
