import csv

# The spec: a garden's harvest log has the columns date,crop,grams,bed.
# A row is good when the crop isn't empty, the grams are a whole number
# above 0, and the bed is a whole number from 1 to 4. Keep the good rows as
# pickings; report each bad row by its line in the file (the header is line 1).
#
# Examples, worked out before the code:
#   crop "beans", grams "420", bed "2" -> a picking with grams 420 and bed 2
#   grams "lots" -> ValueError: grams must be a whole number above 0
#   bed "5"      -> ValueError: bed must be 1 to 4   (4 is fine, 5 isn't)
#   the first row of the file is line 2


def write_sample(path):
    """Write the sample harvest log."""
    with open(path, "w") as f:
        f.write("date,crop,grams,bed\n")
        f.write("2026-07-04,beans,420,2\n")
        f.write("2026-07-04,,150,1\n")
        f.write("2026-07-11,courgette,lots,3\n")
        f.write("2026-07-11,beans,380,2\n")
        f.write("2026-07-18,tomato,650,5\n")
        f.write("2026-07-18,tomato,900,4\n")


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


def parse_picking(row):
    """Return the row as a picking with real numbers, or raise ValueError saying what's wrong."""
    if row["crop"] == "":
        raise ValueError("crop is missing")
    grams = whole_number(row["grams"])
    if grams <= 0:
        raise ValueError("grams must be a whole number above 0")
    bed = whole_number(row["bed"])
    if bed < 1 or bed > 4:
        raise ValueError("bed must be 1 to 4")
    return {"date": row["date"], "crop": row["crop"], "grams": grams, "bed": bed}


def good_pickings(rows):
    """Return a picking for every row that has nothing wrong with it, in order."""
    pickings = []
    for row in rows:
        try:
            pickings.append(parse_picking(row))
        except ValueError:
            continue
    return pickings


def problems(rows):
    """Return a line of text for every bad row: its line in the file, and what's wrong."""
    found = []
    for i in range(len(rows)):
        try:
            parse_picking(rows[i])
        except ValueError as error:
            found.append(f"line {i + 2}: {error}")
    return found


def test_parse_picking():
    good = {"date": "2026-07-04", "crop": "beans", "grams": "420", "bed": "2"}
    picking = parse_picking(good)
    assert picking["grams"] == 420
    assert picking["bed"] == 2
    assert good["grams"] == "420", "the row itself must not change"
    edge = {"date": "2026-07-04", "crop": "beans", "grams": "420", "bed": "4"}
    assert parse_picking(edge)["bed"] == 4, "bed 4 is still allowed"
    past = {"date": "2026-07-04", "crop": "beans", "grams": "420", "bed": "5"}
    assert good_pickings([good, past]) == [picking]
    assert problems([good, past]) == ["line 3: bed must be 1 to 4"]
    print("harvest: all checks passed")


def main():
    """Write the sample log, read it, and say what was loaded and what was wrong."""
    write_sample("harvest.csv")
    rows = read_rows("harvest.csv")
    print(f"Pickings: {len(good_pickings(rows))}")
    found = problems(rows)
    print(f"Problems: {len(found)}")
    for line in found:
        print(line)


if __name__ == "__main__":
    test_parse_picking()
    main()
