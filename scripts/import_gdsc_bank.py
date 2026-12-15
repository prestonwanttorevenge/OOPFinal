#!/usr/bin/env python3
"""Import scraped test.gdsc.dev questions into src/data/chapters/c1..c6.json.

Rules:
- Preserves any question matching the original repository bank 100% untouched.
- Drops old questions that do not appear in the scraped bank.
- Deduplicates internal duplicates across scraped sections.
- Verifies all new C++ code snippets with g++ -std=c++17.
"""

from __future__ import annotations

import argparse
import collections
from concurrent.futures import ThreadPoolExecutor
import copy
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from validate_questions import ALLOWED_TOPICS, LEAKED_ANSWER_RE, validate_question  # noqa: E402
from verify_cpp import COMPILE_ANSWER_HINTS, detect_mismatch, run_gpp_check  # noqa: E402

RAW_JSON = ROOT / ".staging" / "gdsc_cki" / "raw_questions.json"
BACKUP_JSON = ROOT / ".staging" / "gdsc_cki" / "old_chapters_backup.json"
OVERRIDES_JSON = ROOT / ".staging" / "gdsc_cki" / "explanation_overrides.json"
GENERIC_OUT = ROOT / ".staging" / "gdsc_cki" / "generic_explanations.json"
MISMATCHES_OUT = ROOT / ".staging" / "gdsc_cki" / "mismatches.json"
REPORT_OUT = ROOT / ".staging" / "gdsc_cki" / "import_report.json"
CHAPTERS_DIR = ROOT / "src" / "data" / "chapters"

SPOT_BUG_RE = re.compile(r"(dòng nào|lỗi ở đâu|chỗ nào sai|spot|sai ở)", re.IGNORECASE)
GENERIC_EXP_RE = re.compile(r"Chương trình thực thi đúng logic", re.IGNORECASE)

TOPIC_TAKEAWAYS = {
    "template-exception": "Hiểu rõ cơ chế sinh mã của `template` và thứ tự bắt ngoại lệ từ lớp dẫn xuất đến lớp cơ sở trong `try/catch`.",
    "polymorphism-virtual": "Từ khóa `virtual` kích hoạt liên kết động qua vtable khi gọi phương thức qua con trỏ hoặc tham chiếu lớp cơ sở.",
    "inheritance": "Trong kế thừa C++, constructor chạy từ lớp cơ sở đến lớp dẫn xuất, còn destructor chạy theo thứ tự ngược lại.",
    "operator-overloading": "Chú ý chữ ký, kiểu trả về (tham chiếu hay giá trị), và sự khác biệt giữa toán tử thành viên với hàm `friend`.",
    "friend-access": "Thành viên `private` chỉ truy cập được bên trong lớp hoặc thông qua hàm/lớp được khai báo `friend`.",
    "const-static": "Thành viên `static` dùng chung cho toàn bộ lớp; hàm `const` không được phép sửa thuộc tính không phải `mutable`.",
    "pointer-memory": "Quản lý bộ nhớ động với `new`/`delete` và con trỏ phải khớp kiểu, tránh rò rỉ hoặc giải phóng sai vùng nhớ.",
    "reference-parameter": "Tham chiếu (`&`) là bí danh trực tiếp tới biến gốc; đối số mặc định và truyền tham trị/tham chiếu quyết định giá trị sau lời gọi.",
    "namespace-scope": "Quy tắc tầm vực (scope), che khuất tên biến cục bộ và toán tử định phạm vi `::` quyết định định danh nào được chọn.",
    "compile-error": "Trình biên dịch kiểm tra chặt chẽ kiểu, phạm vi truy cập và chữ ký hàm trước khi chương trình có thể chạy.",
    "class-object": "Nắm vững đóng gói dữ liệu, vòng đời đối tượng và cách truy cập thuộc tính/phương thức trong lớp C++.",
    "constructor-destructor": "Hàm dựng khởi tạo đối tượng theo thứ tự khai báo thành viên; hàm hủy tự chạy khi đối tượng rời khỏi tầm vực hoặc bị `delete`.",
}


def norm_code_relaxed(c: str | None) -> str:
    if not c:
        return ""
    s = re.sub(r"//[^\n]*|/\*.*?\*/", "", c, flags=re.S)
    s = re.sub(r"#\s*include\s*<[^>]+>", "", s)
    s = re.sub(r"using\s+namespace\s+std\s*;", "", s)
    s = re.sub(r'system\s*\(\s*"pause"\s*\)\s*;', "", s, flags=re.I)
    s = re.sub(r"\b_?getch\s*\(\s*\)\s*;", "", s)
    s = re.sub(r"\breturn\s+0\s*;", "", s)
    s = re.sub(r"\bvoid\s+main\s*\(", "int main(", s)
    return re.sub(r"\s+", "", s).lower()


def norm_text(t: str | None) -> str:
    return re.sub(r"\s+", " ", (t or "").strip().lower()).rstrip(".:;?! ")


def load_original_existing() -> list[dict]:
    if BACKUP_JSON.exists():
        return json.loads(BACKUP_JSON.read_text(encoding="utf-8"))

    all_existing: list[dict] = []
    for i in range(1, 7):
        rel = f"src/data/chapters/c{i}.json"
        loaded: list[dict] | None = None
        try:
            res = subprocess.run(
                ["git", "show", f"HEAD:{rel}"],
                cwd=str(ROOT),
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=True,
            )
            loaded = json.loads(res.stdout)
        except Exception:
            p = CHAPTERS_DIR / f"c{i}.json"
            if p.exists():
                loaded = json.loads(p.read_text(encoding="utf-8"))
        if loaded:
            all_existing.extend(loaded)

    BACKUP_JSON.parent.mkdir(parents=True, exist_ok=True)
    BACKUP_JSON.write_text(
        json.dumps(all_existing, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return all_existing


def classify_new_chapter(code: str | None) -> str:
    c = code or ""
    if re.search(r"\btemplate\s*<", c) or re.search(r"\b(try|catch|throw)\b", c):
        return "C6"
    if re.search(r"\bvirtual\b", c):
        return "C4"
    if re.search(r"\b(?:class|struct)\s+\w+\s*:[^{;\n]+", c):
        return "C3"
    if re.search(r"\boperator\b", c):
        return "C5"
    if not re.search(r"\b(?:class|struct)\s+\w+", c):
        return "C2"
    return "C1"


def infer_type(prompt: str, code: str | None, correct_ans: str) -> str:
    if not code:
        return "theory"
    if COMPILE_ANSWER_HINTS.search(correct_ans):
        return "compile-error"
    if SPOT_BUG_RE.search(prompt):
        return "spot-bug"
    return "code-output"


def infer_topics(chapter: str, qtype: str, prompt: str, code: str | None, exp: str) -> list[str]:
    c = code or ""
    text = f"{prompt}\n{exp}".lower()
    topics: list[str] = []

    def add(t: str) -> None:
        if t in ALLOWED_TOPICS and t not in topics and len(topics) < 3:
            topics.append(t)

    if chapter == "C6" or re.search(r"\b(template|try|catch|throw)\b", c):
        add("template-exception")
    if chapter == "C4" or re.search(r"\bvirtual\b", c):
        add("polymorphism-virtual")
    if chapter == "C3" or re.search(r"\b(?:class|struct)\s+\w+\s*:[^{;\n]+", c):
        add("inheritance")
    if chapter == "C5" or re.search(r"\boperator\b", c) or "nạp chồng toán tử" in text or "đa năng hóa" in text:
        add("operator-overloading")
    if qtype == "compile-error":
        add("compile-error")
    if re.search(r"\b(friend|private|protected|public)\b", c) or "friend" in text:
        if re.search(r"\bfriend\b", c) or "friend" in text or qtype == "compile-error":
            add("friend-access")
    if re.search(r"\b(const|static)\b", c):
        add("const-static")
    if re.search(r"\b(new|delete)\b|->|\*\s*\w+", c):
        add("pointer-memory")
    if re.search(r"&\s*\w+|&\s*[,)=]", c) or "tham chiếu" in text:
        add("reference-parameter")
    if re.search(r"~[A-Z_a-z]\w*\s*\(|constructor|destructor|hàm dựng|hàm hủy", f"{c}\n{text}", re.I):
        add("constructor-destructor")
    if re.search(r"\bnamespace\b|::|sizeof\b", c) or "tầm vực" in text or "phạm vi" in text:
        add("namespace-scope")
    if re.search(r"\b(?:class|struct)\s+\w+", c) or not topics:
        add("class-object")

    return topics[:3]


def infer_difficulty(chapter: str, qtype: str, code: str | None, topics: list[str]) -> int:
    if not code:
        return 1
    lines = len(code.splitlines())
    if chapter in ("C4", "C6") or (qtype == "compile-error" and lines >= 18):
        return 3
    if chapter in ("C3", "C5") and lines >= 22:
        return 3
    if lines <= 14 and qtype == "code-output" and "pointer-memory" not in topics:
        return 1
    return 2


def pick_highlight_lines(code: str | None) -> list[int]:
    if not code:
        return []
    lines = code.splitlines()
    n = len(lines)
    if n == 0:
        return []

    patterns = [
        r"\b(virtual|template|throw|catch|operator|friend|static|const)\b",
        r"\b(new|delete)\b",
        r"~[A-Za-z_]\w*\s*\(",
        r"\bcout\s*<<",
    ]
    picked: list[int] = []
    for pat in patterns:
        for idx, ln in enumerate(lines, start=1):
            stripped = ln.strip()
            if not stripped or stripped.startswith(("#", "using ", "{", "}", "//")):
                continue
            if re.search(pat, stripped) and idx not in picked:
                picked.append(idx)
                if len(picked) >= 4:
                    return sorted(picked)

    # Fallback: pick first 1..2 non-boilerplate lines inside main or body
    for idx, ln in enumerate(lines, start=1):
        stripped = ln.strip()
        if not stripped or stripped.startswith(("#", "using ", "{", "}", "return 0")):
            continue
        if idx not in picked:
            picked.append(idx)
            if len(picked) >= 2:
                break
    return sorted(picked)


def split_explanation_steps(exp_text: str, correct_ans: str) -> list[str]:
    clean = re.sub(r"\s+", " ", (exp_text or "").strip())
    if not clean:
        return [f"1. Kết quả đúng theo chuẩn thực thi C++ là `{correct_ans}`."]
    # Split on sentence boundaries ". " or "→" when long
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", clean) if p.strip()]
    if len(parts) == 1 and len(parts[0]) > 140:
        sub = [p.strip() for p in re.split(r";\s+", parts[0]) if p.strip()]
        if len(sub) > 1:
            parts = sub
    parts = parts[:5]
    return [f"{i}. {p}" for i, p in enumerate(parts, start=1)]


def build_explanation(
    exp_text: str,
    options: list[str],
    correct_idx: int,
    qtype: str,
    topics: list[str],
) -> dict:
    correct_ans = options[correct_idx]
    clean_exp = re.sub(r"\s+", " ", (exp_text or "").strip())
    first_sentence = re.split(r"(?<=[.!?])\s+", clean_exp)[0] if clean_exp else ""
    if first_sentence and len(first_sentence) <= 180:
        verdict = f"Đáp án đúng là `{correct_ans}` — {first_sentence}"
    else:
        verdict = f"Đáp án đúng là `{correct_ans}`."

    steps = split_explanation_steps(exp_text, correct_ans)

    why_others: list[str] = []
    for i, opt in enumerate(options):
        if i == correct_idx:
            continue
        if len(why_others) >= 4:
            break
        ol = opt.lower()
        if qtype == "compile-error":
            why_others.append(
                f"{opt}: Chương trình gặp lỗi ngay ở bước biên dịch nên không thể chạy ra hoặc rơi vào phương án này."
            )
        elif "compile" in ol or "biên dịch" in ol:
            why_others.append(
                f"{opt}: Mã nguồn hoàn toàn hợp lệ về cú pháp và kiểu dữ liệu nên biên dịch thành công."
            )
        elif "runtime" in ol:
            why_others.append(
                f"{opt}: Chương trình thực thi bình thường, không phát sinh lỗi thực thi hay ngoại lệ chưa bắt."
            )
        elif "another" in ol or "khác" in ol:
            why_others.append(
                f"{opt}: Giá trị đúng (`{correct_ans}`) đã có sẵn trong danh sách lựa chọn."
            )
        else:
            why_others.append(
                f"{opt}: Không khớp với kết quả thực tế `{correct_ans}` sau khi lần lượt thực thi mã."
            )

    main_topic = topics[0] if topics else "class-object"
    takeaway = TOPIC_TAKEAWAYS.get(main_topic, TOPIC_TAKEAWAYS["class-object"])
    return {
        "verdict": verdict,
        "steps": steps,
        "whyOthersWrong": why_others,
        "takeaway": takeaway,
    }


def sanitize_prompt(prompt: str) -> str:
    p = prompt.strip()
    if LEAKED_ANSWER_RE.search(p):
        p = LEAKED_ANSWER_RE.sub("", p).strip()
    return p or "Kết quả thực hiện đoạn chương trình sau là gì?"


def apply_overrides_only() -> None:
    """Apply explanation_overrides.json directly to existing src/data/chapters/c1..c6.json."""
    overrides = (
        json.loads(OVERRIDES_JSON.read_text(encoding="utf-8"))
        if OVERRIDES_JSON.exists()
        else {}
    )
    updated = 0
    total = 0
    all_errors: list[str] = []
    seen_ids: set[str] = set()

    for ch in [f"C{i}" for i in range(1, 7)]:
        out_path = CHAPTERS_DIR / f"{ch.lower()}.json"
        qs = json.loads(out_path.read_text(encoding="utf-8"))
        for q in qs:
            total += 1
            sid = q.get("sourceId") or ""
            # Only override NEW imported questions (never touch preserved original IDs without -g)
            if "-g" in str(q.get("id", "")) and sid in overrides:
                q["explanation"] = overrides[sid]
                updated += 1
            qid = q.get("id", "")
            if qid in seen_ids:
                all_errors.append(f"Duplicate id: {qid}")
            seen_ids.add(qid)
            all_errors.extend(validate_question(q))
        if not all_errors:
            out_path.write_text(json.dumps(qs, ensure_ascii=False, indent=2), encoding="utf-8")

    if all_errors:
        print(f"Validation FAILED with {len(all_errors)} errors:")
        for e in all_errors[:30]:
            print("  -", e)
        raise SystemExit(1)

    print(f"Applied {updated} explanation overrides across {total} validated questions.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Import test.gdsc.dev questions into chapters.")
    parser.add_argument(
        "--apply-overrides-only",
        action="store_true",
        help="Apply explanation_overrides.json to src/data/chapters/ without re-running g++.",
    )
    args = parser.parse_args()
    if args.apply_overrides_only:
        apply_overrides_only()
        return
    existing = load_original_existing()
    raw = json.loads(RAW_JSON.read_text(encoding="utf-8"))
    overrides = (
        json.loads(OVERRIDES_JSON.read_text(encoding="utf-8"))
        if OVERRIDES_JSON.exists()
        else {}
    )

    ex_by_code: dict[str, list[dict]] = collections.defaultdict(list)
    ex_by_text: dict[str, list[dict]] = collections.defaultdict(list)
    for q in existing:
        nc = norm_code_relaxed(q.get("code"))
        if nc and len(nc) >= 25:
            ex_by_code[nc].append(q)
        else:
            ex_by_text[norm_text(q.get("prompt"))].append(q)

    chapters: dict[str, list[dict]] = {f"C{i}": [] for i in range(1, 7)}
    seen_ex_ids: set[str] = set()
    seen_new_keys: set[tuple[str, str]] = set()
    preserved_count = 0
    dropped_dups = 0
    new_items: list[tuple[str, dict]] = []

    for r in raw:
        nc = norm_code_relaxed(r.get("code"))
        nt = norm_text(r.get("questionText"))
        ex_q = None
        if nc and len(nc) >= 25 and nc in ex_by_code:
            ex_q = ex_by_code[nc][0]
        elif (not nc or len(nc) < 25) and nt in ex_by_text:
            ex_q = ex_by_text[nt][0]

        if ex_q is not None:
            if ex_q["id"] in seen_ex_ids:
                dropped_dups += 1
                continue
            seen_ex_ids.add(ex_q["id"])
            chapters[ex_q["chapter"]].append(copy.deepcopy(ex_q))
            preserved_count += 1
            continue

        key = ("C", nc) if (nc and len(nc) >= 25) else ("T", nt)
        if key in seen_new_keys:
            dropped_dups += 1
            continue
        seen_new_keys.add(key)

        ch = classify_new_chapter(r.get("code"))
        new_items.append((ch, r))

    # Build Question objects for new items
    seq_by_ch: dict[str, int] = collections.Counter()
    new_questions: list[dict] = []
    generic_records: list[dict] = []

    for ch, r in new_items:
        seq_by_ch[ch] += 1
        qid = f"{ch.lower()}-g{seq_by_ch[ch]:03d}"

        code = r.get("code")
        if isinstance(code, str):
            code = code.rstrip()
            if not code.strip():
                code = None
        else:
            code = None

        options = [str(o).strip() for o in (r.get("options") or [])]
        correct_idx = int((r.get("correctIndices") or [0])[0])
        correct_ans = options[correct_idx]
        prompt = sanitize_prompt(r.get("questionText") or "")
        qtype = infer_type(prompt, code, correct_ans)
        raw_exp = (r.get("explanation") or "").strip()
        topics = infer_topics(ch, qtype, prompt, code, raw_exp)
        difficulty = infer_difficulty(ch, qtype, code, topics)
        hl = pick_highlight_lines(code)

        ref_code = r.get("refCode") or ""
        if ref_code in overrides:
            explanation = overrides[ref_code]
        else:
            explanation = build_explanation(raw_exp, options, correct_idx, qtype, topics)

        q_obj = {
            "id": qid,
            "chapter": ch,
            "sourceId": ref_code,
            "sourceOrder": int(r.get("index") or 0),
            "type": qtype,
            "prompt": prompt,
            "code": code,
            "highlightLines": hl,
            "options": options,
            "correctIndex": correct_idx,
            "synthesizedOptions": False,
            "topics": topics,
            "difficulty": difficulty,
            "explanation": explanation,
            "rawNote": ref_code,
        }

        if (GENERIC_EXP_RE.search(raw_exp) or len(raw_exp) < 40) and ref_code not in overrides:
            generic_records.append(
                {
                    "id": qid,
                    "refCode": ref_code,
                    "chapter": ch,
                    "type": qtype,
                    "prompt": prompt,
                    "code": code,
                    "options": options,
                    "correctIndex": correct_idx,
                    "correctAnswer": correct_ans,
                    "rawExplanation": raw_exp,
                }
            )

        new_questions.append(q_obj)
        chapters[ch].append(q_obj)

    # Verify new code questions with g++ -std=c++17
    code_tasks = [(idx, q) for idx, q in enumerate(new_questions, start=1) if q["code"]]
    work_dir = ROOT / ".staging" / "gdsc_cki" / "bin_verify"
    shutil.rmtree(work_dir, ignore_errors=True)
    work_dir.mkdir(parents=True, exist_ok=True)
    mismatches: list[dict] = []
    stats = {"with_code": len(code_tasks), "compiled_ok": 0, "compile_error": 0, "other": 0}

    try:
        print(f"[g++] Verifying {len(code_tasks)} new C++ snippets...", flush=True)

        def _worker(pair: tuple[int, dict]) -> tuple[int, dict]:
            i, item = pair
            return i, run_gpp_check(item["code"], work_dir, i)

        checks: dict[int, dict] = {}
        with ThreadPoolExecutor(max_workers=3) as pool:
            for done, (i, chk) in enumerate(pool.map(_worker, code_tasks), start=1):
                checks[i] = chk
                if done % 60 == 0 or done == len(code_tasks):
                    print(f"  checked {done}/{len(code_tasks)}", flush=True)

        for idx, q in code_tasks:
            chk = checks[idx]
            q["compilerCheck"] = chk
            if chk["status"] == "compiled-ok":
                stats["compiled_ok"] += 1
            elif chk["status"] == "compile-error":
                stats["compile_error"] += 1
            else:
                stats["other"] += 1

            reason = detect_mismatch(q, chk)
            if reason:
                mismatches.append(
                    {
                        "id": q["id"],
                        "refCode": q["sourceId"],
                        "chapter": q["chapter"],
                        "reason": reason,
                        "compilerCheck": chk,
                        "correctAnswer": q["options"][q["correctIndex"]],
                    }
                )
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

    # Attach compilerCheck to generic_records if any
    by_id = {q["id"]: q for q in new_questions}
    for gr in generic_records:
        q = by_id[gr["id"]]
        if "compilerCheck" in q:
            gr["compilerCheck"] = q["compilerCheck"]

    GENERIC_OUT.write_text(json.dumps(generic_records, ensure_ascii=False, indent=2), encoding="utf-8")
    MISMATCHES_OUT.write_text(json.dumps(mismatches, ensure_ascii=False, indent=2), encoding="utf-8")

    # Validate all chapters
    all_errors: list[str] = []
    seen_ids: set[str] = set()
    per_ch_counts: dict[str, int] = {}

    for ch in [f"C{i}" for i in range(1, 7)]:
        qs = chapters[ch]
        per_ch_counts[ch] = len(qs)
        for q in qs:
            qid = q.get("id", "")
            if qid in seen_ids:
                all_errors.append(f"Duplicate id: {qid}")
            seen_ids.add(qid)
            all_errors.extend(validate_question(q))

    if all_errors:
        print(f"Validation FAILED with {len(all_errors)} errors:")
        for e in all_errors[:30]:
            print("  -", e)
        raise SystemExit(1)

    for ch in [f"C{i}" for i in range(1, 7)]:
        out_path = CHAPTERS_DIR / f"{ch.lower()}.json"
        out_path.write_text(json.dumps(chapters[ch], ensure_ascii=False, indent=2), encoding="utf-8")

    report = {
        "raw_total": len(raw),
        "preserved_untouched": preserved_count,
        "new_unique": len(new_questions),
        "internal_dups_dropped": dropped_dups,
        "final_total": sum(per_ch_counts.values()),
        "per_chapter": per_ch_counts,
        "gpp_stats": stats,
        "mismatches_flagged": len(mismatches),
        "generic_explanations_remaining": len(generic_records),
    }
    REPORT_OUT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
