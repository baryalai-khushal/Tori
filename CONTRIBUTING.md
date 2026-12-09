# Contributing to Tori

Use the Windows x64 and Node.js 22 setup in the [README](README.md). Run lint, type checking, content validation and tests before opening a pull request. Run the desktop tests after your build for changes to window behavior, keyboard input, and other renderer interactions. Describe what you changed and how you tested it.

## Pashto and Dari corrections

Open the affected bundled lesson or passage, choose **Report a text issue**, select the excerpt, and choose **Copy details**. Paste the passage ID, language, and selected text into a [language or content issue](https://github.com/baryalai-khushal/Tori/issues/new?template=content.yml). Include the proposed spelling or keyboard mapping and explain any regional variant. For a pull request, keep the existing content ID and run `npm.cmd run validate:content`.

Use a disposable profile for screenshots and test backups. Share the smallest example needed to reproduce the issue.
