# The sample record
def sample_history():
    """Return the fund's raw month-end records, oldest first. Every price is made up."""
    return [
        {"month": "2023-12", "close": 80.00, "dividend": 0.00, "split": 1},
        {"month": "2024-01", "close": 83.20, "dividend": 0.00, "split": 1},
        {"month": "2024-02", "close": 81.50, "dividend": 0.00, "split": 1},
        {"month": "2024-03", "close": 85.90, "dividend": 0.00, "split": 1},
        {"month": "2024-04", "close": 88.40, "dividend": 0.00, "split": 1},
        {"month": "2024-05", "close": 86.10, "dividend": 0.00, "split": 1},
        {"month": "2024-06", "close": 90.30, "dividend": 0.60, "split": 1},
        {"month": "2024-07", "close": 93.80, "dividend": 0.00, "split": 1},
        {"month": "2024-08", "close": 91.20, "dividend": 0.00, "split": 1},
        {"month": "2024-09", "close": 47.10, "dividend": 0.00, "split": 2},
        {"month": "2024-10", "close": 48.60, "dividend": 0.00, "split": 1},
        {"month": "2024-11", "close": 51.20, "dividend": 0.00, "split": 1},
        {"month": "2024-12", "close": 50.10, "dividend": 0.35, "split": 1},
        {"month": "2025-01", "close": 52.40, "dividend": 0.00, "split": 1},
        {"month": "2025-02", "close": 49.80, "dividend": 0.00, "split": 1},
        {"month": "2025-03", "close": 45.30, "dividend": 0.00, "split": 1},
        {"month": "2025-04", "close": 46.90, "dividend": 0.00, "split": 1},
        {"month": "2025-05", "close": 43.70, "dividend": 0.00, "split": 1},
        {"month": "2025-06", "close": 45.60, "dividend": 0.35, "split": 1},
        {"month": "2025-07", "close": 47.90, "dividend": 0.00, "split": 1},
        {"month": "2025-08", "close": 50.20, "dividend": 0.00, "split": 1},
        {"month": "2025-09", "close": 49.10, "dividend": 0.00, "split": 1},
        {"month": "2025-10", "close": 51.80, "dividend": 0.00, "split": 1},
        {"month": "2025-11", "close": 53.90, "dividend": 0.00, "split": 1},
        {"month": "2025-12", "close": 52.70, "dividend": 0.40, "split": 1},
    ]


# One month, then every month: monthly_returns


# Money through the returns: growth_of


# The months of each year, chained: returns_by_year


# Prices that move by the returns and end at the last close: adjusted_closes


# The tests: test_monthly_returns


# The program: main


if __name__ == "__main__":
    test_monthly_returns()
    main()
