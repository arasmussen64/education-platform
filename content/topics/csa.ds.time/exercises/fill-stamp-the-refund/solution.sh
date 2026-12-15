#!/bin/bash
# The reference fill. sed -i changes the file in place: '/^event t3 /s/A/B/'
# replaces A with B on the line that starts "event t3 ".
#   t3: a receive: max(till's 2, m2's 5) + 1 = 6
#   t4: a send: 6 + 1 = 7; vector: one more of till's own: 4,4
#   b2: a receive: max(bank's 1, m1's 2) + 1 = 3; vector: the bigger in each
#       place of 0,1 and 2,0 is 2,1, then bank's own + 1: 2,2
#   b3: a local event after it: 4.  b4: a send: 5
#   b5: a receive: max(5, m3's 7) + 1 = 8; vector: the bigger of 2,4 and 4,4
#       in each place, 4,4, then bank's own + 1: 4,5
#   t2 and b1: neither happened before the other (b1 is before the bank
#   heard from the till), so concurrent.
f=~/refund/refund.txt
sed -i '/^event t3 /s/___/6/' $f
sed -i '/^event t4 /s/___  ___/7  4,4/' $f
sed -i '/^event b2 /s/___  ___/3  2,2/' $f
sed -i '/^event b3 /s/___/4/' $f
sed -i '/^event b4 /s/___/5/' $f
sed -i '/^event b5 /s/___  ___/8  4,5/' $f
sed -i 's/^___ t2 b1/concurrent t2 b1/' $f
