# src-tauri — natywny build aplikacji (Tauri 2)

Okno ładuje frontend z `frontend-v2/dist` (`tauri.conf.json` → `build.frontendDist`). Ten katalog jest w
`.gitignore` i **jest wbudowany w binarkę w czasie kompilacji** (makro `tauri::generate_context!()`),
więc musi istnieć PRZED kompilacją Rust.

## Kolejność (ręcznie, np. gołe `cargo build`)

```bash
cd src-tauri/frontend-v2 && npm ci          # zależności z package-lock.json
npx vite build                              # → src-tauri/frontend-v2/dist
cd .. && cargo build --locked               # kompilacja Rust (dist musi już istnieć)
```

## Przez `cargo tauri` (tauri-cli 2.x)

`cargo tauri build` / `cargo tauri dev` uruchamiają hooki z `tauri.conf.json`:

* `beforeBuildCommand` → `npm … run build` (= `vite build`) w `frontend-v2`;
* `beforeDevCommand` → `npm … run dev` (= `vite --port 5173 --strictPort`), `devUrl` = `http://localhost:5173`.

Hooki **nie wykonują `npm ci`** (nie niszczą współdzielonego/symlinkowanego `node_modules`) — zależności
zainstaluj raz: `npm ci` w `frontend-v2`. Komenda hooka próbuje ścieżki względem katalogu głównego repo
(`src-tauri/frontend-v2`), a gdy to nie zadziała — względem `src-tauri` (`frontend-v2`), bo katalog roboczy
hooka zależy od wersji tauri-cli.

## Gołe `cargo build` bez `dist`

`cargo build` NIE uruchamia hooków (to robi tylko tauri-cli). Gdy brak `frontend-v2/dist`, kompilacja pada:

```
error: proc macro panicked … message: The `frontendDist` configuration is set to
`"frontend-v2/dist"` but this path doesn't exist
```

(źródło: `tauri-codegen-2.6.3/src/context.rs:187-190`). Rozwiązanie: wykonaj kroki z sekcji „Kolejność”.
