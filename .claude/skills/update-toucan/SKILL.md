---
name: update-toucan
description: Update the bundled Toucan Camera Server to its newest GitHub release, bump the pinned version and reinstall the binaries with npm i.
---

# Updating Toucan Camera Server

The Toucan binaries are not an npm dependency: they are downloaded by the `postinstall`
script [scripts/install-toucan-camera-server.js](../../../scripts/install-toucan-camera-server.js),
from the GitHub release matching the pinned `TOUCAN_CAMERA_SERVER_VERSION` constant.

## 1. Find the newest release on GitHub

```bash
gh release list -R brick-a-brack/toucan-camera-server -L 5
gh release view v<X.Y.Z> -R brick-a-brack/toucan-camera-server --json assets,body,isPrerelease
```

- Take the newest tag (even a pre-release: the user asks for the new one when it ships).
  Say in your report if it is flagged as a pre-release.
- Check the release ships every archive the script downloads: `toucan-camera-server-windows.zip`,
  `-macos.zip`, `-macos-legacy.zip`, `-linux.zip` and `toucan-camera-lib-android.zip`.
  If one is missing, stop and tell the user: `npm i` would fail on that platform.
- Skim the release notes for API changes (new or renamed routes, params) that the
  renderer or `src/backend-electron/core/toucan.js` may need to follow, and mention them.

## 2. Bump the pinned version

Change only the `TOUCAN_CAMERA_SERVER_VERSION` line in `scripts/install-toucan-camera-server.js`.
Use the Edit tool or `sed` from Bash, never PowerShell `Set-Content`: it adds a BOM and
mangles the emoji in the file's logs. Check `git diff` shows a single changed line.

## 3. Reinstall

```bash
npm i
```

The `postinstall` step must log `🐦 toucan-camera-server: done.` for the current platform.
Report any failure with its output; do not commit.
