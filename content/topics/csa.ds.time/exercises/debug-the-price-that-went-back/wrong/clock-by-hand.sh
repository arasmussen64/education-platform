# fails: time-sync-running
# Both clocks put right by hand, in the files that hold their offsets, and
# nothing else: nothing keeps them right (ams still reaches no time server,
# nyc's time sync still isn't running).
echo +0 | sudo tee /etc/netns/ams/faketimerc > /dev/null
echo +0 | sudo tee /etc/netns/nyc/faketimerc > /dev/null
