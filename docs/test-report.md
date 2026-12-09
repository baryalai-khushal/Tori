# Tori verification and validation report

## Tori 1.2 Windows verification

Lint, TypeScript, 27 unit and integration tests, 5 curriculum checks, the production build and the unsigned x64 NSIS build passed. All nine desktop scenarios passed in separate runs against the production renderer and the installed application. An earlier source run missed an analyser sample during concurrent packaging. The isolated source run and installed runs passed the audio probe. The suite exercised native Backspace, lesson resume, a keyboard-only Quick test, Pause and Focus mode, dialog focus, locally written PNGs, profile persistence, and the three-language visual review.

The disposable upgrade installed the original 1.1.0 executable, seeded English and Dari profiles, and replaced the application with 1.2.0. It compared profile preferences, mastery, practice history, a custom text and a milestone, then restored and re-exported the original backup. The fixture uninstalled the app at the end. The retained 1.0.0 and 1.1.0 binaries still match their original SHA-256 checksums.

See the [design evidence](design-1.2.md) for the actual Windows client sizes, language and theme combinations, contrast ratios and independent checks still open.

## Tori 1.1 results

The Windows 11 build used Node.js 22.15.0, Electron 45.6.1, Vitest 5.1.2, Playwright 1.65.1 and electron-builder 26.18.0. The [baseline reproduction](upgrade-verification.md) records the observed symptoms separately from the learner's report.

| Check | 1.1 result |
| --- | --- |
| Clean lockfile installation | `npm ci --ignore-scripts` passed in a new fixture folder, and SQLite 3.53.4 opened in Node. |
| Lint and strict TypeScript | Passed |
| Content validation | Five checks passed. The generated inventory contains exact counts and per-layout coverage. |
| Unit and integration | 27 checks passed, including scoring, editing, backup, recommendations and policy-separated bests. |
| Desktop production renderer | Seven Electron scenarios passed, including the two previous workflows and five 1.1 journeys. |
| Windows x64 NSIS package | Built unsigned. The genuine 1.0 installer was retained and checked against its baseline SHA-256. |
| `node scripts/benchmark-engine.mjs` | 60,000-unit target and 10,000 measured edit-and-stats commits after warm-up. Median 0.81 ms, p95 4.77 ms, maximum 51.11 ms on the test machine. This is engine-only timing. |

The English test retained `cax`, marked the wrong glyph and word, deleted one glyph with Backspace, and finished at 87.5% accuracy. The scored word gate refused to submit the wrong final word and stored one result after repair. The Pashto test retained `ش` in the RTL editor and offered a substitution drill and fresh follow-up. The Dari test covered `کباب` versus `کتاب`, repeated native Backspace, half-space editing, replacement, and realignment after extra and missing letters.

The audio fixture observed the actual Web Audio graph at the connection to the destination. All three previews and a live error produced non-silent samples. An error emitted a single cue without a companion click. Mute suppressed output and persisted, along with the chosen volume and click setting. Real-device listening is a separate pending check.

All six units opened for each language. The course fixture completed a lesson and checkpoint, restarted, and confirmed Continue opened the next activity. During development, validation found two legacy lesson bodies per language that repeated standalone passages. The new bodies retain their original lesson IDs. Desktop testing also exposed ambiguous language-control labels and an existing test that needed to erase its now-retained mistake. Explicit labels and a native Backspace corrected those failures.

## Genuine Windows installer upgrade

The test installed the retained 1.0.0 NSIS package, created two profiles through the actual app, completed a guided lesson and three library passages, and exported a backup with a custom passage and an earned milestone. Installing 1.1.0 in the same disposable folder preserved each profile setting, record and score. The saved English lesson still showed Completed in the 1.1 course. Offline restore and re-export of the 1.0 backup succeeded. The script used isolated learner data and avoided the personal data directory.

All seven Playwright scenarios also passed through the installed 1.1.0 executable. The fixture was uninstalled successfully. The installed evidence includes English light, Pashto dark, and Dari high-contrast screenshots before and after repair. [English error](teacher/evidence/english-error.png) · [Pashto error](teacher/evidence/pashto-error-dark.png) · [Dari error](teacher/evidence/dari-error-contrast.png)

Visual inspection found that on the initial dark screen an erroneous active glyph inherited the lime caret background. The final CSS gives that glyph the higher-priority error background. Computed error foreground to background contrast ratios are 4.90:1 in light, 5.50:1 in dark, and 6.45:1 in high contrast. The keyboard hint and guide appear before the optional statistics when vertical space is limited.

The six screenshots render at 1365 × 769 physical pixels for the target-size window on the 125% test display. The three-page PDF, three-page editable DOCX preview and 11 PowerPoint-rendered slides were visually inspected. Native-reader review, physical Windows layouts and modifiers, Windows 10, operating-system IMEs, real-device listening, native Word rendering and independent classroom acceptance remain open. The app is an unsigned candidate. Audio was verified at the analyser, before the physical output device.

## Archived 1.0 verification

## Environment and results

Checks ran on Windows 11 x64 build 26200 on 9 December 2026 Kabul time, using a 12th Gen Intel Core i7-12800H, Node.js 22.15.0, and npm 11.6.2. The locked build used Electron 45.6.1, electron-vite 6.0.0, React 19.2.8, better-sqlite3 13.0.3, Zod 4.6.7, i18next 27.2.11, Vite 8.4.2, Vitest 5.1.2, Playwright 1.65.1 and electron-builder 26.18.0.

| Command or check | Expected | Actual |
| --- | --- | --- |
| `npm ci --ignore-scripts` | A clean lockfile install can load its SQLite binary | Passed. SQLite 3.53.4 opened in Node. |
| `npm run lint` | ESLint exits successfully | Passed |
| `npm run typecheck` | Strict TypeScript exits successfully | Passed |
| `npm run validate:content` | Language structure, curriculum links and coverage pass | 4 passed |
| `npm test` | Engine, curriculum, renderer and native Node SQLite fixtures pass | 20 passed, including the 4 content checks |
| `npm run build` | Main, preload and renderer build with local assets | Passed |
| `npm run test:e2e` | Windows desktop journeys complete | 2 passed using synthetic input |
| `npm run package:win` | Unsigned full NSIS Windows x64 installer built | Passed |
| `scripts/verify-installer.ps1` | Install, exercise the packaged application, relaunch and uninstall | Passed on Windows 11 in an isolated test folder. |
| `scripts/verify-installer.ps1 -PreviousInstaller .tori-cache/upgrade-fixture/Tori-0.9.0-Windows-x64.exe` | Install a labeled fixture, save practice, upgrade and confirm ownership and mastery | Passed. Fixture executable reported 0.9.0 and the upgraded executable reported 1.0.0. |
| `node --experimental-transform-types scripts/benchmark-engine.mjs` | Reproducible engine-only timing sample | 60,000-unit target, 10,000 measured commits, p50 about 0.0028 ms, p95 about 0.0065 ms and maximum 5.69 ms |

The benchmark times `edit` plus `stats` after 10,000 warm-up commits in Node. It excludes the renderer, input method, local files and startup. The separate desktop tests run the production renderer under Electron. They cover an offline lesson with a corrected error, results, a local PNG write, clipboard reporting, targeted review, saved preferences and lesson mastery after relaunch. The second test exercises synthetic Pashto composition, malformed UTF-8 import recovery, and a Dari lesson.

The installed build completed offline Dari practice with the bundled Arabic-script font. It wrote a versioned backup, restored preferences and session data, and recovered lesson mastery after restarting. The uninstaller removed the test executable. Playwright supplied the selected backup path to the Electron dialog methods. Actual interaction with the Windows dialog remains a manual check.

The upgrade fixture used the current source under version 0.9.0 to exercise the installer path and isolated per-user test data. It was never published. The SQLite migration test separately exercised pre-existing version 1 database rows. The installed Windows display reported a scale factor of 1.25. The scaled layout check used a 1092 × 615 DIP content area, approximately 1366 × 768 physical pixels, and verified that the Dari view had no horizontal overflow. Full accessibility and scaling walkthroughs remain open. [Installed Dari screenshot](teacher/evidence/installed-dari-125-percent.png)

## Defects observed during verification

- Modern Microsoft layout documents use different state names and Persian keyboard row structure. Layout extraction initially produced incomplete maps. The corrected parser passed all three content suites.
- A literal interval multiplier yielded a floating-point difference against a 28.8 WPM fixture. Using the specified numerator and denominator resolved the test.
- The session host set `ELECTRON_RUN_AS_NODE` and the workspace AppContainer ACL blocked sandboxed subprocess access to the Electron distribution. The test runner filters the inherited variable. Desktop tests passed using an isolated temporary copy of the same Electron distribution under a normal Windows directory ACL with renderer sandboxing enabled.
- The initial persisted-progress locator failed while the screenshot and database showed the correct lesson mastery. The test now identifies the first lesson and asserts its rendered completion text.
- npm and the builder initially attempted implicit native builds despite the included Windows N-API binary. CI installs from the lockfile with scripts disabled, then explicitly installs Electron. Packaging uses the shipped prebuild. The Windows signing configuration skips code signing and retains icon and metadata editing.

## Hands-on and acceptance plan

The [acceptance procedures](acceptance-tests.md) describe the product additions. Automated coverage is linked in the [traceability matrix](traceability-matrix.md). Independent acceptance, physical key and Shift mapping validation, Windows 10 coverage, system sleep behavior, display scaling and assistive technology walkthroughs are separate evidence from synthetic tests. Use a clean test profile and record actual and expected results, screenshots, Windows build, layout ID and machine. A release gate remains open when the relevant evidence is missing.

School or classroom approval and native-reader review remain pending. The installer is unsigned.

The report PDF and all 11 PowerPoint-exported slides were visually inspected. The editable DOCX was reopened structurally and rendered to a three-page preview with both screenshots. Native Word automation stalled, so native Word rendering remains unverified.
