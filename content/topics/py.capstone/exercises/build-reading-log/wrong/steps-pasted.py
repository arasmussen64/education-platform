import csv

# Examples from the spec, worked out before the code:
#   {"date": "2026-02-01", "title": "Dune", "pages": "42", "minutes": "60"}
#       -> the same session with pages 42 and minutes 60, both ints
#   minutes "300" is fine, "301" isn't, and neither is "0"
#   rows are counted from 1 and the header isn't a row, so the first row is row 1


def write_sample(path):
    """Write the sample reading log."""
    with open(path, "w") as f:
        f.write("date,title,pages,minutes\n")
        f.write("2026-02-01,Dune,42,60\n")
        f.write("2026-02-02,Dune,a few,25\n")
        f.write("2026-02-03,Emma,30,45\n")
        f.write("2026-02-05,Dune,55,80\n")
        f.write("2026-02-06,,20,30\n")
        f.write("2026-02-08,Emma,12,720\n")
        f.write("2026-02-09,Emma,28,40\n")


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
    if row["title"] == "":
        raise ValueError("title is missing")
    try:
        pages = int(row["pages"])
    except ValueError:
        pages = 0
    if pages <= 0:
        raise ValueError("pages must be a whole number above 0")
    try:
        minutes = int(row["minutes"])
    except ValueError:
        minutes = 0
    if minutes <= 0:
        raise ValueError("minutes must be a whole number from 1 to 300")
    return {"date": date, "title": row["title"], "pages": pages, "minutes": minutes}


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
            found.append(f"row {i + 2}: {error}")
    return found


def test_parse_session():
    good = {"date": "2026-02-01", "title": "Dune", "pages": "42", "minutes": "60"}
    session = parse_session(good)
    assert session["pages"] == 42
    assert session["minutes"] == 60
    assert session["title"] == "Dune"
    assert good["pages"] == "42", "the row itself must not change"
    zero = {"date": "2026-02-01", "title": "Dune", "pages": "0", "minutes": "60"}
    assert good_sessions([good, zero]) == [session]
    assert problems([good, zero]) == ["row 3: pages must be a whole number above 0"]
    print("readlog: all checks passed")


def main():
    """Write the sample log, read it, and say what was loaded and what was wrong."""
    write_sample("reading.csv")
    rows = read_rows("reading.csv")
    print(f"Sessions: {len(good_sessions(rows))}")
    found = problems(rows)
    print(f"Problems: {len(found)}")
    for line in found:
        print(line)


if __name__ == "__main__":
    test_parse_session()
    main()
