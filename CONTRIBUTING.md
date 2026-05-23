# Contributing

Ferrox is an early-stage local-first desktop API client. Contributions should keep the app fast, private, portable, and useful without requiring accounts or cloud services.

## Development Setup

Install Node.js 20+, Rust stable, and the Tauri v2 system dependencies for your OS.

```sh
npm ci
npm run tauri dev
```

## Before Opening A Pull Request

Run the full verification gate:

```sh
npm run check
```

For smaller loops:

```sh
npm run lint
npm test -- --run
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --lib
```

## Project Principles

- Keep Ferrox local-first by default.
- Do not add required accounts, hosted sync, telemetry, or cloud collaboration.
- Keep user data on the machine unless the user exports it.
- Prefer Git-friendly plain data formats where practical.
- Keep UI changes dense, calm, native-feeling, and fast.
- Add regression tests for bug fixes and focused tests for new behavior.

## Code Style

- Tauri IPC calls should go through `src/lib/tauri.ts`.
- Follow the existing React, Zustand, and Rust service/repository patterns.
- Keep commits focused and avoid unrelated formatting churn.
- Use existing UI components and CSS tokens before adding new primitives.

## Reporting Issues

Use GitHub issues for bugs and feature requests. Include your OS, app version or commit, reproduction steps, expected behavior, actual behavior, and any relevant logs or screenshots.
