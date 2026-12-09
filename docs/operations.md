# Tori user and operations guide

## Install and first lesson

Run the Windows x64 installer when available. Choose a local installation folder. Tori is designed for per-user installation and offline operation. Use Windows Settings → Apps → Installed apps to uninstall. The installer configuration preserves app data on uninstall. Export a backup before resetting Windows or migrating computers.

Choose the interface and practice languages in setup. Use Windows Settings → Time & language → Language & region to add the appropriate language and keyboard. Select US for English, Pashto (Afghanistan) for Pashto, and Persian (Standard) with Persian (Afghanistan) for Dari. Switch with Win + Space. Open Check keyboard, type the example, then create a profile or continue as a guest. Start first lesson on Home. Settings controls passage size, appearance, keyboard guide and statistics.

On Home, use Continue lesson to reopen the last unfinished lesson for the current profile and practice language. That lesson starts at the beginning. Quick test starts a one-minute session on your first keystroke. Focus mode hides the keyboard guide and detailed stats during the exercise.

Press Finish to view speed, accuracy and a suggested next step. Replay repeats the source exercise. Practice my mistakes uses the finished session on Results and recent history on Home. Result card saves a PNG locally. Show name starts unchecked. Settings exports all saved profiles as a JSON backup and offers restore with a replace confirmation.

If input differs, reselect the Windows keyboard and repeat calibration. Use a nonempty UTF-8 `.txt` file for import. If a file cannot be saved, retry in a writable folder. For bundled spelling or layout issues, select the original excerpt using Report a text issue, then copy its stable ID and language.

## Developer commands

Use Node.js 22.12 or newer within the tested major version and a Windows PowerShell terminal.

```powershell
npm.cmd ci --ignore-scripts
node node_modules/electron/install.js
npm.cmd run dev
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run validate:content
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run package:win
```

The lockfile install uses the bundled better-sqlite3 N-API prebuild. The explicit Electron installer downloads Electron without invoking npm's implicit native build hook. The builder targets NSIS and writes to `release`. CI uses the same command path. In a write-restricted workspace, set `electron_config_cache`, `ELECTRON_CACHE`, `ELECTRON_BUILDER_CACHE` and npm cache to workspace-local folders. Runtime normally stores `tori.sqlite` under Electron's per-user data directory. Tests set `TORI_DATA_DIRECTORY` to a disposable fixture.

Run `scripts/verify-upgrade.ps1 -FromVersion 1.1.0 -ToVersion 1.2.0 -DesktopJourneys` from a clean Windows account to verify the genuine upgrade and the installed UI. Place both versioned installers under `release`. The script refuses to replace an existing Tori installation and overrides the data directory to protect real learner data.

The engineering report builder uses the 1.1 screenshots under `docs/teacher/evidence`. The 1.2 teacher deck uses the installed screenshots in `docs/design-evidence/after`. Run `scripts/build-teacher-presentation.ps1` on Windows with PowerPoint available and pass the observed test outcomes with `-DesktopEvidence` and `-PackageEvidence`.

## Release notes

The [release notes](release-notes.md) describe the 1.2 interface and retain the 1.1 release record.
