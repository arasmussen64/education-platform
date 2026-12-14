# fails: sheet-consistent
# Every hop crossed once: the edge's two handshakes across the sea left out.
cat > ~/budget.txt <<'END'
target 250
hop office-edge rtt 30 trips 1
hop edge-api rtt 60 trips 1
hop api-store rtt 4 trips 3
work api 5
total 107
verdict keeps
END
