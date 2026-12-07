"""Works out a variant of an estimate question (ADR-0024, amended 2026-12-06).

A variant is the same question with other numbers. Its answer and each
mistake's value must come from the item's own workings, exactly, which is
slow and error-prone by hand. This prints them as YAML to paste under the
item's `variants:`; the prompt, each `why` and the explanation are copied
from the item for you to rewrite with the new numbers.

    python -m uv run python tools/make_variant.py \
        content/topics/fin.money.compounding/recall/est-fv-birth-gift.yaml \
        b present=4000 rate=5 years=20

The validator then proves the variant like any item.
"""

from __future__ import annotations

import argparse
import sys
from decimal import Decimal
from fractions import Fraction
from pathlib import Path

import arithmetic
import yaml
from content_model import EstimateItem
from validate_content import decimals_of


def number(text: str) -> int | float:
    """A number as YAML would read it: 20 is an int, 4.5 a float."""
    value = Decimal(text)
    return int(value) if value == value.to_integral_value() else float(value)


def written(value: Fraction, places: int) -> str:
    """The value rounded to `places` decimals, as plain digits."""
    rounded = arithmetic.round_half_up(value, places)
    if places == 0:
        return str(int(rounded))
    return f"{float(rounded):.{places}f}"


def block(key: str, text: str, indent: str) -> list[str]:
    """`key: |` and the text under it, indented."""
    lines = [f"{indent}{key}: |"]
    lines += [f"{indent}  {line}".rstrip() for line in text.strip().split("\n")]
    return lines


def variant_yaml(item: EstimateItem, variant_id: str, given: dict) -> str:
    names = {name: arithmetic.exact(value) for name, value in given.items()}
    answer = arithmetic.evaluate(item.working, names)
    lines = [f"  - id: {variant_id}"]
    lines += block("prompt", item.prompt, "    ")
    pairs = ", ".join(f"{name}: {value}" for name, value in given.items())
    lines.append(f"    given: {{ {pairs} }}")
    lines.append(f"    answer: {written(answer, decimals_of(item.answer))}")
    lines.append("    mistakes:")
    for mistake in item.mistakes:
        wrong = arithmetic.evaluate(mistake.working, names)
        lines.append(f"      - id: {mistake.id}")
        lines.append(f"        value: {written(wrong, decimals_of(mistake.value))}")
        lines += block("why", mistake.why, "        ")
    lines += block("explanation", item.explanation, "    ")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("item", type=Path, help="the estimate item's YAML file")
    parser.add_argument("id", help="the variant's id, like b")
    parser.add_argument("given", nargs="+", help="name=value for every given")
    args = parser.parse_args()
    # The item's text may hold signs (×, →) a Windows console can't print.
    sys.stdout.reconfigure(encoding="utf-8")

    item = EstimateItem.model_validate(
        yaml.safe_load(args.item.read_text(encoding="utf-8"))
    )
    given = {}
    for pair in args.given:
        name, _, value = pair.partition("=")
        given[name] = number(value)
    if set(given) != set(item.given):
        print(f"give every name once: {sorted(item.given)}", file=sys.stderr)
        return 1
    # In the item's own order, so the file reads the same way.
    ordered = {name: given[name] for name in item.given}
    print("# Rewrite the prompt, each why and the explanation with these numbers.")
    print(variant_yaml(item, args.id, ordered))
    return 0


if __name__ == "__main__":
    sys.exit(main())
