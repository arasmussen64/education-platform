# fails: sheet-consistent
# The verdict doesn't follow: 227 ms is within a target of 250.
cat > ~/budget.txt <<'END'
target 250
hop office-edge rtt 30 trips 1
hop edge-api rtt 60 trips 3
hop api-store rtt 4 trips 3
work api 5
total 227
verdict breaks
END
