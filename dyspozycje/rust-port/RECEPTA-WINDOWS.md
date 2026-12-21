# RECEPTA-WINDOWS — budowa i test instalatora „Civ The Game” (Tauri 2) na Windows

Temat: R-CLAUDE-WINDOWS-RECEPTA-20261221 (tor CIV4). Stan drzewa: gałąź `rust-port-wip/civ3-claude-20261220`, commit bazowy dispatchu `2b5aa132b` (recepta dopisana w `6131555f9`; wcześniejszy stan drzewa wip: `2f24af592`).
Kolejność dróg: **A. instalator z CI (zalecana, nic nie budujesz)** → **B. budowa lokalna** → **C. lista kontrolna testu (zadanie sesji Q25 — numer zadania sesji, nie plik w drzewie)**.

Konwencja: każda wersja i komenda ma odnośnik `plik:linia` w drzewie. Czego nie da się sprawdzić na Linuksie — oznaczone **NIE_ZMIERZONO**
(nikt dotąd nie uruchomił instalatora ani aplikacji na Windows; potwierdzono tylko, że CI buduje instalatory).

## 0. Wersje i skąd pochodzą

| Element | Wersja | Źródło w drzewie |
|---|---|---|
| Rust | `stable` w CI (rustup, cel `x86_64-pc-windows-msvc`); lokalnie ≥ 1.87 | `.github/workflows/tauri-windows.yml:32-35`; MSRV workspace'ów portu `rust-port/client/Cargo.toml:5` (`rust-version = "1.87"`), `rust-port/renderer/Cargo.toml:5`. `src-tauri/Cargo.toml:5` deklaruje tylko 1.77.2, ale zależy od `civ-client`/`civ-engine` (`src-tauri/Cargo.toml:15-16`), więc realne minimum to 1.87 |
| Node.js | 22 (lockfile dopuszcza `^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0`) | `.github/workflows/tauri-windows.yml:46-51`; `src-tauri/frontend-v2/package-lock.json:30-31`; `src-tauri/frontend-v2/README.md` §Requirements |
| tauri-cli | `2.11.5` (przypięta, `--locked`) | `.github/workflows/tauri-windows.yml:57-58` |
| crate `tauri` | `=2.11.5` | `src-tauri/Cargo.toml:21` |
| crate `tauri-build` | `=2.6.3` | `src-tauri/Cargo.toml:13` |
| Frontend | Vite `5.4.21`, TypeScript `5.9.3` (`npm ci` z lockfile) | `src-tauri/frontend-v2/package.json` (`devDependencies`), `src-tauri/frontend-v2/package-lock.json` |
| Cargo.lock | zatwierdzony | `src-tauri/Cargo.lock` (`tauri` 2.11.5 w linii ~3297); `rust-port/client/Cargo.lock` |
| Runner CI | `windows-2022`, timeout 30 min | `.github/workflows/tauri-windows.yml:22-23` |
| WebView2 | w drzewie jest tylko zależność `webview2-com` (przez `wry`) | `src-tauri/Cargo.lock:3341,4250`. W `src-tauri/tauri.conf.json` NIE MA sekcji `bundle.windows`, więc obowiązuje domyślny tryb instalatora Tauri dla WebView2 — **NIE_ZMIERZONO** (domyślną wartość trzeba potwierdzić w dokumentacji Tauri 2.11 albo na maszynie; nie wynika z plików repo) |

Identyfikatory aplikacji: `productName` „Civ The Game”, `identifier` `com.civ.thegame`, `version` `0.1.0`, okno 1280×800 (`src-tauri/tauri.conf.json:3-5,20-27`);
cele paczek `msi` i `nsis` (`src-tauri/tauri.conf.json:30-33`). Ikony: `src-tauri/icons/icon.ico`, `icon.png`.

## A. Instalator z CI (zalecana droga)

Workflow `Tauri Windows x64` buduje **niepodpisane** instalatory MSI i NSIS (`.github/workflows/tauri-windows.yml:21`).
Uruchamia się ręcznie (`workflow_dispatch`, linia 4) albo na push do gałęzi `autobot/real24-staging` ze zmianą w `src-tauri/**` (linie 5-10).

Kroki CI, w kolejności (to jest też wzorzec dla budowy lokalnej):
1. `actions/checkout@v4` (linia 29-30)
2. Rust stable + cel MSVC (linie 32-35)
3. Node 22 z cache npm (linie 46-51)
4. `npm ci` w `src-tauri/frontend-v2` (linie 53-55)
5. `cargo install tauri-cli --version 2.11.5 --locked` (linie 57-58)
6. `cargo tauri build --bundles msi,nsis --ci` w `src-tauri` (linie 60-62) — CLI sam uruchamia `beforeBuildCommand` = `npm run build` z `cwd: frontend-v2` (`src-tauri/tauri.conf.json:12-15`), czyli `vite build` (`src-tauri/frontend-v2/package.json`, skrypt `build`); wynik trafia do `frontend-v2/dist` (`tauri.conf.json:16`)
7. Upload artefaktu `civ-the-game-windows-x64-installers` (linie 64-72): `src-tauri/target/release/bundle/msi/*.msi` i `.../nsis/*.exe`, retencja **14 dni**, brak plików = błąd

Jak uruchomić na bieżącym drzewie (workflow musi istnieć w wybranej gałęzi; istnieje w `rust-port-wip/civ3-claude-20261220`):
- w przeglądarce: GitHub → repo `maciejsieracki/The-Game` → Actions → „Tauri Windows x64” → Run workflow → gałąź `rust-port-wip/civ3-claude-20261220`; albo
- z konsoli (jeśli masz `gh` zalogowane): `gh workflow run tauri-windows.yml --ref rust-port-wip/civ3-claude-20261220`

Pobranie: po zielonym przebiegu otwórz run → sekcja Artifacts → `civ-the-game-windows-x64-installers` (ZIP z `.msi` i `.exe`).

Dotychczasowy dowód (stan na 2026-12-20): run `50624195667`, ref `rust-port-wip/civ3-claude-20261220` @ `659faae09`, wynik `success`, wszystkie 8 kroków zielone,
artefakt wygenerowany (`dyspozycje/autobot/runs/R-CLAUDE-CI-WINDOWS-B-20261220/RAPORT.md`). Ten przebieg jest ze starszego commita niż bieżące drzewo
(od tego czasu doszły m.in. kompaktowy `render_session`, generator mapy, plan startu sesji) — **dla testu Q25 uruchom workflow na aktualnym commicie**;
artefakt z 20.12 wygasa po 14 dniach. Instalacja i uruchomienie tych instalatorów na Windows: **NIE_ZMIERZONO**.

## B. Budowa lokalna na Windows (alternatywa)

Wymagania systemowe (poza repo; kroki z dokumentacji Tauri 2 „Prerequisites” — **NIE_ZMIERZONO** na tej maszynie, bo repo nie zawiera ich listy):
- Windows 10/11 x64, Microsoft C++ Build Tools (MSVC + Windows SDK), WebView2 Runtime (na Windows 11 jest w systemie).
- `rustup` z toolchainem `stable` i celem `x86_64-pc-windows-msvc` (CI robi to samo: `tauri-windows.yml:32-35`).
- Node.js 22 + npm, Git.

Kroki (PowerShell), od katalogu głównego sklonowanego repo, po `git checkout rust-port-wip/civ3-claude-20261220`:

```powershell
rustc --version; cargo --version; node --version        # oczekiwane: Rust >= 1.87, Node 22.x
cd src-tauri\frontend-v2
npm ci                                                   # zależności z package-lock.json (tauri-windows.yml:53-55)
cd ..
cargo install tauri-cli --version 2.11.5 --locked        # tauri-windows.yml:57-58
cargo tauri build --bundles msi,nsis --ci                # tauri-windows.yml:60-62; woła npm run build (beforeBuildCommand)
```

Wynik: `src-tauri\target\release\bundle\msi\*.msi` oraz `src-tauri\target\release\bundle\nsis\*.exe` (te same ścieżki co upload w `tauri-windows.yml:69-70`).
Uwagi:
- `npm ci` trzeba zrobić ręcznie — hook `beforeBuildCommand` go nie wykonuje (`src-tauri/frontend-v2/README.md`, sekcje „Build the frontend…” i „Bare `cargo build`”).
- Surowe `cargo build` (bez `cargo tauri`) nie uruchamia hooków; potrzebne wtedy `npx vite build` i `cargo build --locked --features tauri/custom-protocol` (`src-tauri/frontend-v2/README.md`, `src-tauri/frontend-v2/tools/native-harness/README.md`). Bez `custom-protocol` binarka ładuje `devUrl` `http://127.0.0.1:1420` (`tauri.conf.json:11`) i pokazuje „Could not connect”.
- Pierwsza kompilacja jest długa (CI ma limit 30 min, `tauri-windows.yml:23`; limit zadań kompilacji `CARGO_BUILD_JOBS: 2`, linia 27 — lokalnie możesz mieć szybciej). Czasu lokalnego budowania na Windows: **NIE_ZMIERZONO**.
- Instalatory są **niepodpisane** — SmartScreen może ostrzegać („Nieznany wydawca”); to oczekiwane, nie błąd.
- Dev-tryb (`cargo tauri dev`) wymaga Vite na `127.0.0.1:1420` (`src-tauri/frontend-v2/README.md`, `tauri.conf.json:7-11`); do testu instalatora niepotrzebny.

## C. Lista kontrolna testu instalatora (zadanie Q25)

Cel: sprawdzić na prawdziwym Windows, czy zainstalowana aplikacja się uruchamia i przechodzi ścieżkę „nowa gra”. Zapisuj dla każdego punktu: PASS / FAIL / NIE_DOTYCZY + krótka obserwacja (zrzut ekranu).

Co **faktycznie** potrafi interfejs w tym drzewie (`src-tauri/frontend-v2/src/main.ts`, 309 linii): przycisk „Nowa gra” (linia 117) → kreator (`ui/newGameFlow`, linia 201) →
jedno `create_session` (linia 222) → `render_session` (format 2, linie 229-232) → ekran „Sesja utworzona przez Rust” z podglądem mapy SVG
(`rendering/visibleMapSvg.ts`; opis w interfejsie: „To podgląd SVG, nie obraz natywnej sceny 3D”). **Nie ma w nim** przycisku zakładania miasta
ani zapisu/wczytania (`grep found_first_city|FoundFirstCity` w `frontend-v2/src` = 0 trafień; `saveLoadDialog.ts` istnieje, ale `main.ts` go nie importuje).
Dlatego punkty 5-6 są oznaczone osobno.

| # | Krok | Oczekiwany wynik | Źródło oczekiwania |
|---|---|---|---|
| 1 | Zainstaluj `.msi` albo `.exe` (NSIS), uruchom „Civ The Game” | Okno 1280×800 z przyciskiem „Nowa gra”, bez białego/pustego ekranu i bez błędu WebView2. Jeśli instalator każe doinstalować WebView2 — zanotuj, czy zrobił to sam | `tauri.conf.json:20-27`; `main.ts:117`; zachowanie WebView2 **NIE_ZMIERZONO** |
| 2 | Kliknij „Nowa gra” | Kreator się otwiera (komunikat „Otwieranie kreatora z katalogiem Rust…”, potem kroki kreatora) | `main.ts:195-201` |
| 3 | **Nowa gra:** zostaw domyślne ustawienia (mapa „Standardowy” = 168×120, cywilizacja np. Rzymianie), zakończ kreator (przycisk startu) | Jedno `create_session`; ekran „Sesja utworzona przez Rust”, `Tura: 1`, linia „RenderClient odebrał mapę 168 × 120 …”, rysunek mapy | `main.ts:222-258`; wymiary Standardowy 168×120: `dyspozycje/autobot/runs/R-CLAUDE-MAPGEN-PODLACZENIE-A-20261220/raport-10-operator-r1.md` (tabela pomiarów). Na Linuksie/WebKitGTK ta ścieżka przeszła (`R-CLAUDE-CIV3-NOWA-GRA-20261220/RAPORT.md`); na Windows **NIE_ZMIERZONO** |
| 4 | **Duża mapa:** wróć do ekranu głównego (uruchom aplikację ponownie), „Nowa gra”, w kroku ustawień wybierz rozmiar mapy **„Duży”** (etykiety menu: Malenki, Mały, Standardowy, Duży, Ogromny, Super Huge), dokończ start | Sesja powstaje; mapa **240 × 168** (40 320 kafli); zanotuj czas od startu do rysunku i czy okno nie zawiesza się. Jeśli rysowanie jest wolne lub kończy się błędem — zrzut + czas | Etykiety: web `gra/src/map/generator.ts:789-796` (pin `07d2fbd72`); wymiary 240×168: `R-CLAUDE-MAPGEN-PODLACZENIE-A-20261220/raport-10-operator-r1.md` (źródło `generator.ts:786`). Windows i wydajność dużej mapy: **NIE_ZMIERZONO** (na Linuksie sprawdzono 168×120, `harness:mapa-duza`) |
| 5 | **found_first_city** (założenie pierwszego miasta) | W tym drzewie **brak kontrolki w UI**. Komenda silnika `found_first_city` istnieje (`rust-port/engine/src/bridge.rs:74-75`, obsługa `:1311`), ale front jej nie wywołuje. Wpisz NIE_DOTYCZY („brak kontrolki — oczekiwane do czasu dodania kontrolki w froncie”) i **nie zgłaszaj tego jako błędu instalatora**. Test funkcjonalny tej komendy jest w testach Rust, nie w instalatorze | `src-tauri/frontend-v2/src/main.ts` (brak wywołania); kontrolka jest zaplanowana w torze SESJA-AI-B (`dyspozycje/autobot/runs/R-CLAUDE-SESJA-AI-B-20261220/`); „Q25” i „Q48” to numery zadań sesji, nie pliki w drzewie |
| 6 | **Zapis / wczytanie** | W tym drzewie **brak kontrolek zapisu/wczytania w UI**. Silnik ma komendy `save_game` / `load_game` (`src-tauri/frontend-v2/src/controller/bridgeTypes.ts:95-98`), front ich nie podpina. Wpisz NIE_DOTYCZY. Gdy w przyszłym buildzie pojawi się UI zapisu: zapisz, zamknij aplikację, uruchom, wczytaj i porównaj turę/mapę | `bridgeTypes.ts:95-98`; `saveLoadDialog.ts` nieużywany w `main.ts` |
| 7 | Anuluj kreator (przycisk wyjścia) i otwórz ponownie | „Kreator zamknięty. Brak nowej sesji.”, przycisk „Nowa gra” znów aktywny | `main.ts:207-212` |
| 8 | Odinstaluj (Ustawienia → Aplikacje) | Aplikacja znika bez błędu | zachowanie **NIE_ZMIERZONO** |

Co zebrać do raportu Q25: wersja Windows (`winver`), typ instalatora (MSI/NSIS), czy WebView2 był już w systemie, wynik kroków 1-8, zrzuty ekranu,
czas startu sesji dla „Standardowy” i „Duży”, SHA-256 użytego instalatora (`Get-FileHash <plik>`) oraz numer przebiegu workflow i commit, z którego pochodzi artefakt.

### Kryterium zaliczenia mapy natywnej

Natywną mapę zalicza wyłącznie okno WebView2 aplikacji Tauri pokazujące mapę wygenerowaną z sesji Rust (ten sam token instancji w odpowiedzi `CreateSession` i na pierwszej mapie/klatce). Nie zalicza jej osobno otwarty Edge/przeglądarka ani samo DTO odpowiedzi `CreateSession`. Źródło: `CIV4-HANDOFF.zip` (`HANDOFF-CIV4.md`, `windows/civ4-r1-windows-exact-entry.md`).

## D. Znane ograniczenia (żeby nie traktować ich jako błędów instalatora)

- Instalatory są niepodpisane (brak certyfikatu w workflow, `tauri-windows.yml` nie ma kroku podpisywania).
- Interfejs jest minimalnym kreatorem + podglądem SVG, nie pełną grą 3D; 15 ustawień kreatora ma status NOT_IMPLEMENTED w Rust (część zdjęta kolejnymi tematami — aktualna lista w odpowiedzi „Ustawienia oznaczone przez Rust jako niewykonywane”, `main.ts:288`).
- Windows/WebView2 nie był nigdy uruchomiony przez agenta (`R-CLAUDE-CIV3-NOWA-GRA-20261220/RAPORT.md`: „Windows/WebView2 — nie testowane”).
- Cargo: w `src-tauri/Cargo.toml:5` `rust-version = "1.77.2"` jest niższe niż MSRV zależności (1.87) — przy starszym rustc błąd kompilacji dotyczy zależności, nie samej powłoki.

## Historia

- 2026-12-21: pierwsza recepta Windows w repo (wcześniej: brak pliku — `git grep -il "webview2"` w `dyspozycje`, `src-tauri/*.md` nie dawał żadnej recepty). Oparta o `tauri-windows.yml` po CI-WINDOWS-A/B, README `frontend-v2`, `main.ts` po temacie MAPGEN-B.
- Uzupełnienie (runda 2): stara recepta CIV4 z handoffu (`windows/civ4-r1-windows-exact-entry.md`) była statyczna — runbook oparty na publicznej bazie `49078c976`, niewykonywany i niezweryfikowany na żadnym Windows; ta recepta jest przeliczona na bieżące drzewo wip, ale również nie była wykonana na Windows (NIE_ZMIERZONO).
