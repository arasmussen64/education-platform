# Examples from the spec, worked out before the code:
#   "sessions" on the sample log -> ["Sessions: 5"]
#   "time": 15 + 30 + 25 + 25 + 30 = 125 minutes -> ["Time: 2 h 5 min"]
#   45 minutes -> "Time: 0 h 45 min"; no sessions -> "Time: 0 h 0 min"
#   "log 2026-01-13;Gymnopedie;40" -> 6 sessions, the last with minutes 40
#   "log 2026-01-13;Gymnopedie;ages" -> one "Not logged: ..." line, still 5
#   "timer" is not "time" -> ["Unknown command: timer"]


def sample_sessions():
    """Return the sample practice log, already loaded and cleaned: a list of sessions."""
    return [
        {"date": "2026-01-05", "piece": "Scales", "minutes": 15},
        {"date": "2026-01-05", "piece": "Minuet in G", "minutes": 30},
        {"date": "2026-01-08", "piece": "Minuet in G", "minutes": 25},
        {"date": "2026-01-10", "piece": "Gymnopedie", "minutes": 25},
        {"date": "2026-01-12", "piece": "Scales", "minutes": 30},
    ]


def time_line(sessions):
    """Return the line that gives all the sessions' time in hours and minutes."""
    total = 0
    for session in sessions:
        total += session["minutes"]
    return f"Time: {total // 60} h {total % 60} min"


def piece_lines(sessions, piece):
    """Return a line for each session on the piece, or one line saying there are none."""
    lines = []
    for session in sessions:
        if session["piece"] == piece:
            date = session["date"]
            minutes = session["minutes"]
            lines.append(f"{date}: {minutes} min")
    if len(lines) == 0:
        lines.append(f"Nothing logged for {piece}")
    return lines


def new_session(text):
    """Return the session that "date;piece;minutes" describes, or raise ValueError saying why not."""
    parts = text.split(";")
    if len(parts) != 3:
        raise ValueError("give date;piece;minutes")
    try:
        minutes = int(parts[2])
    except ValueError:
        raise ValueError("minutes must be a whole number")
    if minutes <= 0:
        raise ValueError("minutes must be above 0")
    return {"date": parts[0], "piece": parts[1], "minutes": minutes}


def log_session(sessions, text):
    """Add the session the text describes to the end of the log, and return what to tell the user."""
    try:
        session = new_session(text)
    except ValueError as error:
        return [f"Not logged: {error}"]
    # The one place in the tool that changes the log, and only once the
    # whole session is known to be good.
    sessions.append(session)
    piece = session["piece"]
    minutes = session["minutes"]
    return [f"Logged: {piece}, {minutes} min"]


def run_command(sessions, line):
    """Carry out one command on the log and return the lines to show. Only log changes the log."""
    if line == "":
        return []
    if line == "sessions":
        return [f"Sessions: {len(sessions)}"]
    if line == "time":
        return [time_line(sessions)]
    if line == "help":
        return ["Commands: sessions, time, piece NAME, log DATE;PIECE;MINUTES, help, done"]
    if line[:6] == "piece ":
        return piece_lines(sessions, line[6:])
    if line[:4] == "log ":
        return log_session(sessions, line[4:])
    return [f"Unknown command: {line}"]


def save_log(path, sessions):
    """Write the log to the file as CSV, header first, replacing what was there."""
    with open(path, "w") as f:
        f.write("date,piece,minutes\n")
        for session in sessions:
            date = session["date"]
            piece = session["piece"]
            minutes = session["minutes"]
            f.write(f"{date},{piece},{minutes}\n")


def main():
    """Take commands until done, then save the log."""
    sessions = sample_sessions()
    line = input("> ")
    while line != "":
        if line == "done":
            save_log("practice.csv", sessions)
            print(f"Saved {len(sessions)} sessions to practice.csv")
        for shown in run_command(sessions, line):
            print(shown)
        line = input("> ")


if __name__ == "__main__":
    main()
