# Astartes Forge 4.3.0 Beta

Windows x64, NSIS per user, WebView2, dedicated beta data directory. Open a .rosz or .ros with the installed application or import from the app. Browser storage stays separate. Reimport earlier lists once.

## First signed build

Run Astartes-Forge-Setup.cmd on Windows as the repository administrator. It checks GitHub Actions, uses GitHub CLI and Node via winget, and opens GitHub login when needed. It generates an unencrypted Tauri signing key under %LOCALAPPDATA%\AstartesForgeSetup\keys and sends the private key to the repository Actions secret TAURI_SIGNING_PRIVATE_KEY. Keep a secure backup outside the repository. Never share it. The public key goes to the Actions variable FORGE_UPDATE_PUBKEY. Existing complete settings are reused. For an existing encrypted private key also configure TAURI_SIGNING_PRIVATE_KEY_PASSWORD manually. Restrict write access and review workflow changes. This is a public repository and its beta releases are public.

The setup pushes an empty commit on beta, waits for the Windows workflow and downloads the new installer over HTTPS from desktop-beta. If interrupted after a successful release, download the setup directly from that release. Missing keys result in an internal test artifact only. Unsigned test installations cannot self-update. Windows may show SmartScreen because the Tauri update signature is separate from Windows Authenticode.

## Further releases

Increase the version in src-tauri/Cargo.toml, src-tauri/tauri.conf.json, src/core/app.js and index.html before pushing beta. Keep the identifier and signing key. The app checks at startup, offers Update and restart, and checks the Tauri signature before replacing the installed version. Offline startup works with the bundled site. No change to main.

## Development

Run node desktop/stage.cjs, python tests/scripts/check-import.py, node tests/scripts/verify-necrons-rules.js. For local builds install Windows Tauri 2 prerequisites, Rust MSVC and Node. From the repository root run npx --yes @tauri-apps/cli@2 build. Use the workflow for signed releases.
