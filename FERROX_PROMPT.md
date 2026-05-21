# FERROX — Vibe Coding Master Prompt
> Paste this entire prompt into Claude, Cursor, Windsurf, or any AI coding tool to scaffold the full project.

---

## THE MISSION

You are building **Ferrox** — a cross-platform desktop API client (Windows, macOS, Linux) built with Tauri v2 + Rust + React + TypeScript. Think Postman, but:
- Blazing fast (Rust core, no Electron bloat)
- Local-first (SQLite, no forced cloud)
- Git-friendly (collections stored as plain JSON files)
- Beautiful, dark-first UI that developers actually want to use
- Open core model: free base, paid team features later

This is a **serious production codebase**. Write it like a senior engineer who cares deeply about maintainability, scalability, and correctness. No shortcuts. No hacks. Long-term health over short-term convenience.

---

## TECH STACK

| Layer              | Technology                        |
|--------------------|-----------------------------------|
| Desktop shell      | Tauri v2 (latest stable)          |
| Backend language   | Rust (stable toolchain)           |
| HTTP engine        | reqwest (async, rustls TLS)       |
| Database           | SQLite via sqlx (async, migrations)|
| Serialization      | serde + serde_json                |
| Error handling     | thiserror (library errors) + anyhow (app errors) |
| Frontend language  | TypeScript (strict mode ON)       |
| UI framework       | React 18                          |
| Build tool         | Vite                              |
| Styling            | Tailwind CSS v3 + CSS custom properties for theming |
| State management   | Zustand (no Redux, no Context hell)|
| HTTP from frontend | @tauri-apps/api invoke (IPC only, no fetch) |
| Icons              | lucide-react                      |
| Testing (frontend) | Vitest + React Testing Library    |
| Testing (backend)  | Rust built-in #[cfg(test)]        |
| Linting            | ESLint + Prettier (frontend), clippy (Rust) |

---

## FOLDER STRUCTURE

Scaffold this exact structure. Do not deviate. Every folder has a purpose.

```
ferrox/
├── src-tauri/                         # Rust backend (Tauri)
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── build.rs
│   └── src/
│       ├── main.rs                    # Entry point — minimal, just bootstraps
│       ├── lib.rs                     # Registers all Tauri commands
│       ├── error.rs                   # Global AppError enum (thiserror). ALL errors go here
│       │                              # Rule: every module returns Result<T, AppError>
│       ├── db/
│       │   ├── mod.rs                 # DB pool setup, init function
│       │   ├── models.rs              # Plain Rust structs that map 1:1 to DB rows
│       │   └── migrations/            # .sql migration files (001_init.sql, 002_*.sql etc)
│       ├── http/
│       │   ├── mod.rs
│       │   ├── client.rs              # reqwest client factory (timeouts, redirects, TLS config)
│       │   ├── executor.rs            # Takes a FeroxRequest, returns FeroxResponse
│       │   ├── auth.rs                # Auth strategies: Bearer, Basic, APIKey, OAuth2
│       │   └── response.rs            # Response parsing, size calc, timing
│       ├── collections/
│       │   ├── mod.rs
│       │   ├── service.rs             # Business logic for collections (no DB calls here directly)
│       │   └── repository.rs          # ALL DB queries for collections live here only
│       ├── environments/
│       │   ├── mod.rs
│       │   ├── service.rs
│       │   └── repository.rs
│       ├── history/
│       │   ├── mod.rs
│       │   ├── service.rs
│       │   └── repository.rs
│       └── commands/                  # Tauri IPC commands — THIN wrappers only
│           ├── mod.rs                 # Rule: commands call services, never DB or http directly
│           ├── request.rs             # execute_request command
│           ├── collection.rs          # collection CRUD commands
│           ├── environment.rs         # environment commands
│           └── history.rs             # history commands
│
├── src/                               # React frontend
│   ├── main.tsx                       # React root
│   ├── App.tsx                        # Router + layout shell
│   ├── vite-env.d.ts
│   │
│   ├── styles/
│   │   ├── tokens.css                 # THE SINGLE SOURCE OF TRUTH for all design tokens
│   │   │                              # All colors, spacing, radius, shadows as CSS vars
│   │   │                              # Rule: no hardcoded color/spacing anywhere in JSX/CSS
│   │   ├── global.css                 # Resets, base element styles, scrollbar styles
│   │   └── themes/
│   │       ├── dark.css               # [data-theme="dark"] overrides
│   │       └── light.css              # [data-theme="light"] overrides
│   │
│   ├── types/                         # TypeScript interfaces — single source of truth
│   │   ├── request.ts                 # FeroxRequest, HttpMethod, AuthConfig, BodyType
│   │   ├── response.ts                # FeroxResponse, ResponseMeta, TimingInfo
│   │   ├── collection.ts              # Collection, Folder, CollectionItem
│   │   ├── environment.ts             # Environment, EnvVariable
│   │   └── common.ts                  # Shared enums and utility types
│   │   # Rule: these mirror Rust structs EXACTLY. If Rust changes, TS must change too.
│   │
│   ├── lib/                           # Pure functions. Zero React. Zero side effects.
│   │   ├── tauri.ts                   # Typed wrappers around invoke() calls
│   │   │                              # Rule: ALL Tauri IPC goes through here, never raw invoke
│   │   ├── interpolate.ts             # {{variable}} substitution in URLs/headers/body
│   │   ├── format.ts                  # JSON prettifier, byte formatter, duration formatter
│   │   ├── validate.ts                # Request validation before sending
│   │   └── import.ts                  # Postman/Bruno collection importer
│   │
│   ├── store/                         # Zustand global state
│   │   ├── requestStore.ts            # Active request tab state
│   │   ├── collectionStore.ts         # Collections tree state
│   │   ├── environmentStore.ts        # Active environment + variables
│   │   ├── responseStore.ts           # Last response per tab
│   │   ├── tabStore.ts                # Multi-tab management
│   │   └── settingsStore.ts           # App settings (theme, font size, defaults)
│   │   # Rule: stores contain state + actions only. No API calls in stores.
│   │   # Rule: async ops live in hooks, which call lib/tauri.ts, then update store.
│   │
│   ├── hooks/                         # Custom React hooks (side effects live here)
│   │   ├── useRequest.ts              # Execute request, manage loading/error state
│   │   ├── useCollections.ts          # Fetch/mutate collections
│   │   ├── useEnvironments.ts         # Fetch/mutate environments
│   │   ├── useTheme.ts                # Theme toggle logic
│   │   └── useKeyboard.ts             # Global keyboard shortcuts
│   │
│   ├── components/
│   │   ├── ui/                        # Dumb, reusable primitives (no store access)
│   │   │   ├── Button/
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Button.module.css
│   │   │   │   └── index.ts
│   │   │   ├── Input/
│   │   │   ├── Select/
│   │   │   ├── Badge/
│   │   │   ├── Tooltip/
│   │   │   ├── Tabs/
│   │   │   ├── Modal/
│   │   │   ├── Spinner/
│   │   │   └── CodeEditor/            # Monaco editor wrapper for JSON/scripts
│   │   │
│   │   ├── layout/                    # App shell components
│   │   │   ├── Sidebar/               # Left panel — collection tree
│   │   │   ├── MainPanel/             # Center — request builder + response
│   │   │   ├── ResizableSplit/        # Draggable panel splitter
│   │   │   ├── TabBar/                # Request tabs across the top
│   │   │   └── StatusBar/             # Bottom bar (env indicator, connection status)
│   │   │
│   │   └── features/                  # Smart components — connected to store/hooks
│   │       ├── RequestBuilder/
│   │       │   ├── RequestBuilder.tsx  # URL bar + method selector
│   │       │   ├── HeadersEditor.tsx   # Key-value header pairs
│   │       │   ├── BodyEditor.tsx      # JSON / form / raw / binary body
│   │       │   ├── AuthEditor.tsx      # Auth type selector + fields
│   │       │   ├── ParamsEditor.tsx    # Query params key-value
│   │       │   └── PreRequestScript.tsx# JS script editor (Phase 2)
│   │       ├── ResponseViewer/
│   │       │   ├── ResponseViewer.tsx  # Container
│   │       │   ├── ResponseBody.tsx    # Pretty JSON / raw / preview
│   │       │   ├── ResponseHeaders.tsx # Response headers table
│   │       │   └── ResponseMeta.tsx    # Status, time, size badges
│   │       ├── CollectionTree/
│   │       │   ├── CollectionTree.tsx  # Recursive tree render
│   │       │   ├── CollectionNode.tsx  # Single collection item
│   │       │   └── TreeContextMenu.tsx # Right-click menu
│   │       └── EnvironmentBar/
│   │           ├── EnvironmentBar.tsx  # Env selector dropdown
│   │           └── EnvironmentEditor.tsx # Add/edit env variables
│   │
│   └── pages/                         # Top-level route pages (if multi-page later)
│       └── Workspace.tsx              # Main workspace page
│
├── tests/                             # E2E tests
│   └── e2e/
│       └── basic-request.test.ts
│
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Lint + test on every PR
│       └── release.yml                # Build + sign for Win/Mac/Linux on tag
│
├── .eslintrc.json
├── .prettierrc
├── tailwind.config.ts
├── tsconfig.json                      # strict: true, no exceptions
├── vite.config.ts
├── package.json
└── README.md
```

---

## ARCHITECTURE RULES (NEVER BREAK THESE)

### Rust Backend Rules
1. **Commands are dumb.** Tauri commands (`commands/`) only call services and return results. Zero business logic inside commands.
2. **Services own logic.** `service.rs` files hold all business rules. They call repositories, never the DB directly.
3. **Repositories own SQL.** `repository.rs` files are the ONLY place SQL strings exist. No SQL anywhere else.
4. **One error type.** Everything returns `Result<T, AppError>`. `AppError` in `error.rs` covers all variants using `thiserror`.
5. **No unwrap() in production paths.** Use `?` operator everywhere. `unwrap()` only allowed in tests.
6. **Async all the way.** Every Tauri command must be `async`. Every DB call uses `.await`.

### TypeScript Frontend Rules
1. **No raw `invoke()`.** All Tauri calls go through typed wrappers in `lib/tauri.ts`. This gives autocomplete and a single place to update if commands change.
2. **No logic in stores.** Zustand stores are state containers. Actions only mutate state. Async operations live in hooks.
3. **No hardcoded values.** Colors → `tokens.css`. Strings → constants file. Magic numbers → named constants.
4. **Types mirror Rust.** `src/types/` must exactly match Rust structs. If you add a field in Rust, add it in TS.
5. **Components are single-responsibility.** A component renders UI. It doesn't fetch data. It doesn't contain business logic.
6. **Strict TypeScript.** `tsconfig.json` has `"strict": true`. No `any`. No type assertions unless absolutely unavoidable with a comment explaining why.

### General Rules
1. **Git-native collections.** Collections are stored as `.ferrox.json` files on disk (in addition to SQLite for fast queries). This makes them version-controllable.
2. **No cloud dependency.** The app works 100% offline. Cloud sync is a future paid feature.
3. **Cross-platform from day one.** No platform-specific code without a cfg! guard. Test on all 3 OS.
4. **Semantic versioning.** Commits follow Conventional Commits. Releases follow semver.

---

## DESIGN SYSTEM

### Color Tokens (define these in `tokens.css`)

```css
:root {
  /* Base surfaces */
  --color-bg-base: #0d0d0f;
  --color-bg-surface: #141416;
  --color-bg-elevated: #1c1c1f;
  --color-bg-overlay: #242428;

  /* Borders */
  --color-border-subtle: #2a2a2e;
  --color-border-default: #3a3a3f;
  --color-border-strong: #52525a;

  /* Text */
  --color-text-primary: #f0f0f2;
  --color-text-secondary: #9090a0;
  --color-text-muted: #60606e;
  --color-text-disabled: #404048;

  /* Brand accent — electric amber */
  --color-accent: #f5a623;
  --color-accent-hover: #f7b84b;
  --color-accent-subtle: rgba(245, 166, 35, 0.12);

  /* HTTP method colors */
  --color-method-get: #4ade80;
  --color-method-post: #60a5fa;
  --color-method-put: #fb923c;
  --color-method-patch: #a78bfa;
  --color-method-delete: #f87171;
  --color-method-head: #94a3b8;
  --color-method-options: #94a3b8;

  /* Status code colors */
  --color-status-2xx: #4ade80;
  --color-status-3xx: #60a5fa;
  --color-status-4xx: #fb923c;
  --color-status-5xx: #f87171;

  /* Semantic */
  --color-success: #4ade80;
  --color-warning: #fbbf24;
  --color-error: #f87171;
  --color-info: #60a5fa;

  /* Spacing scale */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 10px;
  --radius-full: 9999px;

  /* Typography */
  --font-sans: 'Geist', 'Inter', system-ui, sans-serif;
  --font-mono: 'Geist Mono', 'JetBrains Mono', monospace;
  --font-size-xs: 11px;
  --font-size-sm: 12px;
  --font-size-md: 13px;
  --font-size-lg: 14px;
  --font-size-xl: 16px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.4);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.5);
  --shadow-lg: 0 8px 32px rgba(0,0,0,0.6);

  /* Layout */
  --sidebar-width: 260px;
  --tabbar-height: 40px;
  --statusbar-height: 24px;
  --titlebar-height: 32px;
}
```

### UI Personality
- **Dark-first.** The default theme is dark. Light theme is a toggle.
- **Dense but not cramped.** Developer tools should pack information. Use 12-13px base font.
- **Monospace for technical content.** All URLs, JSON, headers, status codes use `--font-mono`.
- **Color-coded HTTP methods.** GET is green. POST is blue. DELETE is red. Always consistent.
- **Subtle animations only.** 150ms transitions on hover/focus. No bouncy or playful animations — this is a dev tool.
- **No rounded corners on main panels.** Sharp edges for the shell. Slight radius only on buttons/inputs.

---

## DATABASE SCHEMA

```sql
-- 001_init.sql

CREATE TABLE collections (
  id          TEXT PRIMARY KEY,   -- UUID
  name        TEXT NOT NULL,
  description TEXT,
  parent_id   TEXT,               -- NULL = root collection, else folder ID
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,   -- Unix timestamp
  updated_at  INTEGER NOT NULL
);

CREATE TABLE requests (
  id            TEXT PRIMARY KEY,
  collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  method        TEXT NOT NULL DEFAULT 'GET',
  url           TEXT NOT NULL DEFAULT '',
  headers       TEXT NOT NULL DEFAULT '[]',  -- JSON array
  body_type     TEXT NOT NULL DEFAULT 'none', -- none | json | form | raw | binary
  body          TEXT,
  auth_type     TEXT NOT NULL DEFAULT 'none', -- none | bearer | basic | apikey | oauth2
  auth_config   TEXT NOT NULL DEFAULT '{}',  -- JSON object
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE environments (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  is_active  INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE env_variables (
  id             TEXT PRIMARY KEY,
  environment_id TEXT NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
  key            TEXT NOT NULL,
  value          TEXT NOT NULL DEFAULT '',
  is_secret      INTEGER NOT NULL DEFAULT 0,
  is_enabled     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE history (
  id          TEXT PRIMARY KEY,
  request_id  TEXT,               -- NULL if ad-hoc request (not from collection)
  method      TEXT NOT NULL,
  url         TEXT NOT NULL,
  status      INTEGER,
  duration_ms INTEGER,
  request_snapshot  TEXT NOT NULL, -- Full JSON snapshot of request at time of execution
  response_snapshot TEXT,          -- Full JSON snapshot of response
  executed_at INTEGER NOT NULL
);

CREATE INDEX idx_requests_collection ON requests(collection_id);
CREATE INDEX idx_env_variables_env ON env_variables(environment_id);
CREATE INDEX idx_history_executed ON history(executed_at DESC);
```

---

## KEY RUST TYPES TO IMPLEMENT

```rust
// src-tauri/src/db/models.rs

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Collection {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub parent_id: Option<String>,
    pub sort_order: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Request {
    pub id: String,
    pub collection_id: String,
    pub name: String,
    pub method: HttpMethod,
    pub url: String,
    pub headers: Vec<KeyValue>,
    pub body_type: BodyType,
    pub body: Option<String>,
    pub auth_type: AuthType,
    pub auth_config: serde_json::Value,
    pub sort_order: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct KeyValue {
    pub key: String,
    pub value: String,
    pub enabled: bool,
    pub description: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "UPPERCASE")]
pub enum HttpMethod {
    Get, Post, Put, Patch, Delete, Head, Options,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "snake_case")]
pub enum BodyType {
    None, Json, Form, Raw, Binary,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "snake_case")]
pub enum AuthType {
    None, Bearer, Basic, ApiKey, OAuth2,
}

// The response returned to the frontend
#[derive(Debug, Serialize, Deserialize)]
pub struct FeroxResponse {
    pub status: u16,
    pub status_text: String,
    pub headers: Vec<KeyValue>,
    pub body: String,
    pub body_size_bytes: usize,
    pub duration_ms: u64,
    pub is_json: bool,
}
```

---

## PHASE 1 COMMANDS TO IMPLEMENT

These are the Tauri commands (IPC bridge) to build first. Each maps to a function in `commands/`.

```rust
// Request execution
#[tauri::command]
async fn execute_request(request: FeroxRequest, env_id: Option<String>) -> Result<FeroxResponse, AppError>

// Collections
#[tauri::command]
async fn get_collections() -> Result<Vec<Collection>, AppError>

#[tauri::command]
async fn create_collection(name: String, parent_id: Option<String>) -> Result<Collection, AppError>

#[tauri::command]
async fn update_collection(id: String, name: String) -> Result<Collection, AppError>

#[tauri::command]
async fn delete_collection(id: String) -> Result<(), AppError>

// Requests within collections
#[tauri::command]
async fn get_requests(collection_id: String) -> Result<Vec<Request>, AppError>

#[tauri::command]
async fn save_request(request: Request) -> Result<Request, AppError>

#[tauri::command]
async fn delete_request(id: String) -> Result<(), AppError>

// Environments
#[tauri::command]
async fn get_environments() -> Result<Vec<Environment>, AppError>

#[tauri::command]
async fn create_environment(name: String) -> Result<Environment, AppError>

#[tauri::command]
async fn set_active_environment(id: Option<String>) -> Result<(), AppError>

#[tauri::command]
async fn upsert_env_variable(env_id: String, variable: EnvVariable) -> Result<EnvVariable, AppError>

// History
#[tauri::command]
async fn get_history(limit: Option<i64>) -> Result<Vec<HistoryEntry>, AppError>

#[tauri::command]
async fn clear_history() -> Result<(), AppError>
```

---

## WHAT TO BUILD FIRST (ORDER MATTERS)

Follow this exact order. Each step must be fully working before moving to the next.

1. **Scaffold Tauri v2 project** with the folder structure above. Get a blank window opening on all 3 platforms.
2. **Set up SQLite + sqlx** with migrations. Verify DB creates on first launch.
3. **Implement `error.rs`** with all error variants. This unblocks everything else.
4. **Implement HTTP executor** (`http/executor.rs`). Write a unit test: send a GET to `httpbin.org/get`, assert 200.
5. **Wire up `execute_request` command** end to end. Test from frontend with a hardcoded request.
6. **Build design token system** (`tokens.css`). No components yet. Just verify the variables load.
7. **Build UI primitives** (Button, Input, Badge, Select) using design tokens only.
8. **Build layout shell** (Sidebar + MainPanel + ResizableSplit + TabBar). Static, no data.
9. **Build RequestBuilder** component. Wire to `execute_request` command via `lib/tauri.ts`.
10. **Build ResponseViewer** component. Show status, headers, pretty JSON body.
11. **Build CollectionTree** with full CRUD. Wire to collection commands.
12. **Build EnvironmentBar** with variable editing. Wire to environment commands.
13. **Implement variable interpolation** in `lib/interpolate.ts`. `{{baseUrl}}` → actual value.
14. **Build History panel.** Auto-save every request execution.
15. **Import Postman/Bruno collections** (`lib/import.ts`).
16. **Polish, keyboard shortcuts, and edge cases.**

---

## DEFINITION OF DONE FOR PHASE 1

Before calling Phase 1 complete, ALL of these must be true:

- [ ] Can send GET, POST, PUT, PATCH, DELETE requests with custom headers, body, and auth
- [ ] JSON response is pretty-printed with syntax highlighting
- [ ] Collections and folders can be created, renamed, deleted, and reordered
- [ ] Requests are saved to a collection and persist across restarts
- [ ] Environments with variables work (`{{variable}}` substitution in URL, headers, body)
- [ ] Request history is saved and browseable
- [ ] Can import a Postman v2.1 collection JSON
- [ ] App builds and runs on Windows, macOS, and Linux
- [ ] No `unwrap()` in production Rust code
- [ ] TypeScript compiles with zero errors in strict mode
- [ ] ESLint passes with zero warnings

---

## COMPETITIVE ADVANTAGES TO KEEP IN MIND

These are your reasons to exist. Never sacrifice them for a shortcut:

1. **Speed** — The app should feel instant. Requests execute fast. UI never lags. This is the #1 differentiator vs Postman.
2. **Local-first** — Nothing leaves the user's machine without their explicit action. No telemetry. No forced accounts.
3. **Git-friendly** — Collections export as clean, diff-able JSON. Developers will love this.
4. **Lightweight** — Target under 30MB installed size. Under 100MB RAM at rest. Postman uses 500MB+.
5. **No subscription for core features** — Postman put basic features behind a paywall. Ferrox does not.

---

*Built with Rust. Made for developers who give a damn.*
