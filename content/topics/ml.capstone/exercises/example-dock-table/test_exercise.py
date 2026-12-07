import numpy as np

from checks import function, run


def test_program():
    """Run directly, the tests pass and the program prints the three problems and the table."""
    assert run() == (
        "docks: all checks passed\n"
        "2026-05-06: bikes missing\n"
        "2026-05-07: bikes must be 0 to 20\n"
        "2026-05-10: rain_mm missing\n"
        "Days: 2026-05-04, 2026-05-05, 2026-05-08, 2026-05-09\n"
        "Bikes that evening: [7.0, 3.0, 12.0, 1.0]\n"
        "Empty next morning: [0, 1, 0, 1]\n"
        "Training rows, in standard units: [[1.0, -1.0, 0.0], [-1.0, 1.0, 0.0]]\n"
        "Held-out rows, by the same scaler: [[3.5, -3.22, 0.0], [-2.0, 2.11, 0.0]]\n"
    )


def test_pieces():
    """problem names the first reading that is wrong, latest_good keeps a day's last good report, and scale leaves its array alone."""
    problem = function("problem")
    assert problem({"day": "d", "report": {"bikes": 0, "temp_c": 1.0, "rain_mm": 0.0}}) is None
    assert problem({"day": "d", "report": {"bikes": 25, "temp_c": 1.0}}) == "bikes must be 0 to 20"
    assert problem({"day": "d"}) == "bikes missing"
    feed = [
        {"day": "2026-05-02", "report": {"bikes": 4, "temp_c": 1.0, "rain_mm": 0.0}},
        {"day": "2026-05-01", "report": {"bikes": 6, "temp_c": 1.0, "rain_mm": 0.0}},
        {"day": "2026-05-02", "report": {"bikes": 5, "temp_c": 1.0, "rain_mm": 0.0}},
    ]
    evenings = function("latest_good")(feed)
    assert [(evening["day"], evening["bikes"]) for evening in evenings] == [("2026-05-01", 6.0), ("2026-05-02", 5.0)]
    X = np.array([[1.0, 5.0], [3.0, 5.0]])
    scaled = function("scale")(X, np.array([2.0, 5.0]), np.array([1.0, 0.0]))
    assert scaled.tolist() == [[-1.0, 0.0], [1.0, 0.0]]
    assert X.tolist() == [[1.0, 5.0], [3.0, 5.0]]
