from checks import function, run


def test_program():
    """Run directly, the tests pass and the program prints the counts and the three problems."""
    assert run() == (
        "harvest: all checks passed\n"
        "Pickings: 3\n"
        "Problems: 3\n"
        "line 3: crop is missing\n"
        "line 4: grams must be a whole number above 0\n"
        "line 6: bed must be 1 to 4\n"
    )


def test_pieces():
    """parse_picking returns a new dictionary with real numbers, raises for a bad row, and read_rows gives [] for a missing file."""
    parse_picking = function("parse_picking")
    row = {"date": "2026-07-04", "crop": "beans", "grams": "420", "bed": "2"}
    assert parse_picking(row) == {"date": "2026-07-04", "crop": "beans", "grams": 420, "bed": 2}
    assert row["grams"] == "420"
    raised = False
    try:
        parse_picking({"date": "2026-07-04", "crop": "beans", "grams": "0", "bed": "2"})
    except ValueError as error:
        raised = str(error) == "grams must be a whole number above 0"
    assert raised
    assert function("read_rows")("no-such-file.csv") == []
