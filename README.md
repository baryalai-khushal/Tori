# Tori | توري

Tori is an offline Windows typing tutor for anyone learning to type in English, Pashto, or Dari.

**[Download Tori for Windows x64](https://github.com/baryalai-khushal/Tori/releases/latest/download/Tori-Windows-x64-Setup.exe)**

[All releases](https://github.com/baryalai-khushal/Tori/releases)

![Tori shows a Pashto passage with the incorrect character underlined and the matching keyboard key highlighted.](docs/release-evidence/1.2.1/pashto-typing.png)

- Practice offline in English, Pashto, or Dari. Choose the interface and practice languages independently.
- Work through six course units per language, or choose guided, free, or scored practice.
- Correct mistakes with Backspace and practice the keys you missed.
- Track progress in local profiles, back up your data, and save an optional result image.

## Install and start typing

1. Download the Windows x64 installer using the link above.
2. Run the installer and open Tori. The installer is unsigned. This release was tested on Windows 11 x64.
3. Choose a practice language, select the matching Windows keyboard, and start the first lesson from Home.

[په پښتو کې د پیل لارښود](docs/start-ps.md) · [راهنمای آغاز به دری](docs/start-fa.md)

## Development

Use Windows x64, Node.js 22.12 or newer in the 22.x series, and bundled npm. Run these commands from a clean checkout in PowerShell.

```powershell
npm.cmd ci --ignore-scripts
node node_modules/electron/install.js
npm.cmd run dev
```

The lockfile pins the native SQLite dependency. The explicit Electron setup step installs the pinned desktop runtime.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run validate:content
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run package:win
```

Packaging writes the versioned NSIS installer to `release/`.

## Documentation

- [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE) · [Third-party notices](docs/third-party-notices.md)
- [Report an issue](https://github.com/baryalai-khushal/Tori/issues/new/choose) · [Release notes](docs/release-notes.md)
- [Operating guide](docs/operations.md) · [Software engineering documentation](docs/README.md)
