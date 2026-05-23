# Publishing Ferrox

Ferrox is ready to publish as an open-source alpha when the checklist below is complete.

## One-Time Repository Setup

- Set the GitHub repository visibility to public.
- Enable GitHub private vulnerability reporting if available.
- Confirm branch protection for `main`.
- Confirm Actions are enabled.
- Add screenshots or a short demo GIF to the README when available.

## Release Checklist

1. Confirm the working tree is clean.
2. Run `npm run check`.
3. Update `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json` versions together.
4. Commit version changes.
5. Tag the release:

```sh
git tag v0.1.0-alpha.1
git push origin main --tags
```

Tagged pushes matching `v*` run the release workflow for macOS, Linux, and Windows.

## Public Positioning

Use alpha wording until workspace selection, native preferences, import review, and broader compatibility testing are complete.

Suggested wording:

> Ferrox is an early-stage local-first desktop API client for developers who want a fast, private alternative to cloud-first API tools.
