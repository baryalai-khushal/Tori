# Detailed engineering specifications

## Scoring and timing

The active clock starts at the first scored commit. Pause, focus loss and system suspend freeze the clock and require an explicit resume. Active time includes thinking time. Timed tests close at the configured boundary before accepting further input. Unfinished and instant attempts cannot set a personal best. Practice mode may edit retained text. Guided correction requires a matching character to move forward. Scored mode permits append-only typing. Paste is reserved for custom text entry outside the live exercise. Leaving the practice screen without Finish discards the in-memory attempt.

Correct and incorrect attempts are cumulative. A fix resolves an outstanding incorrect position. WPM is correct retained units divided by five and then by active minutes. CPM is correct retained units per active minute. Accuracy divides correct attempts by all attempts. With 95 correct attempts, five incorrect attempts, 90 correct retained units and 60 seconds, the result is 95% accuracy, 90 CPM and 18 WPM. Speed is unset under one active second. The extrema use completed 10-second intervals. Twenty-four correct retained units in a completed interval give 28.8 WPM. An incomplete final interval has no sample.

Session comparisons include language, exercise source and finish condition. For named content, the content ID is part of the comparison. The policy excludes early endings, runs under one active second and scored runs below 90% accuracy. The result stores integer elapsed milliseconds and a local completion date.

## Unicode, direction and layout

The engine uses NFC and `Intl.Segmenter` graphemes. It converts CRLF and CR to LF, and NBSP to ordinary space. Remaining whitespace, case, optional marks, digit forms and script variants stay significant. In Pashto, ښ differs from ش. In Dari, the zero-width non-joiner in می‌روم is retained and affects matching. The exercise specifies its own text direction. A Chromium CSS Highlight range marks the current unit within a text node, which keeps shaping across adjacent letters.

| Language | Windows input profile | Physical layers |
| --- | --- | --- |
| English | US, KLID 00000409 | Base and Shift |
| Pashto | Pashto (Afghanistan), KLID 00000463 | Base, Shift, AltGr, Shift + AltGr |
| Dari | Persian (Standard), KLID 00050429 | Base, Shift, AltGr, Shift + AltGr |

The checked-in maps are generated from Microsoft's [US layout](https://learn.microsoft.com/en-us/msdn-files/resources/msdn/goglobal/keyboards/kbdus.html), [Pashto layout](https://learn.microsoft.com/en-us/globalization/keyboards/kbdpash), and [Persian Standard layout](https://learn.microsoft.com/en-us/globalization/keyboards/kbdfar). The Windows input profile pairing follows Microsoft's [default input profiles](https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/default-input-locales-for-windows-language-packs). Source extraction and text-coverage validation do not replace physical-layout verification.

i18next uses the current full locale ID and falls back to `en-US`. The application bundles Noto Sans and Noto Sans Arabic. The renderer never downloads fonts.

## Curriculum and storage

`src/shared/passages.ts` defines original passage titles, stable IDs, languages and difficulties. `src/shared/course.ts` specifies curated letter sequences from the layout, ordered drill stages, lesson thresholds, physical row tags, and three checkpoints. Beginner lesson keys are checked against prior coverage and the declared new keys. The content command verifies coverage, order, disjoint IDs, duplicate material and key availability.

SQLite uses foreign keys, WAL and full synchronous writes. Migration 1 creates profiles, settings, texts and results. Migration 2 adds milestones. Sheet-sized text and summaries are JSON inside constrained records, with indexed relational columns for results and foreign keys for data ownership. The store commits finished sessions and their milestone awards together and checkpoints WAL on orderly quit. A save retry reuses the UUID.

Backups are UTF-8 JSON with format `tori-backup` and version `1`. A backup contains profile preferences, custom texts, finished results, and milestones. Import validates record schema, unique IDs, and reference integrity. The restore transaction replaces data after local confirmation. The first restored profile becomes active. A temporary file beside the selected destination protects the previous backup during write errors.
