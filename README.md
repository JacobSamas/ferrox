# Ferrox

Ferrox is a local-first desktop API client built with Tauri v2, Rust, React, and TypeScript. It is designed as a fast, Git-friendly alternative to Postman and Bruno: requests execute through a Rust HTTP engine, collections live in SQLite plus `.ferrox.json` sidecar files, and the core workflow works offline.

## Status

Ferrox is currently an alpha project. It is usable for core local request, collection, environment, response, import/export, and history workflows, but it is not feature-complete yet. Expect active development and occasional breaking changes before a stable release.

Good fit today:

- Developers who want a fast local-first API client without an account.
- Local collection, environment, history, response inspection, and import/export workflows.
- People comfortable testing an early open-source desktop app.

Not finished yet:

- Workspace folder selection and full portable workspace management.
- Native macOS preferences, menus, recent workspaces, and update strategy.
- OpenAPI and Insomnia import.
- Collection runner, assertions, reports, and advanced scripting.
- Import review flows and broader real-world compatibility fixtures.

## Current Capabilities

- Send HTTP requests with query params, headers, JSON/raw/form/multipart/binary bodies, auth, and session cookies.
- Auth modes: none, bearer, basic, API key in header or query, and OAuth2 bearer token.
- Manage collections, nested folders, saved requests, request duplication, request ordering, and folder ordering.
- Persist collections locally and export/import `.ferrox.json` files.
- Import Postman v2.1 collections, including nested folders, inherited auth, form bodies, API key placement, and collection variables.
- Import Bruno `.bru` requests, including multi-file folders and common auth sections.
- Import pasted cURL commands and copy active requests as cURL.
- Manage environments, import/export environment files, and interpolate `{{variables}}` in URLs, headers, bodies, query params, and auth config.
- Browse request history, search/filter it, replay entries, save history entries back to collections, delete individual entries, clear all entries with confirmation, and apply retention settings.
- Inspect responses with metadata, headers, pretty/raw body modes, JSON highlighting, search match highlighting, copy actions, and body downloads.

## Requirements

- Node.js 20 or newer.
- Rust stable toolchain.
- Tauri v2 system dependencies for your OS.

On Ubuntu CI/build hosts, install the same packages used by the workflows:

```sh
sudo apt-get update
sudo apt-get install -y libayatana-appindicator3-dev librsvg2-dev libwebkit2gtk-4.1-dev patchelf
```

## Development

```sh
npm ci
npm run tauri dev
```

The frontend dev server runs through Tauri at `http://localhost:1420`.

## Verification

Run the full launch gate before pushing:

```sh
npm run check
```

Useful narrower checks:

```sh
npm run check:frontend
npm run check:rust
cargo test --manifest-path src-tauri/Cargo.toml --lib
```

The live `httpbin.org` Rust integration test is ignored by default so CI stays deterministic. Run it explicitly when network access is available:

```sh
cargo test --manifest-path src-tauri/Cargo.toml sends_get_to_httpbin -- --ignored --nocapture
```

## Build

```sh
npm run tauri build
```

Tagged pushes matching `v*` run the release workflow across macOS, Ubuntu, and Windows.

## Privacy And Local Data

Ferrox stores app data locally through Tauri's app data directory. Collections are persisted in SQLite and mirrored to `.ferrox.json` sidecar files for Git-friendly sharing and review.

Core Ferrox behavior does not require:

- A cloud account.
- Hosted sync.
- Telemetry.
- Remote collaboration services.

Requests are sent to the URLs the user chooses. Imported/exported files are handled by explicit user action. Any future feature that sends app data off-device should be explicit and opt-in.

## Import And Export

- Use the collection toolbar's import action for Postman JSON, Bruno `.bru`, and Ferrox `.ferrox.json` files.
- Use a collection's export action to download a `.ferrox.json` file.
- Imported Postman variables create and activate a matching Ferrox environment.
- Active requests can be copied as cURL from the request builder.

## Roadmap

Near-term priorities:

1. Workspace/project folder selection.
2. Native macOS preferences and menus.
3. Import review before writing data.
4. Header autocomplete, bulk key-value editing, and richer request builder ergonomics.
5. OpenAPI and Insomnia import.
6. JSON tree response view with path/value copy.
7. Collection runner and exportable reports.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. All changes should keep Ferrox local-first, private by default, and fast.

## Security

Please do not open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md).

## License

Ferrox is released under the [MIT License](LICENSE).
