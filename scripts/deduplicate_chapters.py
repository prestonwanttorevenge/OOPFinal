#!/usr/bin/env python3
"""Detect and remove duplicate OOP questions across and within chapters C1-C6."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from validate_questions import validate_question

CHAPTER_FILES = [(f"C{i}", ROOT / "src" / "data" / "chapters" / f"c{i}.json") for i in range(1, 7)]


def norm_code(code: str | None) -> str:
    if not code:
        return ""
    s = re.sub(r"//[^\n]*|/\*.*?\*/", "", code, flags=re.S)
    for boilerplate in (
        "#include <iostream>",
        "#include<iostream>",
        "using namespace std;",
        'system("pause");',
        "return 0;",
    ):
        s = s.replace(boilerplate, "")
    return re.sub(r"\s+", "", s).lower()


def norm_text(text: str | None) -> str:
    s = re.sub(r"\s+", " ", (text or "").strip().lower())
    return s.rstrip(".:;?! ")


def norm_options(options: list[str]) -> set[str]:
    return {norm_text(opt) for opt in options if norm_text(opt)}


def should_group(a: dict, b: dict) -> bool:
    if a.get("type") == b.get("type"):
        return True
    if norm_text(a.get("prompt")) == norm_text(b.get("prompt")):
        return True
    opts_a = norm_options(a.get("options") or [])
    opts_b = norm_options(b.get("options") or [])
    if not opts_a or not opts_b:
        return False
    overlap = len(opts_a & opts_b)
    min_len = min(len(opts_a), len(opts_b))
    return overlap * 2 >= min_len


def winner_score(item: tuple[int, dict]) -> tuple[int, int, int, int, int]:
    ch_order, q = item
    synthesized = bool(q.get("synthesizedOptions"))
    verified = bool((q.get("compilerCheck") or {}).get("verified"))
    exp = q.get("explanation") or {}
    richness = len(exp.get("steps") or []) + len(exp.get("whyOthersWrong") or [])
    source_order = int(q.get("sourceOrder") or 0)
    return (
        1 if not synthesized else 0,
        1 if verified else 0,
        richness,
        -ch_order,
        -source_order,
    )


def deduplicate(dry_run: bool = False) -> None:
    chapters_data: list[tuple[str, Path, list[dict]]] = []
    all_items: list[tuple[int, dict]] = []

    for ch_order, (ch_id, path) in enumerate(CHAPTER_FILES):
        data = json.loads(path.read_text(encoding="utf-8"))
        chapters_data.append((ch_id, path, data))
        for q in data:
            all_items.append((ch_order, q))

    initial_total = len(all_items)

    # Bucket by coarse deduplication key first
    buckets: dict[tuple[str, str, str], list[tuple[int, dict]]] = {}
    for ch_order, q in all_items:
        nc = norm_code(q.get("code"))
        nprompt = norm_text(q.get("prompt"))
        opts = q.get("options") or []
        ci = q.get("correctIndex", 0)
        ncorrect = norm_text(opts[ci] if 0 <= ci < len(opts) else "")
        if q.get("code") and len(nc) >= 25:
            key = ("CODE", nc, ncorrect)
        else:
            key = ("TEXT", nprompt, ncorrect)
        buckets.setdefault(key, []).append((ch_order, q))

    # Refine CODE buckets with secondary similarity check
    groups: list[list[tuple[int, dict]]] = []
    for key, items in buckets.items():
        if len(items) == 1:
            groups.append(items)
            continue
        if key[0] == "TEXT":
            groups.append(items)
            continue

        subgroups: list[list[tuple[int, dict]]] = []
        for item in items:
            placed = False
            for sg in subgroups:
                if should_group(sg[0][1], item[1]):
                    sg.append(item)
                    placed = True
                    break
            if not placed:
                subgroups.append([item])
        groups.extend(subgroups)

    dropped_ids: set[str] = set()
    drops_report: list[tuple[str, str]] = []

    for grp in groups:
        if len(grp) <= 1:
            continue
        winner_item = max(grp, key=winner_score)
        winner_q = winner_item[1]
        winner_raw = (winner_q.get("rawNote") or "").strip()

        for _, other_q in grp:
            if other_q["id"] == winner_q["id"]:
                continue
            other_raw = (other_q.get("rawNote") or "").strip()
            if not winner_raw and other_raw:
                winner_q["rawNote"] = other_raw
                winner_raw = other_raw
            dropped_ids.add(other_q["id"])
            drops_report.append((winner_q["id"], other_q["id"]))

    # Validate retained questions
    all_errors: list[str] = []
    seen_ids: set[str] = set()
    cleaned_chapters: list[tuple[str, Path, list[dict]]] = []

    for ch_id, path, data in chapters_data:
        kept = [q for q in data if q["id"] not in dropped_ids]
        for q in kept:
            qid = q.get("id", "")
            if qid in seen_ids:
                all_errors.append(f"Duplicate id: {qid}")
            seen_ids.add(qid)
            all_errors.extend(validate_question(q))
        cleaned_chapters.append((ch_id, path, kept))

    if all_errors:
        print(f"Validation FAILED with {len(all_errors)} errors:")
        for err in all_errors[:40]:
            print("  -", err)
        raise SystemExit(1)

    print(f"Initial total: {initial_total}")
    print(f"Duplicates dropped: {len(drops_report)}")
    for kept_id, dropped_id in drops_report:
        print(f"  {kept_id} <- {dropped_id}")

    final_total = 0
    print("\nFinal per-chapter counts:")
    for ch_id, path, kept in cleaned_chapters:
        final_total += len(kept)
        print(f"  {ch_id}: {len(kept)}")
        if not dry_run:
            path.write_text(json.dumps(kept, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Final total: {final_total}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Deduplicate OOP questions across chapters C1-C6.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect duplicates without writing JSON files.")
    args = parser.parse_args()
    deduplicate(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
