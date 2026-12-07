# Examples from the spec, worked out before the code:
#   "count" on the sample log -> ["Hikes: 9"]
#   "trail Lake Shore" -> three lines; "trail Nowhere" -> ["No hikes on Nowhere"]
#   "add 2026-06-06,Mill Lane,7.2,98" -> the log has 10 hikes, the last with km 7.2
#   "add 2026-06-06,Mill Lane,far,98" -> one "Not added: ..." line, still 9 hikes
#   "totals" is not "total" -> ["Unknown command: totals"]
#   "" -> [], nothing to say


def sample_hikes():
    """Return the sample log, already loaded and cleaned: a list of hikes."""
    return [
        {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150},
        {"date": "2026-03-21", "trail": "Lake Shore", "km": 5.5, "minutes": 80},
        {"date": "2026-04-04", "trail": "Ridge Loop", "km": 8.4, "minutes": 160},
        {"date": "2026-04-18", "trail": "Summit Path", "km": 12.5, "minutes": 290},
        {"date": "2026-04-25", "trail": "Lake Shore", "km": 6.0, "minutes": 95},
        {"date": "2026-05-02", "trail": "Lake Shore", "km": 5.5, "minutes": 77},
        {"date": "2026-05-09", "trail": "Mill Lane", "km": 7.2, "minutes": 100},
        {"date": "2026-05-16", "trail": "Ridge Loop", "km": 8.4, "minutes": 140},
        {"date": "2026-05-30", "trail": "Mill Lane", "km": 7.2, "minutes": 104},
    ]


def total_km(hikes):
    """Return the km of all the hikes added up."""
    total = 0.0
    for hike in hikes:
        total += hike["km"]
    return total


def trail_lines(hikes, trail):
    """Return a line for each hike on the trail, or one line saying there are none."""
    lines = []
    for hike in hikes:
        if hike["trail"] == trail:
            date = hike["date"]
            km = hike["km"]
            minutes = hike["minutes"]
            lines.append(f"{date}: {km:.1f} km in {minutes} min")
    if len(lines) == 0:
        lines.append(f"No hikes on {trail}")
    return lines


def new_hike(text):
    """Return the hike that "date,trail,km,minutes" describes, or raise ValueError saying why not."""
    parts = text.split(",")
    if len(parts) != 4:
        raise ValueError("give date,trail,km,minutes")
    # float() and int() raise a ValueError of their own for text that isn't
    # a number. Its message is written for programmers, so it's swapped
    # here for one written for the person typing.
    try:
        km = float(parts[2])
        minutes = int(parts[3])
    except ValueError:
        raise ValueError("km must be a number and minutes a whole number")
    if km <= 0 or minutes <= 0:
        raise ValueError("km and minutes must be above 0")
    return {"date": parts[0], "trail": parts[1], "km": km, "minutes": minutes}


def add_hike(hikes, text):
    """Add the hike the text describes to the end of the log, and return what to tell the user."""
    try:
        hike = new_hike(text)
    except ValueError as error:
        return [f"Not added: {error}"]
    # The one place in the tool that changes the log, and only once the
    # whole hike is known to be good.
    hikes.append(hike)
    trail = hike["trail"]
    km = hike["km"]
    return [f"Added: {trail}, {km:.1f} km"]


def run_command(hikes, line):
    """Carry out one command on the log and show its lines."""
    if line == "":
        shown = []
    elif line == "count":
        shown = [f"Hikes: {len(hikes)}"]
    elif line == "total":
        shown = [f"Distance: {total_km(hikes):.1f} km"]
    elif line == "help":
        shown = ["Commands: count, total, trail NAME, add DATE,TRAIL,KM,MINUTES, help, quit"]
    elif line[:6] == "trail ":
        shown = trail_lines(hikes, line[6:])
    elif line[:4] == "add ":
        shown = add_hike(hikes, line[4:])
    else:
        shown = [f"Unknown command: {line}"]
    for text in shown:
        print(text)
    return []


def save_log(path, hikes):
    """Write the log to the file as CSV, header first, replacing what was there."""
    with open(path, "w") as f:
        f.write("date,trail,km,minutes\n")
        for hike in hikes:
            date = hike["date"]
            trail = hike["trail"]
            km = hike["km"]
            minutes = hike["minutes"]
            f.write(f"{date},{trail},{km},{minutes}\n")


def main():
    """Take commands until quit, then save the log."""
    hikes = sample_hikes()
    while True:
        line = input("> ")
        if line == "quit":
            break
        for shown in run_command(hikes, line):
            print(shown)
    save_log("hikes.csv", hikes)
    print(f"Saved {len(hikes)} hikes to hikes.csv")


if __name__ == "__main__":
    main()
