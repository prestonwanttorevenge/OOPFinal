#!/usr/bin/env python3
"""Parse captured gdsc.dev all-questions JSON into normalized raw_questions.json."""

from __future__ import annotations

import collections
import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
SRC_JSON = ROOT / ".staging" / "gdsc_cki" / "network_json" / "resp_005.json"
OUT_JSON = ROOT / ".staging" / "gdsc_cki" / "raw_questions.json"


def main() -> None:
    payload = json.loads(SRC_JSON.read_text(encoding="utf-8"))
    raw_items = payload.get("questions") or []

    normalized: list[dict] = []
    for idx, item in enumerate(raw_items, start=1):
        choices = item.get("choices") or {}
        if isinstance(choices, dict):
            # Preserve sorted key order (A, B, C, ...)
            keys = sorted(choices.keys())
            options = [str(choices[k]) for k in keys]
        elif isinstance(choices, list):
            keys = [chr(65 + i) for i in range(len(choices))]
            options = [str(x) for x in choices]
        else:
            keys = []
            options = []

        ans_raw = item.get("answer")
        correct_indices: list[int] = []
        correct_texts: list[str] = []
        if isinstance(ans_raw, str):
            ans_letters = [part.strip().upper() for part in ans_raw.split(",") if part.strip()]
            for letter in ans_letters:
                if letter in keys:
                    ci = keys.index(letter)
                    correct_indices.append(ci)
                    correct_texts.append(options[ci])
        elif isinstance(ans_raw, list):
            for letter in ans_raw:
                lt = str(letter).strip().upper()
                if lt in keys:
                    ci = keys.index(lt)
                    correct_indices.append(ci)
                    correct_texts.append(options[ci])

        ref_code = item.get("refCode") or ""
        section = item.get("section")
        if not section and ref_code:
            section = ref_code.rsplit("-", 1)[0]

        img_url = item.get("imageUrl")
        images = [img_url] if img_url else []

        code = item.get("code")
        if isinstance(code, str) and not code.strip():
            code = None

        normalized.append(
            {
                "index": idx,
                "remoteId": item.get("id") or "",
                "refCode": ref_code,
                "section": section,
                "questionText": (item.get("question") or "").strip(),
                "code": code,
                "images": images,
                "options": options,
                "choiceKeys": keys,
                "correctIndices": correct_indices,
                "correctAnswerText": correct_texts,
                "explanation": item.get("explanation"),
                "raw": item,
            }
        )

    OUT_JSON.write_text(json.dumps(normalized, ensure_ascii=False, indent=2), encoding="utf-8")

    # Verification summary
    section_counts = collections.Counter(q["section"] for q in normalized)
    with_code = sum(1 for q in normalized if q["code"])
    with_images = sum(1 for q in normalized if q["images"])
    multi_ans = sum(1 for q in normalized if len(q["correctIndices"]) > 1)
    zero_ans = sum(1 for q in normalized if len(q["correctIndices"]) == 0)
    with_exp = sum(1 for q in normalized if (q["explanation"] or "").strip())

    print(f"Total extracted questions: {len(normalized)} -> {OUT_JSON}")
    print(f"By section (refCode prefix): {dict(section_counts)}")
    print(f"With code: {with_code}")
    print(f"With images: {with_images}")
    print(f"Multiple correct answers (>1): {multi_ans}")
    print(f"Zero correct answers (0): {zero_ans}")
    print(f"With explanation: {with_exp}")

    # Pick 3 representative samples (e.g. 1 oop-test1, 1 oop-gki theory or no-code, 1 oop-test3)
    sample_indices = [0]
    no_code_idx = next((i for i, q in enumerate(normalized) if not q["code"]), None)
    if no_code_idx is not None:
        sample_indices.append(no_code_idx)
    else:
        sample_indices.append(len(normalized) // 2)
    sample_indices.append(len(normalized) - 1)

    print("\n--- 3 Representative Samples ---")
    for si in sample_indices:
        s = dict(normalized[si])
        s.pop("raw", None)
        print(json.dumps(s, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
