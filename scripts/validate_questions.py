#!/usr/bin/env python3
"""Validate merged chapter questions and write clean dataset to src/data/chapters/."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

ALLOWED_TOPICS = {
    "class-object",
    "constructor-destructor",
    "const-static",
    "pointer-memory",
    "operator-overloading",
    "friend-access",
    "reference-parameter",
    "namespace-scope",
    "inheritance",
    "polymorphism-virtual",
    "template-exception",
    "compile-error",
}

ALLOWED_TYPES = {"code-output", "compile-error", "theory", "spot-bug"}

LEAKED_ANSWER_RE = re.compile(r"(View Answer|Answer:\s*[a-eA-E]\b|Explanation:)", re.IGNORECASE)


def validate_question(q: dict) -> list[str]:
    errors: list[str] = []
    qid = q.get("id", "<missing-id>")

    if q.get("type") not in ALLOWED_TYPES:
        errors.append(f"{qid}: invalid type {q.get('type')!r}")

    prompt = (q.get("prompt") or "").strip()
    if not prompt:
        errors.append(f"{qid}: empty prompt")
    elif LEAKED_ANSWER_RE.search(prompt):
        errors.append(f"{qid}: leaked Answer/Explanation text in prompt")

    options = q.get("options")
    if not isinstance(options, list) or not (2 <= len(options) <= 8):
        errors.append(f"{qid}: options must be list of 2..8 items")
    else:
        cleaned_opts = [str(o).strip() for o in options]
        if any(not o for o in cleaned_opts):
            errors.append(f"{qid}: blank option")
        if len(set(cleaned_opts)) != len(cleaned_opts):
            errors.append(f"{qid}: duplicate options {cleaned_opts}")
        for o in cleaned_opts:
            if LEAKED_ANSWER_RE.search(o):
                errors.append(f"{qid}: leaked Answer/Explanation text in option {o!r}")

        ci = q.get("correctIndex")
        if not isinstance(ci, int) or not (0 <= ci < len(options)):
            errors.append(f"{qid}: invalid correctIndex {ci!r}")

    code = q.get("code")
    hl = q.get("highlightLines") or []
    if code is not None:
        if not isinstance(code, str) or not code.strip():
            errors.append(f"{qid}: code must be non-empty string or null")
        else:
            line_count = len(code.splitlines())
            for ln in hl:
                if not isinstance(ln, int) or not (1 <= ln <= line_count):
                    errors.append(f"{qid}: highlightLine {ln} out of 1..{line_count}")
    elif hl:
        errors.append(f"{qid}: highlightLines non-empty when code is null")

    topics = q.get("topics")
    if not isinstance(topics, list) or not topics:
        errors.append(f"{qid}: topics must be non-empty list")
    else:
        bad = [t for t in topics if t not in ALLOWED_TOPICS]
        if bad:
            errors.append(f"{qid}: invalid topics {bad}")

    diff = q.get("difficulty")
    if diff not in (1, 2, 3):
        errors.append(f"{qid}: difficulty must be 1, 2, or 3 (got {diff!r})")

    exp = q.get("explanation")
    if not isinstance(exp, dict):
        errors.append(f"{qid}: explanation must be object")
    else:
        if not (exp.get("verdict") or "").strip():
            errors.append(f"{qid}: empty explanation.verdict")
        if not isinstance(exp.get("steps"), list) or not exp["steps"]:
            errors.append(f"{qid}: empty explanation.steps")
        if not (exp.get("takeaway") or "").strip():
            errors.append(f"{qid}: empty explanation.takeaway")

    return errors


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate merged questions and publish to src/data/chapters/.")
    parser.add_argument("--chapter", default="C1")
    args = parser.parse_args()

    ch_lower = args.chapter.lower()
    root = Path(__file__).resolve().parent.parent
    merged_path = root / ".staging" / ch_lower / "merged.json"
    out_path = root / "src" / "data" / "chapters" / f"{ch_lower}.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    questions = json.loads(merged_path.read_text(encoding="utf-8"))
    seen_ids: set[str] = set()
    all_errors: list[str] = []

    for q in questions:
        qid = q.get("id")
        if qid in seen_ids:
            all_errors.append(f"Duplicate id: {qid}")
        seen_ids.add(qid)
        all_errors.extend(validate_question(q))

    if all_errors:
        print(f"Validation FAILED with {len(all_errors)} errors:")
        for e in all_errors[:40]:
            print("  -", e)
        raise SystemExit(1)

    out_path.write_text(json.dumps(questions, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Validated {len(questions)} questions -> {out_path}")


if __name__ == "__main__":
    main()
