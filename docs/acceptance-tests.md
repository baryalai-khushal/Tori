# Tori 1.1 Acceptance Tests

These procedures verify the product-discussion requirements in the [SRS](srs.md). Automated checks cover parts of these procedures, as recorded in the [test report](test-report.md). Full independent acceptance is pending. Run the cases against a Windows x64 build. Use a controllable clock and committed-input fixture for exact timing and sample boundaries, and use the application UI for settings, files, Progress, and clipboard checks. Record the build, Windows version, fixture IDs, expected and actual results, and evidence for each run. Start each case with clean fixture data unless it specifies a relaunch or retry.

## Detailed practice statistics

### AT-STAT-01 Panel visibility and preferences

**Covers** TORI-FR-STAT-01.

Start practice in two new profiles and as a guest. Verify each starts with the panel hidden. In one profile, start typing while the panel is hidden, then open it using the keyboard. Verify all eight values are present and include activity before opening. Hide and reopen it during practice, and confirm the counters continue to accumulate. Leave it visible, relaunch, and verify only that profile retains the setting. Repeat visibility and readability checks with English, Pashto, and Dari interface settings.

### AT-STAT-02 Counting and correcting attempts

**Covers** TORI-FR-STAT-02.

Start free practice against `abc`. Commit `a`, `x`, and `y` at the first two positions, deleting `x` and `y` individually before entering `b`. Include a navigation key and an uncommitted composition before entering `b`. Verify that accuracy and current WPM start unset, and that the pre-input clock is zero. After one second of active time or more and after `b` is committed, verify Correct = 2, Incorrect = 2, Fixed = 1, and Accuracy = 50%. Verify current WPM remains unset during the first active second and equals `24 ÷ elapsed active seconds` once eligible. Repeat the two wrong attempts and correction at the same position in guided mode and verify the same counters. In a separate run, delete an incorrect unit without entering a replacement and verify Fixed stays at zero.

### AT-STAT-03 Active-time intervals and zero samples

**Covers** TORI-FR-STAT-02 and TORI-FR-STAT-03.

Use a long passage and commit one correct unit at active time zero. Commit a total of 24 correct units during `[0, 10)` active seconds and then 30 during `[10, 20)`, with no edits. At active second five, pause for 60 wall-clock seconds, then resume. Use no input during `[20, 30)` and remain active. Commit five more correct units during `[30, 35)` and finish at active second 35.

Verify time and values stay frozen during the pause. Both extrema are unset before active second 10. At active second 10, current WPM and both extrema equal 28.8. At second 20, highest is 36 and lowest is 28.8. At second 30, highest is 36 and lowest is 0. The incomplete final interval leaves the extrema at 36 and 0. Repeat the pause scenario using focus-loss suspension and then simulated system sleep. Restart and verify the clock and interval range reset. Check in-app help for the interval length, pause rule, and explanation of unset values.

### AT-STAT-04 Interval boundaries and edits

**Covers** TORI-FR-STAT-03.

Against a fixture beginning `abc`, commit `a`, commit `b`, delete `b`, and commit incorrect `x` during `[0, 10)`. Replace `x` with correct `b` at exactly active second 10, with the timer and input processed at that timestamp. Delete `a` during the second interval by replacing it with an incorrect unit without shifting `b`. Verify the first sample is 1.2 WPM and retains that value after the edit. Verify the second sample is 1.2 WPM when it closes, with `b` credited to the second interval only.

## PNG result card

### AT-CARD-01 Offline export and saved result values

**Covers** TORI-FR-CARD-01 and TORI-FR-CARD-02.

With network access disabled, finish a past-dated fixture session for each practice language. Open Results and the export preview, choose a local path, and open the saved file in a PNG viewer. Verify the file decodes as PNG and the language, active duration, speed, accuracy, and stored completion date match the session. Verify that displaying the result on a later date and changing the practice language setting leave the session values intact. Confirm Pashto and Dari lettering is readable where present. Repeat with a very short session that has an unset result value and verify the card matches Results. Verify the export operation makes no network request and opens no posting flow.

### AT-CARD-02 Name visibility

**Covers** TORI-FR-CARD-01.

Use a named profile with a distinctive display name. Open the preview and verify Show name starts off. Export using the suggested filename and inspect the rendered card, filename, and decoded PNG metadata for that name. Verify it is absent from each. Turn Show name on and verify the name appears in the preview and the rendered export. Reopen the export flow and verify the default is off again. Export a guest result and verify it contains no name and offers no way to show one.

### AT-CARD-03 Cancel, failure, and retry

**Covers** TORI-FR-CARD-02.

Cancel the Save As dialog. Verify the intended destination is untouched and the result remains available. Induce a local disk write failure after confirming a destination, then verify Tori shows a useful error and keeps the result and export action available. Retry to a writable location. Verify a valid PNG is saved and the original result remains unchanged throughout.

## Milestones

### AT-MILE-01 Keyboard-row completion

**Covers** TORI-FR-MILE-01.

Use a course row mapped to two bundled guided lessons and a separate row with no mappings. Complete the second mapped lesson first, then attempt the first one without meeting its completion rule. Verify the mapped row milestone is still outstanding. Meet the completion rule for the first lesson and verify the milestone is earned. Verify the row without mappings is ineligible.

### AT-MILE-02 Accuracy threshold and distinct passages

**Covers** TORI-FR-MILE-01.

Complete bundled passage A at exactly 95% unrounded accuracy, using 95 correct attempts and five incorrect attempts. Replay A at a qualifying score. Verify progress remains 1 of 3. Try a second passage below 95%, a scored early finish, a timeout before reaching the end, a complete guided run, and a complete custom passage at 100%. Verify none advances progress. Finish bundled B in free practice and bundled C in scored mode at qualifying accuracy within the same language. Verify progress reaches 2 of 3 after B and the award appears after C.

### AT-MILE-03 Persistence and isolation

**Covers** TORI-FR-MILE-02.

Record one eligible passage in the first of two profiles, relaunch, and verify progress resumes at 1 of 3. Finish the milestone and retry the final session save, then replay a qualifying passage and relaunch. Verify one award with the original award date. Check that a second practice language in the first profile and the first language in the second profile both start at zero. Earn progress as a guest, relaunch, and verify the guest progress is cleared and saved profiles retain their own progress.

## Bundled text issue reporting

### AT-ISSUE-01 Clipboard content and supported views

**Covers** TORI-FR-ISSUE-01.

Go offline. Open the report action by keyboard from a bundled lesson and a bundled passage. In each report, select source text and copy the details. For the RTL fixture, use an excerpt containing `ښ` and `ش` or `می‌روی`, plus punctuation and a line break. Paste the payload into a local plain-text editor and compare the excerpt code point by code point with the selected source, including the zero-width non-joiner when using the Dari example. Verify the copied ID identifies the lesson or passage that opened the report, the language matches that content, and the payload contains only the three labeled values. Verify copy confirmation appears, and that no network request or submission occurs. Check that imported and custom passages lack the action.

### AT-ISSUE-02 Empty selection and clipboard failure

**Covers** TORI-FR-ISSUE-01.

Open the report without a selection and verify the prompt and disabled Copy details action. Select valid source text and induce a clipboard write failure. Verify the report maintains the selection, indicates the failure, and offers a retry. Restore clipboard access and retry. Verify the selected data is copied and success is shown.
## Tori 1.1 release journeys

Run `tests/e2e/upgrade-journeys.spec.ts` against the installed Windows build. Use separate disposable profiles and capture the actual editor before and after repair.

| Journey | Expected result |
| --- | --- |
| English guided `cat dog` | `cax` stays visible with `x` marked. One Backspace leaves `ca`. Entering `t dog` completes the passage with one historical error. |
| Pashto guided `ښه ورځ` | Entering `ش` for `ښ` marks the mismatch and retains shape and RTL direction. Repair clears the mark, and Results offers a substitution drill followed by a fresh example. |
| Dari free `من کتاب دارم` | `کباب` marks its mismatch. Repeated Backspace enables repair. Separately deleting a grapheme with a half-space leaves the expected caret and does not add an attempt. |
| Word policy and native editing | An incorrect final word does not finish until corrected. A selection can be replaced, a held Backspace crosses word boundaries, and extra or missing characters do not mark correctly aligned later words. |
| Offline sound | The analyser receives non-silent output from previews and an enabled error. A wrong commit emits an error without a click. Muting suppresses output and persists after relaunch. |
| Courses and upgrade | Navigate six units in each language, complete a lesson and checkpoint and relaunch. Upgrade genuine disposable 1.0 data and verify preferences, history, mastery, custom text, a milestone and backup restore. |

## Tori 1.2 interface acceptance

| Test | Procedure and expected result |
| --- | --- |
| AT-UX-01 Lesson and test discovery | With the keyboard, start the first Pashto lesson and find the marked key. Open a later Dari lesson from the unit outline, relaunch and continue it from Home. Return to its unit from practice. Launch Quick test from Home and verify that the one-minute timer waits for the first keystroke. |
| AT-UX-02 Practice and results | Enter `ش` for `ښ` in `ښه ورځ`. Check the underline and expected/entered cue, then repair with native Backspace. Confirm the text remains joined and that the finished result retains the attempt. Follow the session’s mistake drill. Toggle focus mode, pause and resume, and export the default anonymous PNG. |
| AT-UX-03 Access and rendering | Run off-network in Windows. Capture all three scripts in light and dark, both mixed interface/practice directions, and the half-space and mixed PDF/date fixture. Check focus restoration on Esc, the target key and upcoming text contrast, and the fit at 200% zoom with forced colors. Record the actual Windows display scale and client area. |
