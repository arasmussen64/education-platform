playing = "Ada"
waiting = "Bob"
turns = 0
print(playing, waiting, turns)
spare = playing
playing = waiting
waiting = spare
turns = turns + 1
print(playing, waiting, turns)
