# The review, written into ~/review.fal in one go. "cat > FILE <<'END'"
# writes the lines up to END into FILE. In the lab you would type it in
# nano, element by element, running "design-check reads" as you go.
cat > ~/review.fal <<'END'
# Citybike, reviewed against the eight fallacies.
finding E1 reliable because the dock waits for an answer with no time limit
finding E2 topology because the address is fixed in firmware and the API will move
finding E3 latency because 41 calls one after another each pay the round trip
sum E3 2.46 s
sound E4 because a limit and a plain message cover a lost answer
finding E5 bandwidth because forty logs at once must share one slow mobile link
sum E5 80 min
finding E6 secure because the operator and anyone on its network can read it
sound E7 because the name with a short TTL follows the database when it moves
finding E8 administrator because the operator changes its network without our change board
finding E9 cost because each beat pays a whole handshake on a metered link
sum E9 535.68 MB
sound E10 because the tunnel hides the traffic and each service still checks
finding E11 homogeneous because the partner's software is not ours and may format differently
finding E12 topology because stations are added later and the file never learns
finding E13 reliable because one lost message loses the return and nothing sends again
sound E14 because the calls are counted against a target and measured live
END
design-check reads ~/review.fal
design-check complete ~/review.fal
