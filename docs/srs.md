# Tori 1.1 Software Requirements Specification

Tori serves learners who want to build physical-keyboard fluency in English, Pashto, and Dari. It runs on a Windows 10 or 11 x64 desktop or laptop. A learner can create a local profile or practice as a guest. A teacher or reviewer can inspect the curriculum, release evidence, and exported results. Windows provides text input, keyboard layouts, file dialogs, and the clipboard. No remote service is required.

## Core use cases and priorities

All requirements in this section are release requirements from the project brief. The criteria express developer interpretations where the brief left a choice. Independent stakeholder validation is pending.

| ID | Priority | Behavior and acceptance criterion |
| --- | --- | --- |
| TORI-FR-SETUP | Must | The learner selects interface and practice languages independently, identifies the Windows layout, checks committed characters in calibration, then creates a local profile or continues as a guest. |
| TORI-FR-COURSE | Must | Each language offers six units with at least ten guided lessons and a cumulative checkpoint per unit, plus 30 distinct standalone passages. Learners can jump ahead or take placement. Mastery requires the displayed completion, accuracy and applicable time thresholds. |
| TORI-FR-MODE | Must | The learner selects practice material, feedback mode, and a passage, unlimited, timed, word, or character end condition. Controls include restart, finish, replay, and fullscreen. A daily goal and a review-to-lesson sequence are available. |
| TORI-FR-SCORE | Must | The engine scores committed Unicode, handles editing and composition, and records both correct retained units and attempt history. Results show speed, accuracy, corrections, and problem keys. Early scored tests are ineligible for bests. |
| TORI-FR-LIBRARY | Must | The learner browses and filters bundled passages, previews and favorites text, imports UTF-8 files or pastes text, and uses a notebook derived from recurring mistakes. |
| TORI-FR-PROGRESS | Must | Results, trends, heatmap, bests, and lesson mastery are scoped to the practice language and local profile. Practice my mistakes derives material from the same learner's recorded key substitutions. |
| TORI-FR-DATA | Must | SQLite stores profiles, preferences, text and finished sessions. Saving a session twice yields one row. Backup restore validates file version, references and IDs before replacing data transactionally. Deleting a selected profile removes its dependent data only. |
| TORI-NFR-OFFLINE | Must | The packaged app completes setup, lesson, results, history and export with outbound network access unavailable. Fonts and content load locally. |
| TORI-NFR-INPUT | Must | RTL passage direction is independent of interface direction. Windows layout maps cover every bundled text character. Hands-on validation includes Shift, Backspace, mixed directions and composition. |
| TORI-NFR-ACCESS | Must | The learner can navigate major flows with a keyboard. Labels, focus indication, adjustable size and contrast hold at 1366 × 768 and 125% display scaling. |
| TORI-NFR-PACKAGE | Must | A full offline Windows x64 NSIS installer can install, launch, preserve data on a test fixture upgrade and uninstall. Runtime measurements shall record fixture, build and machine. |

## Data and system interfaces

The renderer exchanges validated values with a sandboxed preload bridge. Main owns durable profile data, selected local file paths, copy, and window controls. Content packs carry stable IDs and language. Each session has a unique ID, a practice language, a source, a scoring policy, a finish reason, a local completion date, attempt counters and mistake summaries. Guest sessions and preferences last for the current run. Interface localization uses `en-US`, `ps-AF` and `fa-AF`.

Accounts, cloud sync, online content feeds, external result posting, and remote fonts are outside the release scope.

## Product discussion additions

The feature scope comes from the product discussion. The calculation, defaults, and award thresholds below are proposed acceptance criteria. The [traceability matrix](traceability-matrix.md) and [acceptance tests](acceptance-tests.md) use the same requirement IDs.

## Tori 1.1 typing, audio and learning requirements

| ID | Priority | Acceptance criterion |
| --- | --- | --- |
| TORI-FR-EDIT-11 | Must | Guided, free and scored practice retain committed letters for native editing. One physical Backspace removes one grapheme or the selection. The actual wrong glyph is underlined, its word is shaded, and the target remains readable in light, dark and high-contrast appearances. Editing updates the current marks and key hint immediately. |
| TORI-FR-POLICY-11 | Must | Before typing, show the active translated policy. Correct the mistake keeps the wrong unit in place until erasure or replacement. Correct before next word blocks traversal at a pending word boundary and blocks wrong final-word completion. Keep typing permits unrestricted ordinary editing. A deletion changes live state and does not count as a printable attempt. |
| TORI-FR-AUDIO-11 | Must | Synthesize distinct local key, error and lesson completion signals. Provide master mute, volume, cue toggles and previews in three languages. New profiles start at 30% with error and completion enabled, ordinary clicks off. Preserve saved 1.0 master sound choices. An error commit emits no companion key click. |
| TORI-FR-COURSE-11 | Must | Display six units, objectives, introduced and reviewed keys, completion rules, progress, placement, and a Continue action. Keep baseline lesson IDs and mastery. Use declared keyboard layers and identify when a mixed exercise uses the US layout for Latin abbreviations. |
| TORI-FR-REVIEW-11 | Must | A single Results action uses recent key substitutions or accurate but slow keys from the selected language and profile. Say why the drill was selected, include a short targeted exercise and give a fresh follow-up. Provide a starter when there is no evidence. |
| TORI-FR-UPGRADE-11 | Must | Upgrade real 1.0.0 data while preserving profiles, mastery, custom text, settings, history, milestones and backup access. Display the original scores. Keep 1.1 personal-best comparisons separate by scoring version and correction policy. |

## Detailed practice statistics

### TORI-FR-STAT-01 Optional panel

During practice, the learner shall be able to show or hide a panel containing **Correct**, **Incorrect**, **Fixed**, **Current WPM**, **Highest WPM**, **Lowest WPM**, **Accuracy**, and **Time**. The panel shall be hidden by default for new profiles and guests. The learner shall be able to change visibility by keyboard during practice. Tori shall remember the preference across relaunches for each saved profile and continue collecting the same measurements while the panel is hidden. Labels shall follow the interface language and remain readable in both LTR and RTL interfaces.

### TORI-FR-STAT-02 Counters and active time

- Correct and Incorrect count correct and incorrect attempts respectively, using the typing engine's committed, normalized character units. Navigation, uncommitted composition, and deletion alone are excluded. Each committed scored unit contributes to exactly one attempt counter.
- Fixed increases when a position with an outstanding incorrect attempt next receives a correct unit, including after Backspace or in guided correction. Multiple wrong attempts at that position before resolution yield one fix. The original attempts remain in Incorrect and continue to affect accuracy. Tori shall show unset accuracy until the first scored attempt, then calculate `100 × Correct ÷ (Correct + Incorrect)`.
- Time shall show active elapsed time from the first committed scored input. Explicit pauses, focus-loss suspensions, and system sleep shall contribute zero active time. Time spent thinking while the session is active shall count.
- Current WPM shall use the number of correct retained character units divided by five and then by active elapsed minutes. It shall remain unset before one active second, then update during active practice. Time, counters, and displayed speeds shall remain frozen during excluded time.

### TORI-FR-STAT-03 Speed range

Tori shall divide the active clock into consecutive, non-overlapping 10-second intervals starting at the first scored input. A pause shall preserve any partially accumulated interval and resume it on the same active clock. At each completed interval, calculate `60 × eligible units ÷ (5 × 10)`. Eligible units are committed during that interval, retained when it closes, and correct at their passage positions at that close. A unit corrected in a later interval is credited in the interval containing the correct replacement. Boundary inputs belong to the interval starting at that boundary. Subsequent edits leave completed interval samples unchanged.

Highest WPM and Lowest WPM shall be the maximum and minimum of completed interval samples for the current session. Include completed intervals with zero eligible units. Leave both values unset until the first interval closes. Omit an incomplete final interval and reset the range on restart. In-app scoring help shall explain the interval length, pause rule, and unset values.

## PNG result card

### TORI-FR-CARD-01 Result data and name visibility

From a finished session's Results screen, the learner shall be able to preview and export a PNG card showing the **practice language**, **active duration**, **WPM**, **accuracy**, and **session completion date**. The card shall use the session's stored results, including the local completion date recorded at finish and the same display precision and unset indicators as Results. It shall preserve readable English, Pashto, and Dari text in the exported image. A **Show name** option shall be off by default. A named profile can opt in to showing its display name. A guest card shall have no name. When the option is off, Tori shall omit the profile name from the preview, PNG pixels, PNG metadata, and suggested filename.

### TORI-FR-CARD-02 Local file export

The learner shall choose the destination through a local Save As dialog. Tori shall create a valid PNG at the confirmed path while offline. Canceling shall leave the destination untouched. If a write fails, Tori shall show an actionable error and allow retry from the same result. Export shall leave the session result intact and make no network requests or automatic posts.

## Milestones

### TORI-FR-MILE-01 Award criteria and progress

Tori shall show earned and outstanding milestones in Progress for the selected practice language. Award a keyboard-row milestone when the active profile satisfies the course completion criteria for every bundled guided lesson mapped to that row in the active course. The course catalog shall identify which lessons count toward each row. A row with no mapped lessons is ineligible. Learners may fulfill row criteria in any order.

Award an accuracy milestone after the learner completes three distinct bundled passages in the same practice language in free practice or scored mode. Each run shall reach the end of the full passage and achieve at least 95% unrounded attempt-based accuracy. Count each stable passage ID once. Early finishes, timeouts before passage completion, guided correction, and custom text are ineligible. Show the number of qualifying passages out of three before the award.

### TORI-FR-MILE-02 Profile and language isolation

Persist qualifying progress and each earned award date by local profile, practice language, and milestone ID. Reopening the application shall recover both partial progress and earned awards. Retrying a session save or replaying qualifying material shall produce at most one award for the same profile, language, and milestone ID, with its original award date. Guest progress shall last only for the current app run and shall remain separate from saved profiles.

## Bundled text issue reporting

### TORI-FR-ISSUE-01 Copy issue details

Offer a keyboard-accessible **Report a text issue** action for bundled lessons and passages, including in a view where the learner can select the displayed source text independently of their typed input. In the report view, show the stable content ID, practice language, and selected source text, with a **Copy details** action. Use the ID of the lesson or passage from which the learner opened the report. If the selection is empty, prompt the learner to select an excerpt and keep copying unavailable until they do.

Copy these three values as labeled plain text using the system clipboard. Preserve the excerpt's logical character order, whitespace, and Unicode characters. The payload shall contain only those three values. The report and clipboard actions shall work offline and leave submission to the learner. Show copy confirmation on success and allow retry after a clipboard failure. The action is scoped to bundled content.

## Tori 1.2 learning interface

### TORI-FR-UX-01 Lesson discovery and resume

Home shall present the next guided lesson with its practice language, unit and title. Tori shall remember the last unfinished lesson ID separately for every saved profile and practice language. Continuing shall open that exact lesson from the beginning. Home shall offer independent interface, practice language and profile selectors. Courses shall present a unit outline and label current, completed and available lessons.

### TORI-FR-UX-02 Practice and feedback

The live view shall put active time and WPM above the passage, use intact text for highlights, and show a non-color cue on the specific incorrect character. Focus mode shall hide the guide and detailed statistics without changing their preferences. Results shall emphasize WPM and accuracy and offer a next step based on the session. The anonymous PNG shall use the Tori visual design. Settings shall group language, reading, sound and local data tasks and provide a reading preview.

### TORI-NFR-UX-03 Access and visual integrity

Navigation, practice controls and dialogs shall be operable by keyboard with visible focus. The interface and passage shall follow their independently selected directions. The keyboard guide shall preserve physical left-to-right geometry. Meaningful text and active control states shall use the WCAG 2.2 AA contrast thresholds that apply to them. The layout shall reflow at 200% zoom and expose usable forced-color and reduced-motion defaults.
