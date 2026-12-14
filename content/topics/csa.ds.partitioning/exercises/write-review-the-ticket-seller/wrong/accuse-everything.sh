# fails: sound-left-alone
# A careful-looking review that accuses the sound elements too: E3, E9 and E12 called hot keys.
cat > ~/review.fal <<'END'
# Ticketline, reviewed for its partitions.
finding E1 hot-key because one event on its sale morning takes nearly every order
sum E1 9 x
cure E1 write-sharding
finding E2 monotonic because every new scan has the latest time and lands on the last node
cure E2 compound-key
finding E3 hot-key because a random id per user spreads evenly and is what the page asks by
cure E3 write-sharding
finding E4 modulo because changing the divisor from 8 to 10 sends most sessions elsewhere
sum E4 80 %
cure E4 hash-ring
finding E5 low-cardinality because four status values can never make more than four partitions
cure E5 new-key
finding E6 scatter because the page asks by customer and the table is split by event
cure E6 new-key
sound E7 because thousands of venues are read about equally and each map is small
finding E8 oversize because one organiser's year of records outgrows what one key may hold
sum E8 36 GB
cure E8 compound-key
finding E9 hot-key because order ids are many and even and lookups name the id
cure E9 write-sharding
finding E10 hot-key because every sale in the country adds one to the same single key
cure E10 write-sharding
sound E11 because a ring with many points per node moves about a tenth of the keys
finding E12 hot-key because the sensor comes first in the key so time only orders one sensor's rows
cure E12 write-sharding
END
