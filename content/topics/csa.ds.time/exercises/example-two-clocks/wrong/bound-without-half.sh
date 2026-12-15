# fails: walkthrough-done
# nyc's time sync mended, and the bound worked out with the whole round
# trip, not half of it: about twice chrony's own bound.
sudo systemctl enable --now chrony@nyc
mkdir -p ~/example
until on ams chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.001 { ok = 1 } END { exit !ok }'; do sleep 1; done
until on ams chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.001 { s = $5 < 0 ? -$5 : $5; printf "%.2f\n", (s + $12 + $11) * 1000; ok = 1 } END { exit !ok }' > ~/example/ams-bound.txt; do sleep 1; done
