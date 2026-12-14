# fails: sums-follow
# An hour's 3,600 seconds where a minute's 60 belong.
sed -i '3s|___|readings/station/min|' ~/sheet.est
sed -i '6s|___|x|' ~/sheet.est
sed -i '8s|___|3600|' ~/sheet.est
sed -i '10s|___|86400 * 365|' ~/sheet.est
sed -i '11s|___|1000000000|' ~/sheet.est
sed -i '12s|___|GB|' ~/sheet.est
sed -i '15s|___|stored_all|' ~/sheet.est
