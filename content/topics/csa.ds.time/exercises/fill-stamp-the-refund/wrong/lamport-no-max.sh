# fails: lamport
# Each receive's Lamport time is the machine's own count plus one: the
# message's count is never looked at.
f=~/refund/refund.txt
sed -i '/^event t3 /s/___/3/' $f
sed -i '/^event t4 /s/___  ___/4  4,4/' $f
sed -i '/^event b2 /s/___  ___/2  2,2/' $f
sed -i '/^event b3 /s/___/3/' $f
sed -i '/^event b4 /s/___/4/' $f
sed -i '/^event b5 /s/___  ___/5  4,5/' $f
sed -i 's/^___ t2 b1/concurrent t2 b1/' $f
