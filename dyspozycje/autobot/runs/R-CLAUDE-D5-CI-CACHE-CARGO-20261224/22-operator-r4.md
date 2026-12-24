# 22-operator-r4 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Naprawić ustalenia 1–4 Final Control z rundy 3 (fałszywa teza o trzech przebiegach, brak planu K6 dla apt, brak polityki wypierania i decyzji cargo w K1) w `.github/workflows/tauri-gpu3d.yml`, bez zmian kodu, progów i wyzwalaczy. Ustalenie 5 (decyzja właściciela K2 / wariant B) nie jest rozstrzygane przez operatora.
ZMIANY/COMMIT: allowlista: `.github/workflows/tauri-gpu3d.yml` (tylko komentarze; +46 / −10 linii; zero zmian w krokach, kluczach, progach `timeout-minutes`, `permissions`, wyzwalaczach `paths`), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/22-operator-r4.md`. Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-cache` na gałęzi `claude-wip/d5-ci-cache` (SHA: w polu `commit` odpowiedzi strukturalnej). Pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md`, `19-evaluator-r3.md` są nieśledzone w worktree i nie zostały dodane do commita (artefakty innych etapów). Worktree nie został usunięty.
TESTY:
- Nie uruchamiano cargo: zmiana nie dotyka kodu Rust. Prywatny `CARGO_TARGET_DIR` nie powstał (sprawdzone, katalog nie istnieje).
- `actionlint .github/workflows/*.yml`: rc=0.
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, rc=0; `node --test tools/ci-cache-guard.test.mjs`: 20/20.
- `node tools/cargo-locked-check.mjs`: rc=0; testy 18/18.
- `node tools/rust-lint-coverage.mjs`: rc=0; testy 13/13.
- `node tools/msrv-spojnosc.mjs`: rc=0; testy 11/11.
- `node tools/cargo-lock-wersje.mjs`: rc=0; testy 9/9.
- `node tools/i18n/check-new-code-en.mjs --base afc919059a30c2ab43c7b0aade2661e4e3af0ca3`: 0 trafień, 616 dodanych linii w 6 plikach, mode=warn, rc=0. Dodane linie nie zawierają polskich znaków (sprawdzone grepem po `git diff`).
- `git diff --check`: rc=0.
- Weryfikacja liczb CI (`gh api repos/maciejsieracki/The-Game/actions/jobs/<id>`, `.../actions/workflows/tauri-gpu3d.yml/runs`, `.../actions/runs/<id>/jobs`): każda liczba w komentarzu ma numer joba (patrz niżej).
- `gh api .../actions/cache/usage`: 403 (proxy), użycie cache repozytorium nie odczytane.

BLOKADY:
- DECISION_REQUIRED (DO DECYZJI CZŁOWIEKA, ustalenie 5, K2): operator nie rozstrzyga. Opcje: (A) zamknąć temat jako apt-only z odroczeniem K2 i cargo-K1; (B) wrócić do cache cargo po pomiarze K6. Bez decyzji K2 pozostaje niespełnione. Skrypt `.github/scripts/ci-cargo-cache-prune.sh` nadal nie jest wywoływany przez żaden workflow; zachować czy usunąć — decyzja właściciela, nie zmieniono.
- K7 (przebieg CI po pushu): NIE WYKONANO, nie blokuje wg dispatchu. Pomiar K6 wymaga tych przebiegów.
- Konflikt trailera: dispatch każe `Co-Authored-By: Claude <noreply@anthropic.com>`; instrukcja atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Commit ma linie z instrukcji sesji (zgodnie z D-4 z 20-obrona-r3); linia z dispatchu nie została dopisana.
- Uwagi nieblokujące z ustalenia 5 (stan po tej rundzie): (a) wznowienie partiali między przebiegami nadal niezweryfikowane (K3, do sprawdzenia na CI); (b) założenie o Keep-Downloaded-Packages nie dotyczy tej ścieżki, bo pliki idą do jawnego `Dir::Cache::Archives=$RUNNER_TEMP/apt-debs`, a nie do domyślnego katalogu apt; do sprawdzenia w pierwszym przebiegu CI; (c) `cargo-locked.yml` paths bez `tools/ci-cache-guard*.mjs` i `.github/scripts/*` — nie zmieniano (wyzwalacze poza zakresem, decyzja właściciela według komentarza); (d) patrz „Korekta danych dispatchu” niżej; (e) dopiski rund nie znalezione w `00-dispatch.md` — bez zmian.
RUNDY: 4/5
NASTĘPNY KROK: Evaluator R4 (weryfikacja ustaleń 1–4 w tym commicie, zapis `23-evaluator-r4.md`); decyzja właściciela dla ustalenia 5 (K2, wariant A lub B) przed domknięciem tematu; dopiero po Final Control i integracji orkiestratora READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

---

## Ustalenie 1 — teza „trzy najnowsze zielone przebiegi” (naprawione)

Kryterium wyboru wyjaśnione w komentarzu: trzy zielone joby `gpu3d` o najpóźniejszym `completed_at` do 02:13 UTC (commit aa63d81). Sprawdzone przez API:

| job | run | started_at | completed_at | job (min) | apt install (min) | tests (min) |
|---|---|---|---|---|---|---|
| 159091276696 | 51480397617 | 01:48:07 | 02:01:44 | 13,6 | 0,47 (28 s) | 12,4 |
| 159087181923 | 51479158940 | 01:35:20 | 01:52:23 | 17,1 | 0,38 (23 s) | 15,9 |
| 159079430812 | 51476819095 | 01:30:59 | 01:43:31 | 12,5 | 0,47 (28 s) | 11,3 |

Mediana joba 13,6 min (rozrzut 12,5–17,1), mediana apt 0,47 min (0,4–0,5), testy 11,3–15,9 min, job minus instalacja 12,1–16,7 min. Czwarty zielony job 159077957570 (run 51476380637, completed 01:41:34) został nazwany w komentarzu jako poza zbiorem. Stara teza (zbiór 159083450876 / 159077704075 / 159069206820 jako „trzy najnowsze”) usunięta; job 159083450876 zostaje jako osobny punkt danych (apt 13,4 min, 01:01:16–01:14:39). Zakres „apt do 4,8 min” i wyjątek z 159041785705 (anulowany po 29,6 min pobierania) zachowane. Liczby z dispatchu o `timeout` i czasie CPU nie były w tym komentarzu.

## Ustalenie 2 — plan pomiaru K6 dla apt (dodany)

Blok K6 nad krokiem `Restore apt package cache`: wartość bazowa (mediana joba 13,6 min, instalacja 0,47 min), metryki na przebieg (`steps.apt-cache.outputs.cache-hit`, `cache-matched-key`, czas instalacji i joba z API, liczba linii `Get:` w logu instalacji), dwa progi zgodne z K6 („co najmniej 25%” albo „usunięcie pobierania”) i reguła zatrzymania po 3 przebiegach z trafieniem exact. Plan jawnie mówi, że przy medianie instalacji ok. 3,5% joba próg 25% nie jest osiągalny samym cache apt; spełnia go tylko wariant „usunięcie pobierania”, który dotyczy ogona (job 159041785705). Plan nie jest wykonany (wymaga przebiegów po pushu, K7).

## Ustalenie 3 — polityka wypierania i suma (K1, udokumentowane)

Blok K1 nad krokiem restore: górna granica dla wpisów apt tej gałęzi-zestawu = 6 gałęzi (założenie) × (92 MB wpis exact + 3 × 92 MB partiali, założenie) = 2,21 GB < 7 GB (10 GB minus 30%). Limit 10 GB, wygasanie po 7 dniach i wypieranie LRU są oznaczone jako niezweryfikowane założenia do sprawdzenia na CI (bez dostępu do dokumentacji GitHub w tej sesji). Partiali workflow nie ogranicza (jeden na nieudany push, unikalny po `run_id`), niczego nie kasuje (`contents: read`, bez `actions: write`), a wypieranie daje pełne pobranie (K5), nie błąd.

## Ustalenie 4 — decyzja cargo dla tauri-gpu3d (K1, jawna)

Decyzja: cache cargo dla tego joba ODROCZONY do późniejszej iteracji. Zakres tej iteracji: apt-only; klucz cargo i wpis cargo nie istnieją, więc suma z ustalenia 3 ma 0 MB z cargo. Jedyna znana liczba to górna granica 389 MB na zestaw z civ-desktop w `rust-lint.yml` (nie zmierzona dla tego joba); przy włączeniu sumę trzeba przeliczyć. Zdanie o „cargo build 4–6 min / testy 5–8,5 min” usunięto, bo nie miało numeru joba; brak claimu o zysku cargo.

## Ustalenie 5 — DO DECYZJI CZŁOWIEKA (nie rozstrzygane)

Temat zakłada cache cargo (K2), w aa63d81 go nie ma (wariant B). Operator nie zamyka K2. Właściciel wybiera: (A) apt-only z odroczeniem K2 i cargo-K1 (stan commita spełnia K1 dla apt i K5, K3 bez zmian), albo (B) powrót do cache cargo po pomiarze K6 (wtedy S4 z raportu 20 daje 6,88 GB przy limicie 7 GB, zapas 1,8%, do rozważenia). Martwy skrypt `ci-cargo-cache-prune.sh`: zachować na przyszły temat czy usunąć — decyzja właściciela.

## Korekta danych dispatchu (nie zmieniano pliku dispatchu)

Wyzwalacz w `00-dispatch.md` podaje run 51445199290 jako przekroczony limit 30 min. Według API: run 51445199290 ma job 159019445246, który trwał 23:01:15–23:01:38 (23 s, anulowany). Przekroczenie dotyczy joba 159041785705 (run 51465650488, 23:40:42–00:10:57, ok. 30,2 min, anulowany; apt 23:41:21–00:10:55 = 29,6 min). Zgodne z uwagą (d) Final Control.

## Pliki przeczytane w tej rundzie

- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/00-dispatch.md` (z gałęzi `claude-wip/d5-ci-cache`), `20-obrona-r3.md` (K1, D-2, D-4), `18-operator-r3.md` (bramki).
- `.github/workflows/tauri-gpu3d.yml` (całość), `.github/workflows/rust-lint.yml` linie 180–200 (wzorzec planu K6), `tools/ci-cache-guard.mjs` linie 1–30.
- Dane CI: jobs 159091276696, 159087181923, 159079430812, 159077957570, 159083450876, 159077704075, 159069206820, 159041785705, 159019445246; runs 51480397617 … 51445199290 (lista runów `tauri-gpu3d.yml`).

## Pliki zmienione

- `.github/workflows/tauri-gpu3d.yml`: komentarze w bloku czasów CI (linie 25–36), bloki K1 i K6 nad krokiem `Restore apt package cache`. Kroki, klucze, `timeout-minutes`, `permissions`, `paths` bez zmian.
