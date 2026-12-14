# fails: sound-left-alone
# E2 accused as well, by a reviewer who trusts nothing.
sed -i 's/^sum E1 ___ s$/sum E1 16 s/' ~/review.fal
sed -i 's/^finding E3 ___ because/finding E3 secure because/' ~/review.fal
sed -i 's/^___$/sound E4 because a time limit and a ticket already cover an answer that never comes/' ~/review.fal
sed -i 's/^finding E5 ___ because/finding E5 latency because/' ~/review.fal
sed -i 's/^finding E7 ___ because/finding E7 administrator because/' ~/review.fal
sed -i 's/^finding E8 cost because ___$/finding E8 cost because every beat pays a whole handshake on a metered link/' ~/review.fal
sed -i 's/^sound E2 because/finding E2 topology because/' ~/review.fal
