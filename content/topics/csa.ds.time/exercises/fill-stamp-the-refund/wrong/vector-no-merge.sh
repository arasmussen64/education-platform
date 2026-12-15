# fails: vector
# Each receive adds one to the machine's own number and never takes the
# message's numbers.
f=~/refund/refund.txt
sed -i '/^event t3 /s/___/6/' $f
sed -i '/^event t4 /s/___  ___/7  2,0/' $f
sed -i '/^event b2 /s/___  ___/3  0,2/' $f
sed -i '/^event b3 /s/___/4/' $f
sed -i '/^event b4 /s/___/5/' $f
sed -i '/^event b5 /s/___  ___/8  0,5/' $f
sed -i 's/^___ t2 b1/concurrent t2 b1/' $f
