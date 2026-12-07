def sample_hikes():
    """Return a small log that has already been loaded and cleaned."""
    return [
        {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150},
        {"date": "2026-03-21", "trail": "Lake Shore", "km": 5.5, "minutes": 80},
        {"date": "2026-04-04", "trail": "Ridge Loop", "km": 8.4, "minutes": 160},
        {"date": "2026-04-18", "trail": "Summit Path", "km": 12.5, "minutes": 290},
        {"date": "2026-05-02", "trail": "Lake Shore", "km": 5.5, "minutes": 77},
    ]


def pace(hike):
    """Return the hike's pace: how many minutes each km took."""
    return hike["minutes"] / hike["km"]


def longest(hikes):
    """Return the hike with the most km, or None when there are no hikes."""
    best = None
    for hike in hikes:
        if best is None or hike["km"] > best["km"]:
            best = hike
    return best


def by_trail(hikes):
    """Return a dictionary of trail to its summary, {"hikes": count, "km": total}."""
    summaries = {}
    empty = {"hikes": 0, "km": 0.0}
    for hike in hikes:
        if hike["trail"] not in summaries:
            summaries[hike["trail"]] = empty
        summary = summaries[hike["trail"]]
        summary["hikes"] += 1
        summary["km"] += hike["km"]
    return summaries


def latest(hikes, count):
    """Return the last `count` hikes of the log, newest first. The log is oldest first."""
    newest_first = list(hikes)
    newest_first.reverse()
    return newest_first[:count]


def main():
    """Print the statistics of the sample log."""
    hikes = sample_hikes()
    print(f"Hikes: {len(hikes)}")
    best = longest(hikes)
    km = best["km"]
    trail = best["trail"]
    print(f"Longest: {km} km on {trail}")
    print(f"Its pace: {pace(best):.1f} min per km")
    summaries = by_trail(hikes)
    for trail in summaries:
        count = summaries[trail]["hikes"]
        total = summaries[trail]["km"]
        print(f"{trail}: hikes {count}, km {total:.1f}")
    for hike in latest(hikes, 2):
        date = hike["date"]
        print(f"Latest: {date}")
    start = hikes[0]["date"]
    print(f"Log starts: {start}")


if __name__ == "__main__":
    main()
