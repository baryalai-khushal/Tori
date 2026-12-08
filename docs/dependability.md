# Quality and dependability plan

| Failure or risk | Learner effect | Applied technique and verification |
| --- | --- | --- |
| Duplicate save or interrupted transaction | Duplicated history or undeserved milestone | UUID conflict and transactional writes. Retry and isolation are covered in store tests. |
| Power loss before session finish | Loss of the active attempt | Persist only completed summaries. An interrupted session earns no personal best. |
| Corrupt backup or invalid text | Lost data or unreadable exercise | Bounded UTF-8 decoding, format validation and transactional restore. The store test checks that malformed references preserve existing data. |
| Keyboard layout mismatch | Unexpected characters and poor scores | Windows layout labels, calibration, position guide and expected/entered feedback. Physical layout review is a release gate. |
| Interrupted upgrade | App or data recovery needed | Installer avoids user-data deletion. Migrations are versioned and transactional. Verify upgrade with a separate labeled fixture. |
| Unsupported network conditions | Learner cannot study | Package all runtime UI, content and fonts, and block external production renderer requests. |
| Data shared unintentionally | Exposure of profile name or excerpts | Local exports, name off by default, and deliberate clipboard writes. |
| Small displays or reduced motor control | Learner cannot reach essential actions | Native controls, visible focus, font size preferences, RTL labels and scaled-window verification. |

Apply reliability checks where they fit a single-user offline product. Transactions and explicit recovery address data integrity and reversibility. Native browser controls and a constrained renderer reduce risks of accidental file access. Release sign-off still needs independent verification and genuine learner use.
