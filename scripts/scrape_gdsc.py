#!/usr/bin/env python3
"""Headed Playwright scraper for test.gdsc.dev/view-all/.../cki."""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, Page, Response, sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

TARGET_URL = "https://test.gdsc.dev/view-all/f97055db-f0b2-4640-9e44-032fc41584a5/cki"
ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / ".staging" / "gdsc_cki"
NET_DIR = OUT_DIR / "network_json"


def launch_visible_browser(p) -> Browser:
    """Try Chromium first, then Chrome, then Edge (always headed)."""
    attempts = [
        ("chromium", {"headless": False}),
        ("chrome", {"headless": False, "channel": "chrome"}),
        ("msedge", {"headless": False, "channel": "msedge"}),
    ]
    last_err: Exception | None = None
    for label, kwargs in attempts:
        try:
            print(f"[browser] Launching {label} (headless=False)...", flush=True)
            browser = p.chromium.launch(**kwargs)
            print(f"[browser] Launched {label}.", flush=True)
            return browser
        except Exception as exc:
            print(f"[browser] {label} failed: {exc}", flush=True)
            last_err = exc
    raise RuntimeError(f"Could not launch any visible browser: {last_err}")


def is_login_gate(page: Page) -> bool:
    url = page.url.lower()
    if "/view-all/" not in url:
        return True
    if any(tok in url for tok in ("/login", "/auth", "/signin", "accounts.google.com")):
        return True
    try:
        info = page.evaluate(
            """() => {
                const text = (document.body?.innerText || '').trim();
                const lower = text.toLowerCase();
                const hasLoginBtn = /đăng nhập|sign in|log in|continue with google/i.test(lower);
                const len = text.length;
                return { len, hasLoginBtn };
            }"""
        )
        if info["hasLoginBtn"] and info["len"] < 1200:
            return True
    except Exception:
        pass
    return False


def wait_for_content_or_login(page: Page, max_wait_sec: int = 180) -> None:
    """Wait for initial hydration; if gated behind login, wait up to 180s for user."""
    time.sleep(3.0)
    if is_login_gate(page):
        print(
            "WAITING FOR USER LOGIN IN BROWSER... (waiting up to 180s for /view-all/ content)",
            flush=True,
        )
        deadline = time.time() + max_wait_sec
        while time.time() < deadline:
            time.sleep(2.0)
            if not is_login_gate(page):
                print("[auth] Login / target route detected! Continuing...", flush=True)
                time.sleep(2.5)
                break
        else:
            print("[auth] Timed out waiting for login.", flush=True)

    # Wait briefly for body text to stabilize after initial API fetches
    prev_len = -1
    for _ in range(8):
        try:
            cur_len = page.evaluate("() => (document.body?.innerText || '').length")
        except Exception:
            cur_len = 0
        if cur_len > 200 and cur_len == prev_len:
            break
        prev_len = cur_len
        time.sleep(0.8)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    NET_DIR.mkdir(parents=True, exist_ok=True)
    # Clean old network captures
    for old_f in NET_DIR.glob("resp_*"):
        old_f.unlink()

    network_index: list[dict[str, Any]] = []
    resp_counter = 0

    with sync_playwright() as p:
        browser = launch_visible_browser(p)
        context = browser.new_context(viewport={"width": 1400, "height": 900})
        page = context.new_page()

        def handle_response(resp: Response) -> None:
            nonlocal resp_counter
            url = resp.url
            ct = (resp.headers.get("content-type") or "").lower()
            is_interesting = (
                "json" in ct
                or "_next/data" in url
                or "/api/" in url
                or "rsc" in ct
                or "_rsc=" in url
                or "supabase" in url
                or "firebase" in url
            )
            if not is_interesting:
                return
            # Skip static assets like manifest/favicon if tiny/irrelevant, still log JSON
            try:
                body_bytes = resp.body()
            except Exception as exc:
                network_index.append(
                    {
                        "url": url,
                        "status": resp.status,
                        "content_type": ct,
                        "error": str(exc),
                    }
                )
                return

            resp_counter += 1
            text_body = body_bytes.decode("utf-8", errors="replace")
            parsed: Any = None
            top_keys: Any = None
            ext = "txt"
            try:
                parsed = json.loads(text_body)
                ext = "json"
                if isinstance(parsed, dict):
                    top_keys = list(parsed.keys())[:20]
                elif isinstance(parsed, list):
                    top_keys = f"list[{len(parsed)}]"
            except Exception:
                ext = "json" if "json" in ct else "txt"

            fname = f"resp_{resp_counter:03d}.{ext}"
            (NET_DIR / fname).write_text(text_body, encoding="utf-8")
            network_index.append(
                {
                    "url": url,
                    "status": resp.status,
                    "content_type": ct,
                    "file": fname,
                    "size": len(body_bytes),
                    "top_keys": top_keys,
                }
            )

        page.on("response", handle_response)

        print(f"[nav] Going to {TARGET_URL}", flush=True)
        page.goto(TARGET_URL, wait_until="domcontentloaded", timeout=60000)

        wait_for_content_or_login(page, max_wait_sec=180)

        print(f"[page] Current URL: {page.url}", flush=True)
        print(f"[page] Title: {page.title()}", flush=True)

        page.screenshot(path=str(OUT_DIR / "screenshot_top.png"), full_page=False)
        (OUT_DIR / "page_initial.html").write_text(
            page.evaluate("() => document.documentElement.outerHTML"),
            encoding="utf-8",
        )

        # Smooth visible scroll through the page so user can watch & lazy items render
        print("[scroll] Scrolling visibly through the page...", flush=True)
        stable_bottom_checks = 0
        last_height = 0
        step_count = 0
        max_steps = 450

        while step_count < max_steps:
            step_count += 1
            metrics = page.evaluate(
                """() => {
                    window.scrollBy({ top: 900, left: 0, behavior: 'auto' });
                    return {
                        scrollY: window.scrollY,
                        innerHeight: window.innerHeight,
                        scrollHeight: document.documentElement.scrollHeight
                    };
                }"""
            )
            time.sleep(0.16)
            sh = metrics["scrollHeight"]
            at_bottom = metrics["scrollY"] + metrics["innerHeight"] >= sh - 8
            if at_bottom:
                if sh == last_height:
                    stable_bottom_checks += 1
                else:
                    stable_bottom_checks = 0
                last_height = sh
                if stable_bottom_checks >= 3:
                    break
                time.sleep(0.45)
            else:
                stable_bottom_checks = 0
                last_height = sh

        print(f"[scroll] Finished scrolling after {step_count} steps (height={last_height}).", flush=True)

        # Scroll back briefly or stay and capture DOM probe
        dom_probe = page.evaluate(
            """() => {
                const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4')).map(el => ({
                    tag: el.tagName,
                    text: (el.innerText || '').trim().slice(0, 200)
                }));
                const imgs = Array.from(document.querySelectorAll('img')).map(el => ({
                    src: el.getAttribute('src'),
                    alt: el.getAttribute('alt')
                }));
                const codeBlocks = Array.from(document.querySelectorAll('pre, code')).slice(0, 30).map(el => ({
                    tag: el.tagName,
                    cls: el.className,
                    text: (el.innerText || '').slice(0, 300)
                }));
                const buttons = Array.from(document.querySelectorAll('button, a[role="button"]')).slice(0, 60).map(el => (el.innerText || '').trim()).filter(Boolean);
                const scripts = Array.from(document.querySelectorAll('script')).map((s, idx) => ({
                    idx,
                    id: s.id || null,
                    type: s.type || null,
                    src: s.src || null,
                    len: (s.textContent || '').length,
                    hasNextF: (s.textContent || '').includes('__next_f'),
                    hasNextData: s.id === '__NEXT_DATA__'
                }));
                return {
                    url: location.href,
                    title: document.title,
                    bodyTextLen: (document.body?.innerText || '').length,
                    bodyPreview: (document.body?.innerText || '').slice(0, 1500),
                    headings,
                    imgCount: imgs.length,
                    imgsSample: imgs.slice(0, 25),
                    codeBlockCount: document.querySelectorAll('pre, code').length,
                    codeBlocksSample: codeBlocks.slice(0, 10),
                    buttonsSample: buttons.slice(0, 40),
                    scripts
                };
            }"""
        )

        (OUT_DIR / "page_final.html").write_text(
            page.evaluate("() => document.documentElement.outerHTML"),
            encoding="utf-8",
        )
        (OUT_DIR / "dom_probe.json").write_text(
            json.dumps(dom_probe, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        (OUT_DIR / "network_index.json").write_text(
            json.dumps(network_index, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

        print(
            f"[done] Captured {len(network_index)} network entries, "
            f"bodyTextLen={dom_probe['bodyTextLen']}, imgs={dom_probe['imgCount']}, "
            f"codeBlocks={dom_probe['codeBlockCount']}",
            flush=True,
        )
        browser.close()


if __name__ == "__main__":
    main()
