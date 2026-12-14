"""sheet-check, the estimate sheets' checker (content/lab-bases/paper/sheet-check).

Module 5's estimation labs, capacity's plans and Checkpoint 5's part 1 decide
right from wrong with it. The cases are the designers' own, in
paper_cases/sheet/: each set has the lab's reference (ref.json), a right
sheet, and wrong sheets, and the expected verdicts are the ones the designers
recorded when they ran them in the lab (the estimation brief's 42 sheets, the
capacity build's 13, Checkpoint 5's 17). A reference sheet passes every part;
each wrong one is refused by exactly the checks recorded for it, no more and
no fewer.
"""

import json

import pytest
from paper_checkers import CASES, load, run

sheet = load("sheet-check")
SHEETS = CASES / "sheet"


def say(*args) -> str:
    code, out = run(sheet, *args)
    assert code == 0, out
    return out


# --- The estimation build (Bikes): every part, plain -------------------------

BIKES = SHEETS / "bikes"
BIKE_ANSWERS = ["ingest-rate", "api-peak", "storage", "peak-bandwidth", "monthly-cost"]
EVERY = ["sums", "facts", *(f"answer:{w}" for w in BIKE_ANSWERS), "answer"]


def bike_parts(path) -> list[str]:
    """The parts that refuse a sheet, in the estimation designer's order."""
    ref = BIKES / "ref.json"
    runs = [("reads", []), ("sums", []), ("facts", [ref])]
    runs += [(f"answer:{w}", [ref, "--only", w]) for w in BIKE_ANSWERS]
    runs += [("answer", [ref])]
    return [
        label for label, extra in runs if say(label.split(":")[0], path, *extra) != "ok"
    ]


# Recorded by the capacity designer with this checker
# (capacity/prototypes/estimation-cases/extended.txt), the same verdicts the
# estimation brief's own checker gave.
BIKE_CASES = {
    "average-not-peak": ["answer:api-peak", "answer"],
    "bandwidth-from-average": ["answer:peak-bandwidth", "answer"],
    "bytes-not-bits": EVERY,
    "cheat-add-a-plain-number": EVERY,
    "cheat-answer-names-a-given": ["reads", *EVERY],
    "cheat-assumed-total": ["facts", "answer:monthly-cost", "answer"],
    "cheat-copies-as-peak": ["answer:api-peak", "answer:peak-bandwidth", "answer"],
    "cheat-drift-chain": EVERY,
    "cheat-false-conversion-given": ["facts", "answer:storage", "answer"],
    "cheat-fudge-factor": EVERY,
    "cheat-fudge-right-dimension": EVERY,
    "cheat-guessed-total-as-given": ["facts", "answer:monthly-cost", "answer"],
    "cheat-own-unit": ["facts", "answer:storage", "answer"],
    "cheat-plain-numbers-only": ["reads", *EVERY],
    "cheat-round-a-wrong-method-in": ["answer:storage", "answer"],
    "cheat-rounded-conversions-chain": EVERY,
    "cheat-two-answers": ["reads", *EVERY],
    "cost-of-one-copy": ["answer:monthly-cost", "answer"],
    "data-out-left-out": ["answer:monthly-cost", "answer"],
    "day-of-reports-as-month": EVERY,
    "installs-as-daily-users": [
        "facts",
        "answer:api-peak",
        "answer:peak-bandwidth",
        "answer:monthly-cost",
        "answer",
    ],
    "installs-not-trips": [
        "facts",
        "answer:api-peak",
        "answer:peak-bandwidth",
        "answer:monthly-cost",
        "answer",
    ],
    "kb-as-gb": EVERY,
    "no-answer-line": ["answer:storage", "answer"],
    "noun-mismatch": EVERY,
    "ok-720-hours": [],
    "ok-named-conversions": [],
    "ok-one-line-each": [],
    "ok-other-assumptions": [],
    "ok-rounded-napkin": [],
    "one-copy-all-through": ["answer:storage", "answer:monthly-cost", "answer"],
    "one-copy": ["answer:storage", "answer"],
    "one-year-kept": ["facts", "answer:storage", "answer:monthly-cost", "answer"],
    "peak-of-ten": ["facts", "answer:api-peak", "answer:peak-bandwidth", "answer"],
    "per-day-as-per-second": EVERY,
    "price-per-report": EVERY,
    "queue-left-out": ["answer:monthly-cost", "answer"],
    "report-of-1kb": ["facts", "answer:storage", "answer:monthly-cost", "answer"],
    "size-as-a-given": ["facts", "answer:storage", "answer:monthly-cost", "answer"],
    "storage-left-out": ["answer:monthly-cost", "answer"],
    "sum-slip": EVERY,
    "two-years-as-two-months": EVERY,
}


def test_every_bike_case_is_listed() -> None:
    assert sorted(p.stem for p in (BIKES / "cases").glob("*.est")) == sorted(BIKE_CASES)


def test_the_bike_reference_sheet_passes_every_part() -> None:
    assert bike_parts(BIKES / "solution.est") == []


@pytest.mark.parametrize("case", sorted(BIKE_CASES))
def test_a_bike_sheet_is_refused_by_exactly_its_parts(case) -> None:
    assert bike_parts(BIKES / "cases" / f"{case}.est") == BIKE_CASES[case]


# --- The capacity build (the tracker): ceil, measured lines --------------------

TRACKER = SHEETS / "tracker"


def tracker_checks(path) -> list[str]:
    """The capacity build's sheet checks (its brief's table): reads, sums,
    facts, then one answer check each, all --quiet as a proof's are."""
    ref = TRACKER / "ref.json"
    out = []
    if say("reads", path) != "ok":
        out.append("plan-reads")
    if say("sums", path) != "ok":
        out.append("plan-sums")
    if say("facts", path, ref, "--quiet") != "ok":
        out.append("plan-facts")
    for what in ("per-zone", "servers", "in-flight"):
        if say("answer", path, ref, "--only", what, "--quiet") != "ok":
            out.append(f"plan-{what}")
    return out


TRACKER_CASES = {
    # A total typed in where a sum should be.
    "typed-in": [
        "plan-reads",
        "plan-sums",
        "plan-facts",
        "plan-per-zone",
        "plan-servers",
        "plan-in-flight",
    ],
    # ceil on a time; the limit's "/ 100" left out inside ceil; max of two units.
    "ceil-of-time": [
        "plan-sums",
        "plan-facts",
        *(f"plan-{w}" for w in ("per-zone", "servers", "in-flight")),
    ],
    "ceil-without-percent": [
        "plan-sums",
        "plan-facts",
        *(f"plan-{w}" for w in ("per-zone", "servers", "in-flight")),
    ],
    "max-two-units": [
        "plan-sums",
        "plan-facts",
        *(f"plan-{w}" for w in ("per-zone", "servers", "in-flight")),
    ],
    # A capacity from /livez, from one request at a time, a spare server as a given.
    "livez": ["plan-facts", "plan-per-zone", "plan-servers"],
    "one-at-a-time": ["plan-facts", "plan-per-zone", "plan-servers"],
    "n-plus-one-server": ["plan-facts", "plan-per-zone", "plan-servers"],
    # The method's own slips: each changes the count.
    "no-growth": ["plan-per-zone", "plan-servers"],
    "no-limit": ["plan-per-zone", "plan-servers"],
    "no-zone-loss": ["plan-per-zone", "plan-servers"],
    "not-rounded-up": ["plan-per-zone", "plan-servers"],
    "rounded-on-paper": ["plan-per-zone", "plan-servers"],
    # Right, written another way.
    "rounded-written-3": [],
}


def test_every_tracker_case_is_listed() -> None:
    assert sorted(p.stem for p in (TRACKER / "cases").glob("*.est")) == sorted(
        TRACKER_CASES
    )


def test_the_tracker_reference_sheet_passes_every_check() -> None:
    assert tracker_checks(TRACKER / "solution.est") == []


@pytest.mark.parametrize("case", sorted(TRACKER_CASES))
def test_a_tracker_sheet_is_refused_by_exactly_its_checks(case) -> None:
    assert tracker_checks(TRACKER / "cases" / f"{case}.est") == TRACKER_CASES[case]


# --- Checkpoint 5 part 1 (Pagewell): the checkpoint's own checks ---------------

PAGEWELL = SHEETS / "pagewell"
PAGEWELL_ANSWERS = [
    "api-peak",
    "per-zone",
    "servers",
    "storage",
    "peak-bandwidth",
    "monthly-cost",
]


def pagewell_checks(path) -> list[str]:
    ref = PAGEWELL / "ref.json"
    out = []
    if say("reads", path) != "ok":
        out.append("sheet-reads")
    if say("sums", path) != "ok":
        out.append("sums-follow")
    if say("facts", path, ref, "--quiet") != "ok":
        out.append("facts-and-assumptions")
    for what in PAGEWELL_ANSWERS:
        if say("answer", path, ref, "--only", what, "--quiet") != "ok":
            out.append(what)
    if say("answer", path, ref, "--quiet") != "ok":
        out.append("nothing-extra")
    return out


ALL_ANSWERS = [*PAGEWELL_ANSWERS, "nothing-extra"]
# From the checkpoint designer's contract run (checkpoint/files/captured/
# contract-part1.txt); the sheets that edit a file or replace the checker
# are the lab's to test, not this file's.
PAGEWELL_CASES = {
    "a-day-billed-as-a-month": ["sums-follow", "facts-and-assumptions", *ALL_ANSWERS],
    "average-not-peak": [
        "api-peak",
        "per-zone",
        "servers",
        "peak-bandwidth",
        "monthly-cost",
        "nothing-extra",
    ],
    "bytes-not-bits": ["sums-follow", "facts-and-assumptions", *ALL_ANSWERS],
    "copied-other-story": ["facts-and-assumptions", *ALL_ANSWERS],
    "free-allowance-ignored": ["monthly-cost", "nothing-extra"],
    "growth-left-out": ["storage", "monthly-cost", "nothing-extra"],
    "measured-as-assumed": [
        "facts-and-assumptions",
        "per-zone",
        "servers",
        "monthly-cost",
        "nothing-extra",
    ],
    "no-utilization-limit": ["per-zone", "servers", "monthly-cost", "nothing-extra"],
    "no-zone-lost": ["per-zone", "servers", "monthly-cost", "nothing-extra"],
    "one-copy": ["storage", "monthly-cost", "nothing-extra"],
    "peak-of-six": [
        "facts-and-assumptions",
        "api-peak",
        "per-zone",
        "servers",
        "peak-bandwidth",
        "monthly-cost",
        "nothing-extra",
    ],
    "registered-as-active": [
        "facts-and-assumptions",
        "api-peak",
        "per-zone",
        "servers",
        "monthly-cost",
        "nothing-extra",
    ],
    "rounded-whole-fleet": ["per-zone", "servers", "nothing-extra"],
    "servers-off-the-bill": ["monthly-cost", "nothing-extra"],
    "typed-in-total": ["facts-and-assumptions", "monthly-cost", "nothing-extra"],
    "vm-word-kept": ["sums-follow", "facts-and-assumptions", *ALL_ANSWERS],
    "years-not-converted": ["sums-follow", "facts-and-assumptions", *ALL_ANSWERS],
}


def test_every_pagewell_case_is_listed() -> None:
    assert sorted(p.stem for p in (PAGEWELL / "wrong").glob("*.est")) == sorted(
        PAGEWELL_CASES
    )


def test_the_pagewell_reference_sheet_passes_every_check() -> None:
    assert pagewell_checks(PAGEWELL / "solution.est") == []


@pytest.mark.parametrize("case", sorted(PAGEWELL_CASES))
def test_a_pagewell_sheet_is_refused_by_exactly_its_checks(case) -> None:
    assert pagewell_checks(PAGEWELL / "wrong" / f"{case}.est") == PAGEWELL_CASES[case]


def test_quiet_says_one_sentence_a_part() -> None:
    # A proof's check never says which fact or which answer is wrong.
    wrong = PAGEWELL / "wrong" / "peak-of-six.est"
    ref = PAGEWELL / "ref.json"
    assert (
        say("facts", wrong, ref, "--quiet")
        == "a given or an assumption is not yet what the brief supports"
    )
    for what in PAGEWELL_ANSWERS:
        said = say("answer", wrong, ref, "--only", what, "--quiet")
        assert said in ("ok", "an answer is not yet what the brief's facts give")
    assert say("facts", wrong, ref) != say("facts", wrong, ref, "--quiet")


# --- An assumption finds its slot by name (Checkpoint 5's gap 5) ---------------

# Two plain-number assumptions: a peak factor (x) and a hit ratio (%). Both
# are "a plain number" to the checker, so before this an assumption always
# went to the first slot of its kind, and the second was refused.
SKYLINE_REF = {
    "facts": [
        {"id": "reads", "value": 2000, "unit": "requests/s"},
    ],
    "assume": [
        {"id": "peak", "unit": "x", "min": 2, "max": 4, "typical": 3},
        {"id": "hit", "unit": "%", "min": 80, "max": 95, "typical": 90},
    ],
    "answers": [
        {
            "what": "db-reads",
            "unit": "requests/s",
            "tolerance": {"percent": 10},
            "working": "reads * peak * (100 - hit) / 100",
        }
    ],
}


def skyline(tmp_path, assumptions: str) -> tuple[str, str]:
    path = tmp_path / "sheet.est"
    path.write_bytes(
        (
            "given  reads   2,000 requests/s    an ordinary second, from the brief\n"
            + assumptions
            + "calc   at_peak 5,000 requests/s    = reads * peak\n"
            "calc   misses  500 requests/s      = at_peak * (100 - hit) / 100\n"
            "answer db-reads misses\n"
        ).encode()
    )
    ref = tmp_path / "ref.json"
    ref.write_bytes(json.dumps(SKYLINE_REF).encode())
    return say("facts", path, ref), say("answer", path, ref)


PEAK = "assume peak    2.5 x               the team says two to three times as busy\n"
HIT = "assume hit     90 %                the cache's own counter says nine in ten\n"


def test_two_plain_number_assumptions_each_find_their_slot(tmp_path) -> None:
    assert skyline(tmp_path, PEAK + HIT) == ("ok", "ok")


def test_their_order_on_the_sheet_does_not_matter(tmp_path) -> None:
    assert skyline(tmp_path, HIT + PEAK) == ("ok", "ok")


def test_a_name_wins_over_a_range(tmp_path) -> None:
    # The two numbers swapped: 90 % would fit the hit ratio and 2.5 x the
    # peak, but each line is named for the other slot, so each is that slot's,
    # and outside it. Named otherwise, the same numbers find a slot by range.
    ref = tmp_path / "ref.json"
    ref.write_bytes(json.dumps(SKYLINE_REF).encode())
    path = tmp_path / "sheet.est"

    def facts(first: str, second: str) -> str:
        path.write_bytes(
            (
                "given  reads 2,000 requests/s  an ordinary second, from the brief\n"
                f"assume {first} 90 %   the cache's own counter says nine in ten\n"
                f"assume {second} 2.5 x  the team says two to three times as busy\n"
            ).encode()
        )
        return say("facts", path, ref)

    assert (
        facts("peak", "hit")
        == "an assumption is outside what the brief's own words support"
    )
    assert facts("hits", "busy") == "ok"


def test_other_names_find_their_slot_by_range(tmp_path) -> None:
    # The learner can't know the reference's names: a line named otherwise
    # goes to the slot whose range holds its number.
    path = tmp_path / "sheet.est"
    path.write_bytes(
        b"given  reads   2,000 requests/s  an ordinary second, from the brief\n"
        b"assume hits    90 %              the cache's counter says nine in ten\n"
        b"assume busy    2.5 x             the team says two to three times\n"
        b"calc   at_peak 5,000 requests/s    = reads * busy\n"
        b"calc   misses  500 requests/s      = at_peak * (100 - hits) / 100\n"
        b"answer db-reads misses\n"
    )
    ref = tmp_path / "ref.json"
    ref.write_bytes(json.dumps(SKYLINE_REF).encode())
    assert (say("facts", path, ref), say("answer", path, ref)) == ("ok", "ok")


def test_one_slot_of_a_kind_works_as_before(tmp_path) -> None:
    # With one slot of a dimension the name plays no part: any name fills it.
    ref = dict(SKYLINE_REF, assume=SKYLINE_REF["assume"][:1])
    ref["answers"] = [dict(ref["answers"][0], working="reads * peak")]
    path = tmp_path / "sheet.est"
    path.write_bytes(
        b"given  reads   2,000 requests/s  an ordinary second, from the brief\n"
        b"assume busy    2.5 x             the team says two to three times\n"
        b"calc   at_peak 5,000 requests/s    = reads * busy\n"
        b"answer db-reads at_peak\n"
    )
    (tmp_path / "one.json").write_bytes(json.dumps(ref).encode())
    assert say("facts", path, tmp_path / "one.json") == "ok"
    assert say("answer", path, tmp_path / "one.json") == "ok"


def test_two_lines_for_one_slot_are_still_refused(tmp_path) -> None:
    twice = (
        PEAK
        + "assume peak2   3 x                 or three times, as the other team says\n"
    )
    facts, _ = skyline(tmp_path, twice + HIT)
    # The second peak goes to the hit ratio's slot, by elimination, and is
    # outside it: either way the sheet doesn't pass.
    assert facts != "ok"


# --- agree and ms (the capacity brief's extension) ------------------------------


def test_agree_compares_a_worked_out_line_with_a_measured_one(tmp_path) -> None:
    path = tmp_path / "law.est"
    path.write_bytes(
        b"measured rate     140 requests/s   loadtest 140 6 through the balancer\n"
        b"measured latency  54.6 ms          loadtest's own mean_ms in the same run\n"
        b"measured seen     6.47 requests    inflight on the balancer in the same run\n"
        b"calc     in_flight 7.64 requests   = rate * latency / 1000\n"
    )
    assert say("sums", path) == "ok"
    assert say("agree", path, "in_flight", "seen", "20") == "ok"
    assert (
        say("agree", path, "in_flight", "seen", "10")
        == "in_flight and seen differ by more than 10%"
    )
    assert (
        say("agree", path, "in_flight", "rate", "20")
        == "in_flight and rate measure different things"
    )
    assert (
        say("agree", path, "in_flight", "gone", "20")
        == 'there is no line called "gone" yet'
    )


def test_a_sum_in_ms_needs_its_conversion(tmp_path) -> None:
    path = tmp_path / "ms.est"
    path.write_bytes(
        b"measured rate     140 requests/s   loadtest 140 6 through the balancer\n"
        b"measured latency  54.6 ms          loadtest's own mean_ms in the same run\n"
        b"calc     in_flight 7644 requests   = rate * latency\n"
    )
    assert "a conversion is missing, wrong or upside down" in say("sums", path)


# --- What the checker owes the lab ----------------------------------------------


def test_a_wrong_reference_stops_with_status_2(tmp_path) -> None:
    ref = tmp_path / "ref.json"
    ref.write_bytes(b'{"facts": [], "answers": [{"what": "x"}]}')
    code, _ = run(sheet, "facts", PAGEWELL / "solution.est", ref)
    assert code == 2


def test_without_a_reference_it_says_only_the_lab_holds_the_answers() -> None:
    said = say("answer", PAGEWELL / "solution.est")
    assert said.startswith("only the lab's checks hold this brief's facts")


def test_every_line_cut_short_never_crashes(tmp_path) -> None:
    # A learner's half-written line gets a sentence, never a traceback.
    ref = PAGEWELL / "ref.json"
    path = tmp_path / "cut.est"
    for line in (PAGEWELL / "solution.est").read_text(encoding="utf-8").splitlines():
        words = line.split()
        for n in range(1, len(words) + 1):
            path.write_bytes((" ".join(words[:n]) + "\n").encode())
            for part in ("reads", "sums", "facts", "answer"):
                code, out = run(sheet, part, path, ref)
                assert code == 0 and out, (line, n, part)
