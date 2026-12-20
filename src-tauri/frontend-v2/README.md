# `frontend-v2` desktop run path

The Tauri desktop shell uses this Vite app in development and packages its
production build. Run commands from the repository root unless a command says
otherwise.

## Requirements

- Node.js and npm
- Rust 1.92 or newer to install the pinned Tauri CLI, plus the Tauri v2 system prerequisites for your platform
- Tauri CLI 2.13.0 installed as the Cargo subcommand (`cargo install tauri-cli --version 2.13.0 --locked`).
  Compatibility of this CLI with the locked crate `tauri =2.11.5` was NOT MEASURED here (the CLI is not
  available in this environment); the pin comes from the P5.13 handoff.

Install frontend dependencies once:

```sh
npm --prefix src-tauri/frontend-v2 ci
```

## Run in development

```sh
npm --prefix src-tauri/frontend-v2 run tauri:dev
```

Equivalent direct CLI command from the repository root:

```sh
cd src-tauri && cargo tauri dev
```

Tauri detects `src-tauri/frontend-v2` as the frontend directory. Its hook
working directory is set explicitly to `frontend-v2` relative to `src-tauri`,
so the command runs there as `npm run dev` without repeating the directory
prefix. Vite binds to `127.0.0.1:1420`; that address and port are fixed so
Tauri's `devUrl` always matches it.

For frontend-only development without the native shell:

```sh
npm --prefix src-tauri/frontend-v2 run dev
```

## Build the frontend and desktop bundle

Build only the frontend:

```sh
npm --prefix src-tauri/frontend-v2 run build
```

Build the Tauri desktop bundle:

```sh
npm --prefix src-tauri/frontend-v2 run tauri:build
```

Equivalent direct CLI command from the repository root:

```sh
cd src-tauri && cargo tauri build
```

Tauri runs the frontend build first and packages `src-tauri/frontend-v2/dist`.
The Vite `base: './'` setting makes generated asset URLs relative to the
packaged entry page. Generated files in `dist` are build output and should not
be edited by hand.

## Bare `cargo build` (no Tauri CLI)

`cargo build` does NOT run the `beforeDevCommand`/`beforeBuildCommand` hooks (only the Tauri CLI does).
`frontend-v2/dist` is git-ignored and is embedded into the binary at compile time
(`tauri::generate_context!()`), so it must exist before Rust compiles. Order:

```sh
cd src-tauri/frontend-v2 && npm ci   # dependencies from package-lock.json
npx vite build                       # -> src-tauri/frontend-v2/dist
cd .. && cargo build --locked        # Rust build (dist must already exist)
```

Without `dist` the build panics (`tauri-codegen-2.6.3/src/context.rs:182-192`):

```
The `frontendDist` configuration is set to `"frontend-v2/dist"` but this path doesn't exist
```

The hooks do not run `npm ci` (so a shared or symlinked `node_modules` is not touched); install
dependencies once with `npm ci`. `.github/workflows/tauri-windows.yml` runs `cargo tauri build` without an
`npm ci` step, so it needs one added (out of scope of this change).
