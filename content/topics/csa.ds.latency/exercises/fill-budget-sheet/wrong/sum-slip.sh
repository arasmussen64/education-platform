# fails: sheet-consistent
# A slip in the sum: the total isn't what the sheet's own lines add up to.
cat > ~/budget.txt <<'END'
target 250
hop office-edge rtt 30 trips 1
hop edge-api rtt 60 trips 3
hop api-store rtt 4 trips 3
work api 5
total 217
verdict keeps
END
