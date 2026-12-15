# fails: reads
# Every stamp filled, but the pair's word left as the gap.
f=~/refund/refund.txt
sed -i '/^event t3 /s/___/6/' $f
sed -i '/^event t4 /s/___  ___/7  4,4/' $f
sed -i '/^event b2 /s/___  ___/3  2,2/' $f
sed -i '/^event b3 /s/___/4/' $f
sed -i '/^event b4 /s/___/5/' $f
sed -i '/^event b5 /s/___  ___/8  4,5/' $f
