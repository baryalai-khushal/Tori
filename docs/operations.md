# Tori user and operations guide

## Install and first lesson

Run the Windows x64 installer when available. Choose a local installation folder. Tori is designed for per-user installation and offline operation. Use Windows Settings → Apps → Installed apps to uninstall. The installer configuration preserves app data on uninstall. Export a backup before resetting Windows or migrating computers.

Choose the interface and practice languages in setup. Use Windows Settings → Time & language → Language & region to add the appropriate language and keyboard. Select US for English, Pashto (Afghanistan) for Pashto, and Persian (Standard) with Persian (Afghanistan) for Dari. Switch with Win + Space. Open Check keyboard, type the example, then create a profile or continue as a guest. Start first lesson on Home. Settings controls passage size, appearance, keyboard guide and statistics.

Press Finish to view a result. Replay repeats its source exercise. Practice my mistakes uses recent error history. Result card saves a PNG locally. The Show name option is off when opened. Settings exports all saved profiles as a JSON backup and offers restore with a replace confirmation.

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

Run `scripts/verify-installer.ps1` from a clean Windows account to verify first install and uninstall. The optional `-PreviousInstaller` parameter accepts the labeled 0.9.0 test fixture. Build the fixture with `node node_modules/electron-builder/cli.js --win nsis --x64 --publish never --config.extraMetadata.version=0.9.0 --config.directories.output=.tori-cache/upgrade-fixture` after a production build. It uses the current source and is intended for installation testing only.

For the teacher package, install `scripts/report-requirements.txt` into a Python environment and run `python scripts/build-report.py --upgrade-passed` when the upgrade check has passed. Run `scripts/build-teacher-presentation.ps1` on Windows with PowerPoint available, supplying the observed desktop and installer outcomes with `-DesktopEvidence` and `-PackageEvidence`. The builders use the recorded screenshots under `docs/teacher/evidence`.

## Release notes

Tori 1.0.0 introduces offline English, Pashto and Dari courses, local progress and profiles, editable drills, PNG results, row and accuracy milestones, and clipboard issue reporting. Consult the release checklist for the status of this build.
