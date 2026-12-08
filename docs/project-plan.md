# Development and project management plan

## Lifecycle

Development proceeds in small vertical increments. Establish the scoring and data contracts, connect the three-language learner journey, then verify native packaging and teaching materials. Review each increment against stable SRS IDs. When a requirement changes, record the decision in the requirements and update its design, fixtures, and evidence together.

| Work package | Initial estimate | Exit condition |
| --- | --- | --- |
| Foundation and input | 2 days | Engine tests, strict typing and desktop shell |
| Content and learner workflows | 4 days | Three courses, practice modes, results and progress |
| Storage and recovery | 2 days | Backup and retry tests, restore and scoped deletion |
| Packaging and verification | 2 days | Reproducible Windows build and release checks |
| Academic material | 2 days | Indexed portfolio, report, slides and demo |

These are planning estimates. Recorded actual work and test dates are in the test report and release checklist. No historical person-hours were recorded.

## Risk register

| Risk | Effect | Control and owner |
| --- | --- | --- |
| Wrong key map or normalization | Learner practices the wrong character | Developer checks pack coverage and fixtures. Native reader and physical keyboard reviewer attest separately. |
| SQLite or installer incompatibility | App cannot start after installation | Developer runs production Electron and installation smoke tests. |
| Loss of a single local data file | Practice history becomes unavailable | Robust versioned backup, recovery walkthrough and replace confirmation. |
| Scoring changes during a release | Personal bests become incomparable | Record scoring policy in comparisons and add migration tests before a compatibility change. |
| Original curriculum needs review | Spelling or word choice distracts learners | Use content IDs in review sheets and offline reports. |

Use npm with an exact lockfile, numbered migrations, stable IDs, release checks and SemVer. A clean Windows CI run builds and tests the package. Keep a signed build or publication step outside the current release workflow unless authorized.
