# The review, written into ~/review.fal in one go. "cat > FILE <<'END'"
# writes the lines up to END into FILE. In the lab you would type it in
# nano, element by element, running "design-check reads" as you go.
cat > ~/review.fal <<'END'
# Seatly, reviewed for what each element lets a reader see.
sound E1 because an old seat map only costs a second look when the seat is bought
finding E2 stale because the decision to sell rests on a copy that can be behind
sum E2 10 purchases
finding E3 own-write because the member can be shown the address they just replaced
finding E4 backwards because one refresh can land on a copy further behind than the last
finding E5 order because a fresh reply can show before the comment it answers
finding E6 waits because a counter gains nothing from waiting for the far cities
sum E6 204 ms
finding E7 both because when the cities lose touch each request must refuse or go stale
sound E8 because money needs the latest balance and refusing is the safe failure
finding E9 waits because a weekly list is paid for as if it changed every second
sum E9 3000 units
sound E10 because the token makes every copy at least as new as the member's write
END
design-check reads ~/review.fal
design-check complete ~/review.fal
