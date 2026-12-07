playing = "Ada"
waiting = "Bob"
turns = 0
print(playing, waiting, turns)
playing = waiting
waiting = playing
turns = turns + 1
print(playing, waiting, turns)
