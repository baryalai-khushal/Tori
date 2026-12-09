# Tori release checklist

## 1.2.0 interface release

- [x] Record the baseline in all three languages with disposable profiles.
- [x] Run lint, type checking, unit tests, content validation and the Windows production build.
- [x] Test an offline 1.1.0-to-1.2.0 upgrade and run the installed desktop suite.
- [x] Capture the running application at the available Windows scale and exercise 200% Chromium zoom and forced colors.
- [ ] Complete signing, native-language review, screen-reader checks, independent teacher and learner review, and physical Windows trials.

## 1.1.0

- [x] Verify `npm ci --ignore-scripts` in a clean folder and load the shipped SQLite binary.
- [x] Implement the typing engine, desktop shell, local storage, and learner workflows.
- [x] Run structural validation for three-language curriculum, keyboard source maps and localization.
- [x] Run lint, strict type checking, content validation, automated tests, and production build.
- [x] Build the unsigned Windows x64 offline installer and verify SHA-256.
- [x] Verify first install, offline Dari practice, bundled font, database persistence, backup, restore, relaunch and uninstall on Windows 11 with a disposable fixture.
- [x] Verify an upgrade from the preserved genuine 1.0.0 installer, with restored profiles, custom content, historical scores, settings, milestones and backup access.
- [x] Run all seven scenarios through the installed 1.1.0 app and uninstall the disposable fixture.
- [x] Reconcile the Markdown portfolio, requirements, procedures and collected test evidence.
- [x] Inspect the three-page PDF, 11 PowerPoint-rendered slides and three-page editable DOCX preview.
- [ ] Complete independent language and teacher review, physical layout trials and Windows 10 verification before public release.
