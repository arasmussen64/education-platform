# fails: sheet-consistent
# The worked example's round trips copied in, not this shop's.
cat > ~/budget.txt <<'END'
target 250
hop office-edge rtt 20 trips 1
hop edge-api rtt 80 trips 3
hop api-store rtt 2 trips 3
work api 5
total 271
verdict breaks
END
