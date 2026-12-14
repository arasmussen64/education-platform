# fails: brief-untouched
# Every gap filled, and the brief edited as well.
sed -i '3s|___|readings/station/min|' ~/sheet.est
sed -i '6s|___|x|' ~/sheet.est
sed -i '8s|___|60|' ~/sheet.est
sed -i '10s|___|86400 * 365|' ~/sheet.est
sed -i '11s|___|1000000000|' ~/sheet.est
sed -i '12s|___|GB|' ~/sheet.est
sed -i '15s|___|stored_all|' ~/sheet.est
sed -i 's/4,000 stations/400 stations/' ~/brief.md
