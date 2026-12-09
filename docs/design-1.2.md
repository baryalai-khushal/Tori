# Tori 1.2 interaction design

Tori keeps the current passage, its typing field and the actions required to finish within one view. Home shows the next guided lesson and offers a one-minute test and mistake practice. The profile, interface language and practice language are independently selectable.

## What the 1.1 audit found

| Screen | Observed in the running 1.1 app | 1.2 response |
| --- | --- | --- |
| Home and Courses | The green welcome banner and tilted keys drew attention from the first-lesson button. The unit controls showed pale text on a pale surface and wrapped into several rows. | Home describes the next lesson with its language and unit. Courses has a readable outline and text labels for current, completed and available lessons. |
| Lesson resume | A disposable Dari profile opened Unit 4 and relaunched into the first lesson. | Tori saves the last unfinished lesson ID by profile and language. Continue reopens that lesson at the beginning. |
| Live typing and Results | The current time appeared in the header, WPM required the detailed panel, and the guide extended below the short window. Results assigned six statistics equal prominence and presented several competing buttons. | The live clock and WPM sit above the passage, with the guide under the essential controls. Results leads with WPM and accuracy and highlights a drill when the session has a specific mistyped character. |

## Type, color and layout

The light canvas is `#F7F6F2` with white surfaces and `#24539A` actions. Dark uses `#171B1F`, `#20262B` and `#9DBFFF` respectively. Primary text, muted text, boundaries, selected states, feedback, focus and chart marks use distinct semantic roles. Panels share square edges. Buttons and inputs have 4 px corners, dialogs have 8 px corners, and spacing uses 4, 8, 12, 16, 24, 32 and 48 px steps.

English UI uses the installed Segoe UI Variable or Segoe UI with system and bundled Noto fallbacks. Pashto and Dari use the bundled SIL Open Font License Noto Sans Arabic. The checkout contained no Noto Naskh font. The Arabic font subset covers `ښ ږ ړ ڼ ټ ډ ځ` and the characters in `می‌روم`, including the half-space. English passages start at 30 px with 1.5 line spacing. Arabic-script passages use the saved type size with 1.8 line spacing. The bilingual wordmark appears in navigation and in the PNG.

The interface and practice passage set their own directions. Layout follows logical inline edges, names and dates are isolated, and the keyboard stays physically left to right. Each passage remains a single text node for native Arabic shaping and CSS Highlights. The wavy underline marks the exact error, with a compact expected/entered cue and the learner’s joined text. The manual visual pass found an unnecessary left-side scrollbar on short RTL text. The final view narrows the scrollbar and only scrolls to the active glyph when the passage actually overflows.

## Before and after

| Scenario | 1.1.0 baseline | 1.2.0 |
| --- | --- | --- |
| Home | [Before](design-evidence/before/ps-AF-home.png) | [After](design-evidence/after/ps-AF-home.png) |
| Courses | [Before](design-evidence/before/ps-AF-courses.png) | [After](design-evidence/after/ps-AF-courses.png) |
| Live typing | [Before](design-evidence/before/ps-AF-active.png) | [After](design-evidence/after/ps-AF-active.png) |
| RTL error | [Before](design-evidence/before/ps-AF-error.png) | [After](design-evidence/after/ps-AF-error.png) |
| Results | [Before](design-evidence/before/ps-AF-results.png) | [After](design-evidence/after/ps-AF-results.png) |
| Settings | [Before](design-evidence/before/ps-AF-settings.png) | [After](design-evidence/after/ps-AF-settings.png) |

The screenshot sets use disposable profiles. The paired screens show Pashto practice in an English interface. The after set also contains localized interfaces, Pashto repair, joined Dari and mixed directions, a paused session, a populated Home, a profile confirmation and an exported anonymous PNG.

## Windows and accessibility evidence

The Windows test display reported 125% OS scaling. It used a laptop-sized client of 1092 × 615 DIPs and a larger client of 1472 × 851 DIPs. The test also returned to the smaller client at a 2× Chromium zoom factor. Both display sizes use the same actual OS scale. The visual checks covered all three practice languages in light and dark, English UI with RTL passages and Dari UI with English practice. Windows system contrast and a separate 100% display were unavailable in this session.

The desktop test checks resolved colors from the running app. Muted upcoming text on the passage surface measures 6.43:1 in light and 7.65:1 in dark. The filled target key measures 7.56:1 and 8.42:1. Control boundaries on the canvas measure 3.25:1 and 4.80:1. The [raw measurements](design-evidence/after/display-and-contrast.json) include focus, selected and error pairs. Keyboard tests cover target discovery, native repair, pause/resume, focus mode, correct lesson resume and focus restoration after Escape. Chromium exercised forced colors and reduced-motion preferences. The contrast thresholds follow the relevant [WCAG 2.2 criteria](https://www.w3.org/TR/WCAG22/).

The 1.2 Pashto and Dari copy, finger names and longer lesson objectives still need native-reader and teacher review. The existing app-supplied native file dialog text is English. Physical keyboard layout, audio listening, OS contrast themes, 100% scaling, screen-reader operation, Windows 10 and independent user acceptance remain human checks.
