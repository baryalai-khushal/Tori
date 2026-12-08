# Tori 1.0 requirements traceability

Implementation status records source coverage. Check the [test report](test-report.md) for execution evidence and [acceptance procedures](acceptance-tests.md) for manual criteria.

| Requirement | Component and implementation path | Verification | Status |
| --- | --- | --- | --- |
| TORI-FR-SETUP | Profile setup and calibration, `src/renderer/src/views.tsx` | Desktop profile journey and RTL compose fixture | Implemented. Physical calibration pending. |
| TORI-FR-COURSE | Course and passages, `src/shared/course.ts`, `src/shared/passages.ts` | `tests/content.test.ts`, course completion in desktop journey | Structural checks pass. Native review pending. |
| TORI-FR-MODE | Practice setup, exercise factory and engine, `src/renderer/src/drills.ts`, `src/shared/typing.ts` | Typing tests for time, words, characters, repeat, completion | Core modes implemented. Generated exercise replay and alternative generation need further UI coverage. |
| TORI-FR-SCORE | Engine and committed input, `src/shared/typing.ts`, `src/renderer/src/Practice.tsx` | Typing fixture and desktop input criteria | Engine tests pass. Physical input pending. |
| TORI-FR-LIBRARY | Text library and main import, `src/renderer/src/views.tsx`, `src/main/index.ts` | Desktop malformed UTF-8 import case | Implemented. Functional UI verification is tracked in the test report. |
| TORI-FR-PROGRESS | Progress view and filters, `src/renderer/src/views.tsx`, `src/shared/progress.ts` | Store and best-score tests | Store criteria pass. |
| TORI-FR-DATA | SQLite store, `src/main/store.ts` | Store tests for migration, backup and restore, scope and retry | Store criteria pass. Native dialog acceptance pending. |
| TORI-NFR-OFFLINE | Production Electron and local assets, `src/main/index.ts`, `electron.vite.config.ts` | Offline Playwright fixture and installed smoke | Offline Windows 11 desktop and installed smoke passed. |
| TORI-NFR-INPUT | Keyboard map and logical direction, `src/shared/layouts.json`, `src/renderer/src/Practice.tsx` | Content coverage and desktop RTL fixture | Source verification passes. Physical layouts pending. |
| TORI-NFR-ACCESS | Label and keyboard behavior, `src/renderer/src/views.tsx`, `src/renderer/src/style.css` | Renderer labeled selector test and scaled hands-on walkthrough | Selector test passes. Full accessibility and scaling pending. |
| TORI-NFR-PACKAGE | NSIS config and Windows job, `package.json`, `.github/workflows/windows.yml` | Installer build, first install, upgrade, relaunch, uninstall | Passed on Windows 11 with the labeled upgrade fixture. Windows 10 pending. |
| TORI-FR-STAT-01 | Practice view and profile preference, `src/renderer/src/Practice.tsx`, `src/main/store.ts` | AT-STAT-01, desktop profile journey | Implemented. Full procedure pending. |
| TORI-FR-STAT-02 | Typing attempts and active clock, `src/shared/typing.ts` | AT-STAT-02 and AT-STAT-03, `tests/typing.test.ts` | Unit timing and scoring pass. |
| TORI-FR-STAT-03 | Interval samples and Help, `src/shared/typing.ts`, `src/renderer/src/views.tsx` | AT-STAT-03 and AT-STAT-04, `tests/typing.test.ts` | Unit boundary fixtures pass. End-to-end focus/sleep verification pending. |
| TORI-FR-CARD-01 | Canvas and name control, `src/renderer/src/Modal.tsx` | AT-CARD-01 and AT-CARD-02, desktop profile journey | Implemented. Three-language visual check pending. |
| TORI-FR-CARD-02 | Save As and atomic write, `src/main/index.ts` | AT-CARD-01 and AT-CARD-03, desktop profile journey | Offline PNG write passed. Real dialog cancel and write failure pending. |
| TORI-FR-MILE-01 | Eligibility and Progress, `src/shared/progress.ts`, `src/renderer/src/views.tsx` | AT-MILE-01 and AT-MILE-02, `tests/store.test.ts` | Store fixtures pass. |
| TORI-FR-MILE-02 | Profile data and awards, `src/main/store.ts` | AT-MILE-03, `tests/store.test.ts` | Store isolation and retry fixtures pass. |
| TORI-FR-ISSUE-01 | Report view and clipboard, `src/renderer/src/Modal.tsx`, `src/main/index.ts` | AT-ISSUE-01 and AT-ISSUE-02, desktop profile journey | Implemented. Clipboard fault and RTL excerpt verification pending. |
