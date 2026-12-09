# Tori | توري

Tori is an offline Windows typing tutor for English, Pashto, and Dari. Learners can follow guided lessons, take timed tests, practice recent mistakes, and track progress in local profiles. Interface and practice languages can be selected independently.

## Run locally

Use Windows and Node.js 22.12 or newer within the 22.x series.

```powershell
npm.cmd ci --ignore-scripts
node node_modules/electron/install.js
npm.cmd run dev
```

## Verify and package

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run package:win
```

The packaging command writes the unsigned Windows x64 installer to `release/`.

## Documentation

- [Operating guide](docs/operations.md)
- [Release notes](docs/release-notes.md)
- [Tori 1.2 design and screenshot evidence](docs/design-1.2.md)
- [Project documentation](docs/README.md)
