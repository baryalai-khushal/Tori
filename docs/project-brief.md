# Project brief and feasibility

Baryalai Khushal developed Tori as an individual Software Engineering project at Kabul University. The project addresses the gap between learning a physical keyboard and practicing full text in the languages a learner actually uses. The target learner may use English for university or work and Pashto or Dari for everyday communication. Classroom reviewers need inspectable requirements, understandable scoring, and reproducible evidence. Product priorities came from the supplied brief and product discussion. Interviews and classroom trials remain open.

## Scope and alternatives

Tori supports offline Windows desktop practice, guided courses, independent language selection, local history, and transferable backups. An operating-system keyboard layout provides characters. A course guides the learner through that layout. A web-only tutor would simplify distribution but would require a separate offline data and packaging strategy. A native Windows-only UI would integrate with Windows directly but would require reimplementing browser-grade connected-script rendering and text composition. Electron uses Chromium for native text controls and bidirectional rendering while retaining a local Windows installer.

## Feasibility and costs

The runtime uses bundled dependencies, font files, passages and SQLite. Operation has no paid service or account dependency. Resource costs include installer size, Windows verification machines, development and curriculum review time, and code signing if the publisher chooses to sign. Technical risks concentrate in physical layouts, text composition, and native packaging. Operational risks include unsupported Windows profiles or display configurations and the learner losing a local data file without a backup.

Success requires a reproducible installation and an offline session workflow, independently reviewed Pashto and Dari content, reliable saved progress, and a teacher able to inspect requirement-to-test traceability. The development process applies Ian Sommerville's Software Engineering, 10th edition, as a conceptual reference for iterative development, traceability, dependability, and verification. The portfolio contains project decisions and evidence.
