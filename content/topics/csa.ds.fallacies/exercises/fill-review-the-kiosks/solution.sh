# The six gaps filled with sed, one substitution a gap; in the lab you
# would type each one in nano. 20 MB is 160 megabits, which at 10 Mbit/s
# takes 16 seconds.
sed -i 's/^sum E1 ___ s$/sum E1 16 s/' ~/review.fal
sed -i 's/^finding E3 ___ because/finding E3 secure because/' ~/review.fal
sed -i 's/^___$/sound E4 because a time limit and a ticket already cover an answer that never comes/' ~/review.fal
sed -i 's/^finding E5 ___ because/finding E5 latency because/' ~/review.fal
sed -i 's/^finding E7 ___ because/finding E7 administrator because/' ~/review.fal
sed -i 's/^finding E8 cost because ___$/finding E8 cost because every beat pays a whole handshake on a metered link/' ~/review.fal
design-check reads ~/review.fal
design-check complete ~/review.fal
