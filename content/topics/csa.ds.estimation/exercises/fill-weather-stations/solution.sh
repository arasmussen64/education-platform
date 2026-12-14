# Each gap filled, one sed line a gap: sed -i 'Ns|___|WORDS|' FILE puts
# WORDS in place of ___ on line N of FILE. In the lab you would type the
# words in nano.
#
# A reading a minute from each station: readings/station/min. Three
# copies are a plain ratio: x. A minute is 60 seconds, so a rate per
# minute divided by 60 is a rate per second. A year is 86,400 x 365
# seconds, and a GB is 1,000,000,000 bytes. The storage question asks
# for copies included, so its answer is stored_all.
sed -i '3s|___|readings/station/min|' ~/sheet.est
sed -i '6s|___|x|' ~/sheet.est
sed -i '8s|___|60|' ~/sheet.est
sed -i '10s|___|86400 * 365|' ~/sheet.est
sed -i '11s|___|1000000000|' ~/sheet.est
sed -i '12s|___|GB|' ~/sheet.est
sed -i '15s|___|stored_all|' ~/sheet.est
sheet-check reads ~/sheet.est
sheet-check sums ~/sheet.est
