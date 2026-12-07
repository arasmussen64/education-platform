import csv

# Examples from the spec, worked out before the code:
#   {"date": "2026-01-05", "piece": "Scales", "minutes": "15", "tempo": "80"}
#       -> the same session with minutes 15 and tempo 80, both ints
#   tempo "40" and "200" are fine; "39" and "201" aren't
#   the header is line 1 of the file, so the first row is line 2
#   total_minutes of no sessions is 0


def write_sample(path):
    """Write the sample practice log."""
    with open(path, "w") as f:
        f.write("date,piece,minutes,tempo\n")
        f.write("2026-01-05,Scales,15,80\n")
        f.write("2026-01-05,Minuet in G,30,96\n")
        f.write("2026-01-06,Minuet in G,half an hour,96\n")
        f.write("2026-01-07,Scales,10,220\n")
        f.write("2026/01/08,Minuet in G,25,100\n")
        f.write("2026-01-09,,20,90\n")
        f.write("2026-01-10,Gymnopedie,25,66\n")


def read_rows(path):
    """Return the file's rows as a list of dictionaries, or [] if there's no such file."""
    try:
        with open(path) as f:
            return list(csv.DictReader(f))
    except FileNotFoundError:
        return []


def whole_number(text):
    """Return text as an int, or 0 when it isn't a whole number."""
    try:
        return int(text)
    except ValueError:
        return 0


def parse_session(row):
    """Return the row as a session with real numbers, or raise ValueError saying what's wrong."""
    date = row["date"]
    if len(date) != 10 or date[4] != "-" or date[7] != "-":
        raise ValueError("date must look like 2026-03-07")
    if row["piece"] == "":
        raise ValueError("piece is missing")
    minutes = whole_number(row["minutes"])
    if minutes <= 0:
        raise ValueError("minutes must be a whole number above 0")
    tempo = whole_number(row["tempo"])
    if tempo < 40 or tempo > 200:
        raise ValueError("tempo must be a whole number from 40 to 200")
    return {"date": date, "piece": row["piece"], "minutes": minutes, "tempo": tempo}


def good_sessions(rows):
    """Return a session for every row that has nothing wrong with it, in order."""
    sessions = []
    for row in rows:
        try:
            sessions.append(parse_session(row))
        except ValueError:
            continue
    return sessions


def problems(rows):
    """Return a line of text for every bad row: its line in the file, and what's wrong."""
    found = []
    for i in range(len(rows)):
        try:
            parse_session(rows[i])
        except ValueError as error:
            # The header is line 1, so the row at position 0 is line 2.
            found.append(f"line {i + 2}: {error}")
    return found


def total_minutes(sessions):
    """Return the minutes of all the sessions added up."""
    total = 0
    for session in sessions:
        total += session["minutes"]
    return total


def test_parse_session():
    good = {"date": "2026-01-05", "piece": "Scales", "minutes": "15", "tempo": "80"}
    session = parse_session(good)
    assert session["minutes"] == 15
    assert session["tempo"] == 80
    assert good["minutes"] == "15", "the row itself must not change"
    slow = {"date": "2026-01-05", "piece": "Scales", "minutes": "15", "tempo": "40"}
    assert parse_session(slow)["tempo"] == 40, "tempo 40 is still allowed"
    fast = {"date": "2026-01-05", "piece": "Scales", "minutes": "15", "tempo": "201"}
    assert good_sessions([good, fast]) == [session]
    assert problems([good, fast]) == ["line 3: tempo must be a whole number from 40 to 200"]
    assert total_minutes([session, session]) == 30
    assert total_minutes([]) == 0
    print("practice: all checks passed")


def main():
    """Write the sample log, read it, and say what was loaded and what was wrong."""
    write_sample("practice.csv")
    rows = read_rows("practice.csv")
    sessions = good_sessions(rows)
    print(f"Sessions: {len(sessions)}")
    print(f"Minutes: {total_minutes(sessions)}")
    found = problems(rows)
    print(f"Problems: {len(found)}")
    for line in found:
        print(line)


if __name__ == "__main__":
    test_parse_session()
    main()
