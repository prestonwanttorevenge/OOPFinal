# OOP Final Arena — Design Specification

- **Date:** 2026-12-02
- **Target Repo:** `https://github.com/prestonwanttorevenge/OOPFinal`
- **Live URL:** `https://prestonwanttorevenge.github.io/OOPFinal/`
- **Execution Strategy:** Approach A — Complete application + 100% cleanly transcribed & `g++`-verified Chapter 1 (`C1`) first, with modular chapter loading ready for `C2`–`C6`.

## 1. Product Intent & Goals
Personal C++ Object-Oriented Programming (OOP) exam-preparation workbench built for focused study, diagnostic clarity, and sustained motivation:
- **Zero blurry screenshots:** Every question is transcribed into crisp syntax-highlighted C++ (`JetBrains Mono`, ligatures disabled) and clean multiple-choice options with line-level highlight support and structured Vietnamese technical explanations.
- **Compiler-backed accuracy:** All code questions are compiled and executed with local `g++ -std=c++17` to verify real compiler errors vs. runtime outputs against the source notes.
- **100% Local Personal Profile:** All progress, spaced-repetition intervals, topic diagnostics, study streaks, personal notes, and achievements persist in `localStorage` (`oop_arena_profile_v1`) with full JSON export/import backup.
- **Achievement-driven motivation:** C++ Rank progression (`Lv.1 int main()` through `Lv.7 OOP Grandmaster`), live combo multipliers, 20 achievements across 4 categories, unlock toast notifications, and a 12-week study activity heatmap.

## 2. Aesthetic Direction — "Compiler Workbench"
- **Dark Default ("Compiler Workbench"):** Canvas `#0D1117`, Surface `#161B22`, Elevated `#1C2128`, Code `#0B0F14`, Accent `#2F81F7`, Gold `#E3B341`, Pass `#3FB950`, Fail `#F85149`.
- **Light Mode ("Paper Blueprint"):** Canvas `#F6F8FA`, Surface `#FFFFFF`, Elevated `#F0F3F6`, Code `#F8FAFC`, Accent `#0969DA`, Gold `#BF8700`, Pass `#1A7F37`, Fail `#CF222E`.
- **Typography:** `Be Vietnam Pro` for Vietnamese UI and explanations; `JetBrains Mono` (`font-variant-ligatures: none`) for C++ code and inline tokens.
- **Constraints:** Zero purple gradients, zero emojis as UI icons (`lucide-react` SVGs only), keyboard-first navigation (`1–5`, `Enter`, `F`, `N`, `←/→`), WCAG 2.1 AA contrast, `prefers-reduced-motion` support.

## 3. Architecture
- **Frontend:** Vite + React 19 + TypeScript + Tailwind CSS v4 + `highlight.js` (`cpp` language module only).
- **Data Pipeline:**
  1. `scripts/extract_docx.py` — extracts raw chapter images, deduplicates by MD5 hash, pairs with Word `rawNote`s into `.staging/<chapter>/manifest.json`.
  2. Parallel vision workflow (`run_workflow`) — transcribes questions into strict JSON with `highlightLines`, `topics`, `difficulty`, and structured Vietnamese `explanation`.
  3. `scripts/verify_cpp.py` — compiles/runs every code snippet via `g++ -std=c++17` and flags any mismatch against `correctIndex`.
  4. `scripts/validate_questions.py` — enforces schema invariants and writes `src/data/chapters/c1.json`.
- **Deployment:** Static build (`base: '/OOPFinal/'`) deployed via `.github/workflows/deploy.yml` to GitHub Pages.
