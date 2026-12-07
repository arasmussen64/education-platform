import csv

# Examples from the spec, worked out before the code:
#   {"date": "2026-03-07", "trail": "Ridge Loop", "km": "8.4", "minutes": "150"}
#       -> the same hike with km 8.4 (a float) and minutes 150 (an int)
#   km "far" -> ValueError: km must be a number above 0
#   km "0"   -> the same error: 0 is a number, but not above 0
#   the header is line 1 of the file, so the first row is line 2


def write_sample(path):
    """Write the sample hiking log."""
    with open(path, "w") as f:
        f.write("date,trail,km,minutes\n")
        f.write("2026-03-07,Ridge Loop,8.4,150\n")
        f.write("2026-03-21,Lake Shore,5.5,80\n")
        f.write("2026-04-04,Ridge Loop,far,160\n")
        f.write("2026-04-18,Summit Path,12.5,290\n")
        f.write("2026-04-25,,6.0,95\n")
        f.write("2026-05-02,Lake Shore,5.5,77\n")
        f.write("26-05-09,Mill Lane,7.2,100\n")
        f.write("2026-05-16,Ridge Loop,8.4,2h20\n")
        f.write("2026-05-30,Mill Lane,7.2,104\n")


def read_rows(path):
    """Return the file's rows as a list of dictionaries, or [] if there's no such file."""
    try:
        with open(path) as f:
            return list(csv.DictReader(f))
    except FileNotFoundError:
        return []


def parse_hike(row):
    """Return the row as a hike with real numbers, or raise ValueError saying what's wrong."""
    date = row["date"]
    if len(date) != 10 or date[4] != "-" or date[7] != "-":
        raise ValueError("date must look like 2026-03-07")
    # Text that isn't a number at all is treated like 0, and the check
    # after it turns both away with the same message.
    try:
        km = float(row["km"])
    except ValueError:
        km = 0
    if km <= 0:
        raise ValueError("km must be a number above 0")
    try:
        minutes = int(row["minutes"])
    except ValueError:
        minutes = 0
    if minutes <= 0:
        raise ValueError("minutes must be a whole number above 0")
    if row["trail"] == "":
        raise ValueError("trail is missing")
    return {"date": date, "trail": row["trail"], "km": km, "minutes": minutes}


def good_hikes(rows):
    """Return a hike for every row that has nothing wrong with it, in order."""
    hikes = []
    for row in rows:
        try:
            hikes.append(parse_hike(row))
        except ValueError:
            continue
    return hikes


def problems(rows):
    """Return a line of text for every bad row: its line in the file, and what's wrong."""
    found = []
    for i in range(len(rows)):
        try:
            parse_hike(rows[i])
        except ValueError as error:
            # The header is line 1, so the row at position 0 is line 2.
            found.append(f"line {i + 2}: {error}")
    return found


def test_parse_hike():
    good = {"date": "2026-03-07", "trail": "Ridge Loop", "km": "8.4", "minutes": "150"}
    hike = parse_hike(good)
    assert hike["km"] == 8.4
    assert hike["minutes"] == 150
    assert hike["trail"] == "Ridge Loop"
    assert good["km"] == "8.4", "the row itself must not change"
    zero = {"date": "2026-03-07", "trail": "Ridge Loop", "km": "0", "minutes": "150"}
    assert good_hikes([good, zero]) == [hike]
    assert problems([good, zero]) == ["line 3: km must be a number above 0"]
    print("hikelog: all checks passed")


def main():
    """Write the sample log, read it, and say what was loaded and what was wrong."""
    write_sample("hikes.csv")
    rows = read_rows("hikes.csv")
    print(f"Hikes: {len(good_hikes(rows))}")
    found = problems(rows)
    print(f"Problems: {len(found)}")
    for line in found:
        print(line)


if __name__ == "__main__":
    test_parse_hike()
    main()
