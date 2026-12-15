# fails: no-gaps
# Wrong: run with the gaps still in; the script's shebang and strict line
# are broken and the ... remain.
~/bin/deploy 1.4.0 || true
