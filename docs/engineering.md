# Detailed engineering specifications

## Scoring and timing

The active clock starts at the first scored commit. Pause, focus loss and system suspend freeze the clock and require an explicit resume. Timed tests close at the configured time. Leaving the typing screen without Finish discards the attempt. Paste is reserved for custom text outside the live exercise.

All three feedback modes accept native Backspace and replacement. The renderer records the native selection in `beforeinput` and applies the resulting edit once. Keyboard events animate only the guide. Correct the mistake keeps the erroneous glyph and blocks new text until the error is repaired. Correct before next word allows the current word to be typed and edited, then blocks its boundary until repaired. Keep typing permits editing across words. The final word in a correction-required passage must be repaired before passage completion.

Correct and incorrect attempts are cumulative. A fix resolves an outstanding incorrect position. WPM is correct retained units divided by five and then by active minutes. CPM is correct retained units per active minute. Accuracy divides correct attempts by all attempts. With 95 correct attempts, five incorrect attempts, 90 correct retained units and 60 seconds, the result is 95% accuracy, 90 CPM and 18 WPM. Speed is unset under one active second. The extrema use completed 10-second intervals. Twenty-four correct retained units in a completed interval give 28.8 WPM. An incomplete final interval has no sample.

Session comparisons include language, exercise source, finish condition, scoring version and correction policy. Version 1 historical comparisons and scores are preserved. Version 2 separates the policy in the stored comparison key and still excludes early endings, runs under one active second and scored runs below 90% accuracy. Results store integer elapsed milliseconds and a local completion date.

Retained glyphs are aligned within each word. A word boundary resynchronizes the following target word after an extra or missing letter. Current error marks and WPM use this alignment. Accuracy and substitutions retain the classification recorded when each glyph was committed. Backspace never adds an attempt. Accurate key timing samples exclude long gaps over three seconds and the first commit. Review considers the latest 12 results for the profile and language and requires at least five timing samples at 450 ms or more before recommending a slow key.

## Unicode, direction and layout

The engine uses NFC and `Intl.Segmenter` graphemes. It converts CRLF and CR to LF, and NBSP to ordinary space. Remaining whitespace, case, optional marks, digit forms and script variants stay significant. In Pashto, ښ differs from ش. In Dari, the zero-width non-joiner in می‌روم is retained and affects matching. Intermediate composition is unscored. The exercise specifies its own text direction. Chromium CSS Highlight ranges add target, correct, error and word marks to intact text nodes so Arabic-script characters keep their joins.

| Language | Windows input profile | Physical layers |
| --- | --- | --- |
| English | US, KLID 00000409 | Base and Shift |
| Pashto | Pashto (Afghanistan), KLID 00000463 | Base, Shift, AltGr, Shift + AltGr |
| Dari | Persian (Standard), KLID 00050429 | Base, Shift, AltGr, Shift + AltGr |

The checked-in maps are generated from Microsoft's [US layout](https://learn.microsoft.com/en-us/msdn-files/resources/msdn/goglobal/keyboards/kbdus.html), [Pashto layout](https://learn.microsoft.com/en-us/globalization/keyboards/kbdpash), and [Persian Standard layout](https://learn.microsoft.com/en-us/globalization/keyboards/kbdfar). The Windows input profile pairing follows Microsoft's [default input profiles](https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/default-input-locales-for-windows-language-packs). The guide can be set separately from the practice and interface languages. Marked mixed text can call for switching the Windows layout to US for Latin abbreviations. Source mapping and hands-on physical keyboard verification have separate evidence.

i18next uses the current full locale ID and falls back to `en-US`. The application bundles Noto Sans and Noto Sans Arabic. The renderer never downloads fonts.

## Curriculum and storage

`src/shared/passages.ts` defines original passage titles, stable IDs, languages and difficulties. `src/shared/course.ts` specifies curated letter sequences from the layout, ordered drill stages, lesson thresholds, physical row tags, and three checkpoints. Beginner lesson keys are checked against prior coverage and the declared new keys. The content command verifies coverage, order, disjoint IDs, duplicate material and key availability.

SQLite uses foreign keys, WAL and full synchronous writes. Migration 1 creates profiles, settings, texts and results. Migration 2 adds milestones. Sheet-sized text and summaries are JSON inside constrained records, with indexed relational columns for results and foreign keys for data ownership. The store commits finished sessions and their milestone awards together and checkpoints WAL on orderly quit. A save retry reuses the UUID.

Backups are UTF-8 JSON with format `tori-backup` and version `1`. A backup contains profile preferences, custom texts, finished results, and milestones. Import validates record schema, unique IDs, and reference integrity. The restore transaction replaces data after local confirmation. The first restored profile becomes active. A temporary file beside the selected destination protects the previous backup during write errors.
