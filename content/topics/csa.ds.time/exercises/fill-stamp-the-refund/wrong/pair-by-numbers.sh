# fails: pairs
# t2's Lamport time (2) is bigger than b1's (1), so b1 is called first:
# a smaller number says nothing about order.
f=~/refund/refund.txt
sed -i '/^event t3 /s/___/6/' $f
sed -i '/^event t4 /s/___  ___/7  4,4/' $f
sed -i '/^event b2 /s/___  ___/3  2,2/' $f
sed -i '/^event b3 /s/___/4/' $f
sed -i '/^event b4 /s/___/5/' $f
sed -i '/^event b5 /s/___  ___/8  4,5/' $f
sed -i 's/^___ t2 b1/order b1 t2/' $f
