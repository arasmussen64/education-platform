# fails: sums-follow
# The copies written as a count of copies, so the word never cancels
# and the storage comes out as GB times copies.
sed -i '3s|___|readings/station/min|' ~/sheet.est
sed -i '6s|___|copies|' ~/sheet.est
sed -i '8s|___|60|' ~/sheet.est
sed -i '10s|___|86400 * 365|' ~/sheet.est
sed -i '11s|___|1000000000|' ~/sheet.est
sed -i '12s|___|GB|' ~/sheet.est
sed -i '15s|___|stored_all|' ~/sheet.est
