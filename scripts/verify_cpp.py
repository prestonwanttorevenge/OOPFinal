#!/usr/bin/env python3
"""Merge transcribed C1 batches and verify every C++ snippet with g++ -std=c++17."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import glob
import json
import re
import shutil
import subprocess
import time
from pathlib import Path

COMPILE_ANSWER_HINTS = re.compile(
    r"(compile|compiler|biên dịch|lỗi cú pháp|error)", re.IGNORECASE
)
DYNAMIC_OUTPUT_HINTS = re.compile(
    r"(garbage|rác|address|địa chỉ|random|undefined|runtime|segmentation|another|khác)",
    re.IGNORECASE,
)


def sanitize_cpp(code: str) -> str:
    sanitized = re.sub(r'system\s*\(\s*"pause"\s*\)\s*;', "/* system(\"pause\"); */", code, flags=re.I)
    sanitized = re.sub(r"#\s*include\s*<conio\.h>", "// #include <conio.h>", sanitized)
    sanitized = re.sub(r"\b_?getch\s*\(\s*\)\s*;", "/* getch(); */", sanitized)
    return sanitized


def compact_error(stderr: str, max_lines: int = 4) -> str:
    lines = [ln.strip() for ln in stderr.splitlines() if ln.strip()]
    error_lines = [ln for ln in lines if "error:" in ln or "note:" in ln]
    chosen = (error_lines or lines)[:max_lines]
    text = "\n".join(chosen)
    if len(text) > 500:
        text = text[:497] + "..."
    return text


def normalize_ws(s: str) -> str:
    return re.sub(r"\s+", "", s.strip())


def run_gpp_check(code: str, work_dir: Path, idx: int) -> dict:
    src_file = work_dir / f"q_{idx}.cpp"
    exe_file = work_dir / f"q_{idx}.exe"
    src_file.write_text(sanitize_cpp(code), encoding="utf-8")

    comp = None
    for attempt in range(3):
        try:
            comp = subprocess.run(
                ["g++", "-std=c++17", "-O0", "-fdiagnostics-color=never", str(src_file), "-o", str(exe_file)],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=15,
            )
            break
        except subprocess.TimeoutExpired:
            return {"status": "compile-error", "output": "g++ compilation timed out (8s)", "verified": True}
        except PermissionError:
            if attempt < 2:
                time.sleep(0.35)
                continue
            return {"status": "compile-error", "output": "g++ invocation blocked transiently", "verified": True}
    assert comp is not None

    if comp.returncode != 0:
        return {
            "status": "compile-error",
            "output": compact_error(comp.stderr or comp.stdout),
            "verified": True,
        }

    run_res = None
    for attempt in range(3):
        try:
            run_res = subprocess.run(
                [str(exe_file)],
                stdin=subprocess.DEVNULL,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=2,
            )
            break
        except subprocess.TimeoutExpired:
            return {"status": "timeout", "output": "Execution timed out (2s)", "verified": True}
        except PermissionError as exc:
            if attempt < 2:
                time.sleep(0.35)
                continue
            return {"status": "runtime-error", "output": f"Execution blocked: {exc}", "verified": True}
    assert run_res is not None

    if run_res.returncode != 0:
        err_msg = (run_res.stderr or run_res.stdout or "").strip()[:300]
        return {
            "status": "runtime-error",
            "output": f"Exit code {run_res.returncode}: {err_msg}".strip(),
            "verified": True,
        }

    stdout = run_res.stdout.strip()
    if len(stdout) > 400:
        stdout = stdout[:397] + "..."
    return {"status": "compiled-ok", "output": stdout, "verified": True}


def detect_mismatch(q: dict, check: dict) -> str | None:
    ans = q["options"][q["correctIndex"]]
    claims_compile_err = q.get("type") == "compile-error" or bool(COMPILE_ANSWER_HINTS.search(ans))
    status = check["status"]

    if claims_compile_err and status == "compiled-ok":
        return f"Question expects compile error (answer={ans!r}), but g++ compiled & printed {check['output']!r}"

    if status == "compile-error" and not claims_compile_err:
        return f"g++ failed to compile ({check['output']}), but question expects {ans!r} (type={q.get('type')})"

    if status == "compiled-ok" and q.get("type") == "code-output":
        if DYNAMIC_OUTPUT_HINTS.search(ans):
            return None
        norm_out = normalize_ws(check["output"])
        norm_ans = normalize_ws(ans)
        if norm_out and norm_ans and norm_out != norm_ans:
            # Allow cases where answer contains formatting notes like "2 2" vs "22" only if exact match fails
            return f"g++ stdout {check['output']!r} differs from selected answer {ans!r}"

    return None


def main() -> None:
    parser = argparse.ArgumentParser(description="Merge batches and verify C++ questions with g++.")
    parser.add_argument("--chapter", default="C1", help="Chapter code (default: C1)")
    args = parser.parse_args()

    ch_lower = args.chapter.lower()
    staging_dir = Path(__file__).resolve().parent.parent / ".staging" / ch_lower
    batch_files = sorted(glob.glob(str(staging_dir / "batches" / "batch_*.json")))
    if not batch_files:
        raise SystemExit(f"No batch files found in {staging_dir / 'batches'}")

    raw_items: list[dict] = []
    for bf in batch_files:
        data = json.loads(Path(bf).read_text(encoding="utf-8"))
        if isinstance(data, dict) and "items" in data:
            raw_items.extend(data["items"])
        elif isinstance(data, list):
            raw_items.extend(data)

    raw_items.sort(key=lambda x: x.get("sourceOrder", 0))

    skipped: list[dict] = []
    questions: list[dict] = []
    for item in raw_items:
        if item.get("skip"):
            skipped.append(item)
            continue
        questions.append(item)

    mismatches: list[dict] = []
    stats = {"total": len(questions), "with_code": 0, "compiled_ok": 0, "compile_error": 0, "runtime_or_timeout": 0}

    work_dir = staging_dir / "bin"
    shutil.rmtree(staging_dir / "bin_test", ignore_errors=True)
    shutil.rmtree(work_dir, ignore_errors=True)
    work_dir.mkdir(parents=True, exist_ok=True)
    try:
        code_tasks: list[tuple[int, dict]] = []
        for idx, q in enumerate(questions, start=1):
            q["id"] = f"{ch_lower}-{idx:03d}"
            q.pop("skip", None)
            q.pop("skipReason", None)
            code = q.get("code")
            if code and isinstance(code, str) and code.strip():
                code_tasks.append((idx, q))
            else:
                q["code"] = None
                q.pop("compilerCheck", None)

        stats["with_code"] = len(code_tasks)
        print(f"[{args.chapter}] Verifying {len(code_tasks)} C++ snippets with g++ (4 workers)...", flush=True)

        def _worker(pair: tuple[int, dict]) -> tuple[int, dict]:
            i, item = pair
            return i, run_gpp_check(item["code"], work_dir, i)

        checks_by_idx: dict[int, dict] = {}
        with ThreadPoolExecutor(max_workers=3) as pool:
            for done_count, (i, check) in enumerate(pool.map(_worker, code_tasks), start=1):
                checks_by_idx[i] = check
                if done_count % 40 == 0 or done_count == len(code_tasks):
                    print(f"  checked {done_count}/{len(code_tasks)}", flush=True)

        for idx, q in code_tasks:
            check = checks_by_idx[idx]
            q["compilerCheck"] = check
            if check["status"] == "compiled-ok":
                stats["compiled_ok"] += 1
            elif check["status"] == "compile-error":
                stats["compile_error"] += 1
            else:
                stats["runtime_or_timeout"] += 1

            reason = detect_mismatch(q, check)
            if reason:
                mismatches.append(
                    {
                        "id": q["id"],
                        "sourceId": q.get("sourceId"),
                        "sourceOrder": q.get("sourceOrder"),
                        "reason": reason,
                        "compilerCheck": check,
                        "correctAnswer": q["options"][q["correctIndex"]],
                        "rawNote": q.get("rawNote", ""),
                    }
                )
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)

    (staging_dir / "skipped.json").write_text(
        json.dumps(skipped, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (staging_dir / "merged.json").write_text(
        json.dumps(questions, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (staging_dir / "mismatches.json").write_text(
        json.dumps(mismatches, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print(
        f"[{args.chapter}] Merged {stats['total']} questions ({len(skipped)} skipped). "
        f"Code questions: {stats['with_code']} -> ok={stats['compiled_ok']}, "
        f"compile_err={stats['compile_error']}, other={stats['runtime_or_timeout']}. "
        f"Mismatches flagged: {len(mismatches)}"
    )


if __name__ == "__main__":
    main()
