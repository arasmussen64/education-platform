# Examples from the spec, worked out before the code:
#   March: 8.4 + 5.5 = 13.9 km -> two full 5s -> "2026-03 | 13.9 km | ##"
#   bar(4.9) -> "" and bar(5) -> "#": the boundary is a full 5 km
#   Summit Path was walked once -> "1 hike", not "1 hikes"
#   no hikes at all -> the one line "No hikes yet"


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


def km_by_month(hikes):
    """Return a dictionary of month, like "2026-03", to the km walked in it, in calendar order."""
    totals = {}
    for hike in hikes:
        month = hike["date"][:7]
        totals[month] = totals.get(month, 0) + hike["km"]
    # Written year first, months sort into calendar order as plain text.
    in_order = {}
    for month in sorted(totals):
        in_order[month] = totals[month]
    return in_order


def bar(km):
    """Return a bar of # signs, one for every full 5 km."""
    return "#" * round(km / 5)


def month_lines(hikes):
    """Return a line for each month that has a hike: the month, its km and its bar."""
    totals = km_by_month(hikes)
    lines = []
    for month in totals:
        lines.append(f"{month} | {totals[month]:.1f} km | {bar(totals[month])}")
    return lines


def hikes_on(hikes, trail):
    """Return the hikes on one trail, in order."""
    found = []
    for hike in hikes:
        if hike["trail"] == trail:
            found.append(hike)
    return found


def best_pace(hikes):
    """Return the lowest number of minutes per km among the hikes."""
    best = hikes[0]["minutes"] / hikes[0]["km"]
    for hike in hikes:
        pace = hike["minutes"] / hike["km"]
        if pace < best:
            best = pace
    return best


def trail_lines(hikes):
    """Return a line for each trail, in alphabetical order: its hikes, km and best pace."""
    trails = []
    for hike in hikes:
        if hike["trail"] not in trails:
            trails.append(hike["trail"])
    lines = []
    for trail in sorted(trails):
        walked = hikes_on(hikes, trail)
        km = 0
        for hike in walked:
            km += hike["km"]
        word = "hikes"
        if len(walked) == 1:
            word = "hike"
        lines.append(
            f"{trail}: {len(walked)} {word}, {km:.1f} km, best pace {best_pace(walked):.1f} min/km"
        )
    return lines


def longest(hikes):
    """Return the hike with the most km. The list must not be empty."""
    best = hikes[0]
    for hike in hikes:
        if hike["km"] > best["km"]:
            best = hike
    return best


def report_lines(hikes):
    """Return the whole report as a list of lines, or one line saying there are no hikes."""
    if len(hikes) == 0:
        return ["No hikes yet"]
    total = 0
    for hike in hikes:
        total += hike["km"]
    top = longest(hikes)
    top_km = top["km"]
    top_trail = top["trail"]
    top_date = top["date"]
    lines = [
        f"Hikes: {len(hikes)}",
        f"Distance: {total:.1f} km",
        f"Longest: {top_km:.1f} km on {top_trail}, {top_date}",
        "",
        "By month",
    ]
    for line in month_lines(hikes):
        lines.append(line)
    lines.append("")
    lines.append("By trail")
    for line in trail_lines(hikes):
        lines.append(line)
    return lines


def write_report(path, lines):
    """Write the lines to the file, one per line, replacing what was there."""
    with open(path, "w") as f:
        for line in lines:
            f.write(line + "\n")


def main():
    """Work out the sample log's report, save it in report.txt and print it."""
    lines = report_lines(sample_hikes())
    write_report("report.txt", lines)
    for line in lines:
        print(line)


if __name__ == "__main__":
    main()
