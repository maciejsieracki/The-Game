# 13 — Final Control, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231
GOAL: Każdy checkout, po którym żaden krok nie potrzebuje tokenu gita, ma `persist-credentials: false`, a test w `tools/` pilnuje tego (nowy checkout bez ustawienia lub spoza listy wyjątków = czerwono).
ZMIANY/COMMIT: stan badany: `4f98a3e10ebf0e0a8764cf59cdb6759d4900ab97` (gałąź `claude-wip/d5-persist`), merge-base z bazą `be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe` = baza (zakres zgodny z allowlistą). Zmienione pliki (13 względem bazy): 10 plików `.github/workflows/` (bridge-contract, cargo-locked, code-language, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows; dodany `persist-credentials: false` lub, w `code-language`, linia przed `fetch-depth`), `tools/ci-persist-credentials.mjs` (nowy), `tools/ci-persist-credentials.test.mjs` (nowy), katalog runu (`00-dispatch.md`). Brak zmian w `gra/`. Worktree FC usunięty; nic nie zacommitowano ani nie wypchnięto.
TESTY: patrz tabela poniżej.
BLOKADY: brak blokad lokalnych. Niemierzalne lokalnie (wymienione osobno w tabeli): potwierdzenie w CI po wypchnięciu oraz założenie, że repozytorium jest prywatne (przyjęte z dispatchu, nie zweryfikowane tu).
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po decyzji właściciela); bez deployu i pusha. Opcjonalnie w osobnej rundzie: nie są wymagane.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

### Zarzut 1 — regex `NETWORK_GIT` (`git -c`, `git submodule update`, `remote update`, `lfs pull`)

Orzeczenie: ODDAL dla tezy o stanie 4f98a3e; teza prawdziwa tylko dla historycznego `d9f5d9ac43`.

Pomiar:
- `git show d9f5d9ac43:tools/ci-persist-credentials.mjs` → `NETWORK_GIT = /\bgit\s+(?:-C\s+\S+\s+)?(?:fetch|ls-remote|pull|push|clone)\b|.../` — brak `-c`, `submodule update`, `remote update`, `lfs`. To była luka, ale w starszym commicie.
- Na `4f98a3e10e` regex obejmuje `(?:-[Cc]\s+\S+|--[\w-]+(?:=\S+)?)*` oraz `submodule\s+update`, `remote\s+update`, `lfs\s+(pull|fetch)`. Mutacje z dodatkową linią `run:` w `tools-testy.yml` (sprawdzone w tym samym worktree, usunięte po pomiarze):
  - `git -c protocol.version=2 fetch origin main` → violation (RED)
  - `git submodule update --init` → RED
  - `git remote update` → RED
  - `git lfs pull` → RED
  - `git -C "$GITHUB_WORKSPACE" fetch origin main` → RED
  - `git --git-dir=.git ls-remote origin` → RED
- Test `mutation: every network git form in a job without the token is red` w `tools/ci-persist-credentials.test.mjs` pokrywa te same formy i przechodzi (11/11).
- Pozostałe, nieobjęte formy: `"git" fetch` (cudzysłów wokół komendy) i `git -C "ścieżka ze spacją" fetch`. Nie występują w repo (przeszukanie `.github/workflows/` i skryptów: brak). `git -cKLUCZ=WARTOŚĆ` bez spacji jest odrzucane przez git (rc=129), więc nie jest luką.
- Wniosek: zarzut w obecnej formie jest fałszywy dla 4f98a3e. Residual dwóch form jest uwagą jakości guarda, nie wadą wpływającą na wynik ani na zgodność repo.

### Zarzut 2 — granularność guarda na poziomie joba

Orzeczenie: ODDAL. Zgodne z nagłówkiem `tools/ci-persist-credentials.mjs` ("The granularity is the job"). Podejście jest konserwatywne: job z sieciowym krokiem git zachowuje token dla wszystkich swoich checkoutów, a checkout w jobie bez wyjątku bez `persist-credentials: false` jest czerwony. Nie jest wadą.

## Kryteria końca (K1–K4) — pomiar na 4f98a3e10ebf0e0a8764cf59cdb6759d4900ab97

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis wszystkich `actions/checkout` i czy po nim krok robi sieciowy git do origin (także przez skrypty) | Tabela z `parseWorkflow`/`isCheckoutStep`/`isNetworkGitLine` z modułu na tym commicie: 29 jobów z checkoutem (po jednym każdy). Sieciowe kroki git tylko w: `frontend-v2#frontend-v2` (`web-pins.sh fetch frontend-v2`), `rust-engine#linux` i `rust-engine#windows` (`web-pins.sh fetch rust-engine`), `rust-renderer#web-compare` (`web-pins.sh fetch web-compare`). Pozostałe 25 jobów: 0 linii sieciowych. Skrypty: `.github/scripts/web-pins.sh` ma `git fetch --depth=1 origin "$sha"` tylko w gałęzi `fetch`, wołanej wyłącznie z tych 4 kroków; `sha` jest lokalne. Przeszukanie `tools/`, `.github/scripts/`, `src-tauri/`, `gra-robocza/`: `git clone/fetch/ls-remote` poza testami tylko w `tools/bramki-przed-push.test.mjs`, `tools/i18n/check-new-code-en.test.mjs` (lokalne `file://`) i `gra-robocza/tools/odtworz-srodowisko.sh` (poza zakresem CI, nie wołany z workflow). `tools/i18n/check-new-code-en.mjs` i `tools/bramki-przed-push.mjs` wołają git lokalnie (`cat-file`, `-C ... ` diff/log). `Cargo.lock` i `package*.json`: brak źródeł git. `.gitmodules`: brak. `gh` w `rust-renderer#web-compare` ma `GH_TOKEN` z `github.token` (nie zależy od `persist-credentials`). Wynik: spełnione. Niezmierzone w pełni: wywołania git przez wartości dynamiczne w skryptach uruchamianych z kroków Playwright/cargo (przeszukanie statyczne, nie dynamiczne). |
| K2: `persist-credentials: false` tam, gdzie nie potrzeba; wyjątek opisany w teście tam, gdzie potrzeba | `persist` = off we wszystkich 25 jobach bez sieciowego git; ON w 4 checkoutach z wyjątkami (`frontend-v2#frontend-v2`, `rust-engine#linux`, `rust-engine#windows`, `rust-renderer#web-compare`) i ON tylko tam. `TOKEN_EXCEPTIONS` ma `reason` dla każdego wpisu; test `every exception has a file, a job and a reason` przechodzi. `node tools/ci-persist-credentials.mjs` → `ci-persist-credentials: 0 violation(s)`, rc=0. Wyjątki: w `web-pins.sh fetch` jest `git fetch --depth=1 origin <sha>` na pełnym SHA; to fetch po SHA z origin, który przy prywatnym repo wymaga poświadczeń (przyjęte z dispatchu, nie zweryfikowane offline). Wynik: spełnione. |
| K3: test w `tools/`: nowy checkout bez ustawienia lub spoza wyjątków = czerwono; mutacja | Plik `tools/ci-persist-credentials.test.mjs` jest w `tools/`, a `tools-testy.yml` uruchamia każdy `tools/**/*.test.mjs` osobno. Mutacje (probe na 4f98a3e, niezapisane do repo): usunięcie `persist-credentials: false` z `tools-testy.yml` → 1 violation; nowy job z checkoutem bez ustawienia → 1 violation. Testy `mutation: a checkout without…` i `mutation: a new job with a checkout…` przechodzą. Wynik: spełnione. |
| K4a: `actionlint` | `actionlint -no-color` w `4f98a3e` → rc=0, bez komunikatów. Wynik: spełnione. |
| K4b: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → `# tests 726 / pass 726 / fail 0`, rc=0. Wynik: spełnione. |
| K4c: KOD-EN `--base be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe` | `node tools/i18n/check-new-code-en.mjs --mode error --base be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe` → `new-code-en: 0 hit(s); 0 warning(s); 341 in-scope added line(s) in 12 file(s) checked; own commits 3; … mode=error`, rc=0. Wynik: spełnione. |
| K4d: `git diff --check` | `git diff --check be6aa18… 4f98a3e…` → rc=0, bez wyjątków. Wynik: spełnione. |

Kryteria niemierzalne lokalnie (osobno):
- Potwierdzenie w CI po wypchnięciu przez dział (dispatch: "potwierdzenie w CI po wypchnięciu przez dział"). Nie wypychamy; poza zakresem FC.
- Dowód, że fetch w CI bez tokenu zadziała lub nie (reguła przeciw samooszukiwaniu). Wymagałby uruchomienia w CI; lokalnie nie da się tego zmierzyć. Założenie "repo prywatne" przyjęte z dispatchu, nie zweryfikowane.

## Ustalenia do naprawy

Brak ustaleń blokujących. Uwagi bez wpływu na integrację:
1. Guard nie wykrywa cudzysłowów wokół komendy (`"git" fetch`) ani spacji w cudzysłowionej ścieżce `-C "..."`. Nie występuje w repo; ewentualne rozszerzenie regexu i mutacja w teście są opcjonalne i nie wymagają kolejnej rundy.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Zarzut 1 oddany (teza fałszywa dla 4f98a3e, prawdziwa tylko dla d9f5d9ac43), zarzut 2 oddany (zamierzona granularność). Wszystkie mierzalne kryteria K1–K4 spełnione. Niemierzalne lokalnie: potwierdzenie w CI i założenie o prywatności repo.
