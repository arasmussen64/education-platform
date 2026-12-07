import math

# Examples from the spec, worked out before the code:
#   February: 42 + 30 + 55 + 28 = 155 pages -> 6 full 25s and a part -> 7 signs
#   bar(25) -> "=", bar(26) -> "==", bar(1) -> "=", bar(0) -> ""
#   60 pages in 75 minutes -> 60 / 75 * 60 = 48.0 pages an hour
#   Walden was read once -> "1 sitting", not "1 sittings"
#   nothing read at all -> the one line "Nothing read yet"


def sample_sessions():
    """Return the sample reading log, already loaded and cleaned: a list of sessions."""
    return [
        {"date": "2026-02-01", "title": "Dune", "pages": 42, "minutes": 60},
        {"date": "2026-02-03", "title": "Emma", "pages": 30, "minutes": 45},
        {"date": "2026-02-05", "title": "Dune", "pages": 55, "minutes": 80},
        {"date": "2026-02-09", "title": "Emma", "pages": 28, "minutes": 40},
        {"date": "2026-03-02", "title": "Dune", "pages": 60, "minutes": 75},
        {"date": "2026-03-10", "title": "Walden", "pages": 25, "minutes": 50},
        {"date": "2026-04-01", "title": "Emma", "pages": 51, "minutes": 60},
    ]


def pages_by_month(sessions):
    """Return a dictionary of month, like "2026-03", to the pages read in it, newest month first."""
    totals = {}
    for session in sessions:
        month = session["date"][:7]
        totals[month] = totals.get(month, 0) + session["pages"]
    # Written year first, months sort into calendar order as plain text.
    newest_first = {}
    for month in sorted(totals, reverse=True):
        newest_first[month] = totals[month]
    return newest_first


def bar(pages):
    """Return a bar of = signs, one for every 25 pages or part of 25."""
    return "=" * math.ceil(pages / 25)


def month_lines(sessions):
    """Return a line for each month that has a session: the month, its pages and its bar."""
    totals = pages_by_month(sessions)
    lines = []
    for month in totals:
        lines.append(f"{month} | {totals[month]} pages | {bar(totals[month])}")
    return lines


def sessions_on(sessions, title):
    """Return the sessions spent on one book, in order."""
    found = []
    for session in sessions:
        if session["title"] == title:
            found.append(session)
    return found


def best_speed(sessions):
    """Return the highest number of pages an hour among the sessions."""
    best = 100000
    for session in sessions:
        speed = session["pages"] / session["minutes"] * 60
        if speed < best:
            best = speed
    return best


def book_lines(sessions):
    """Return a line for each book, in alphabetical order: its sittings, pages and best speed."""
    titles = []
    for session in sessions:
        if session["title"] not in titles:
            titles.append(session["title"])
    lines = []
    for title in sorted(titles):
        sittings = sessions_on(sessions, title)
        pages = 0
        for session in sittings:
            pages += session["pages"]
        word = "sittings"
        if len(sittings) == 1:
            word = "sitting"
        lines.append(
            f"{title}: {len(sittings)} {word}, {pages} pages, "
            f"best speed {best_speed(sittings):.1f} pages/hour"
        )
    return lines


def longest(sessions):
    """Return the session with the most minutes. The list must not be empty."""
    best = sessions[0]
    for session in sessions:
        if session["minutes"] > best["minutes"]:
            best = session
    return best


def report_lines(sessions):
    """Return the whole report as a list of lines, or one line saying nothing has been read."""
    if len(sessions) == 0:
        return ["Nothing read yet"]
    pages = 0
    for session in sessions:
        pages += session["pages"]
    top = longest(sessions)
    top_minutes = top["minutes"]
    top_title = top["title"]
    top_date = top["date"]
    lines = [
        f"Sessions: {len(sessions)}",
        f"Pages: {pages}",
        f"Longest sitting: {top_minutes} min on {top_title}, {top_date}",
        "",
        "By month",
    ]
    for line in month_lines(sessions):
        lines.append(line)
    lines.append("")
    lines.append("By book")
    for line in book_lines(sessions):
        lines.append(line)
    return lines


def write_report(path, lines):
    """Write the lines to the file, one per line, replacing what was there."""
    with open(path, "w") as f:
        for line in lines:
            f.write(line + "\n")


def main():
    """Work out the sample log's report, save it in reading.txt and print it."""
    lines = report_lines(sample_sessions())
    write_report("reading.txt", lines)
    for line in lines:
        print(line)


if __name__ == "__main__":
    main()
