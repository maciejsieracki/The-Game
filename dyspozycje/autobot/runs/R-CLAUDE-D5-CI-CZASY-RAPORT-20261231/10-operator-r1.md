STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-CZASY-RAPORT-20261231
GOAL: Raport czasów jobów CI i czekania w kolejce (48 h), z propozycjami zrównoleglenia lub ograniczenia. Bez zmian w workflow.
ZMIANY/COMMIT: allowlista = katalog runu. Dodany tylko ten plik raportu. Zmian w `gra/`, workflow, `.github/` ani kodzie brak. Commit tematu na gałęzi claude-wip/d5-ci-czasy (SHA nie jest podany w treści, bo ten plik jest częścią tego commita; bieżący SHA: `git log -1 claude-wip/d5-ci-czasy`).
TESTY: K1–K2 z `gh api` (tylko odczyt), skrypt w scratchpadzie (`/tmp/claude-0/s/978716030049/scratchpad/ci-czasy/analyze.py`), dane surowe w tym samym katalogu (`runs48h.tsv`, `runs_sha.tsv`, `jobs48h.tsv`). K4: `git diff --check` (wynik w sekcji poniżej). Cargo i npm nie były potrzebne, katalog `.target` nie powstał.
BLOKADY: (1) endpoint `actions/runners` zwraca 403 z proxy, więc nie podano liczby runnerów. (2) Pomiar PO nie przeliczył statystyk od nowa: nie było zmian w workflow, a zbiór danych jest zamrożony na chwilę PRZED. Zrobiono tylko kontrolę stanu (sekcja PO). (3) 101 z 2414 jobów nie miało jeszcze conclusion w chwili pobrania (in-progress), wykluczono je ze statystyk czasu trwania.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator sprawdza liczby na próbie (K1, K2) i uzasadnienia propozycji (K3). Decyzje z sekcji "Propozycje" wymagają właściciela.
DEPLOY/PUSH: NIE WYKONANO

---

# Raport CI: czasy jobów i kolejka (2026-12-29 02:15 UTC – 2026-12-31 02:15 UTC)

## Metoda i próba

- Źródło: `gh api repos/maciejsieracki/The-Game/actions/runs` (filtr `created>=`), potem `actions/runs/{id}/jobs` dla każdego przebiegu. Tylko odczyt.
- Próba: **954 przebiegi**, **2414 jobów**. Przebiegi miały 12 z 13 plików workflow w `.github/workflows/`. Pominięty: `tauri-windows.yml` (nazwa „Tauri Windows x64”, wyzwalacze push i workflow_dispatch), który w oknie 48 h nie miał żadnego przebiegu, więc nie występuje w tabelach. Sprawdzono w `runs48h.tsv` (kolumna nazwy workflow: 12 unikalnych nazw, suma 954).
- Czas trwania joba = `completed_at − started_at`. Czas w kolejce = `started_at − created_at` (job). Czas przebiegu = `updated_at − run_started_at` (tylko zakończone).
- Minuty wall = suma czasów trwania jobów. Billing: Windows liczony x2 (założenie standardowego mnożnika, do potwierdzenia przez właściciela).
- Liczebność jest podana przy każdej liczbie. Czas w kolejce nie jest czasem trwania i jest raportowany osobno.

Polecenia pobrania (skrót):
```
gh api --paginate repos/maciejsieracki/The-Game/actions/runs -f created=">=<SINCE>" -f per_page=100
gh api --paginate repos/maciejsieracki/The-Game/actions/runs/<ID>/jobs?per_page=100   # xargs -P 8
python3 analyze.py   # statystyki, mediany, p90, max, kolejka wg godziny
```

## K1: runy per workflow (48 h, mediana/max czasu przebiegu w min)

Kolumny sukces / failure / cancelled liczą tylko zakończone runy (status `completed`). Różnica do kolumny „runy” to runy w toku, w kolejce lub `pending` w chwili pobrania. Przykład: Tools tests 129 − (92 + 0 + 31) = 6 = 5 queued + 1 pending. Łącznie: 954 − 913 completed = 41 = 29 queued + 11 in_progress + 1 pending.

| workflow | runy | sukces | failure | cancelled | mediana | max |
|---|---|---|---|---|---|---|
| Tools tests | 129 | 92 | 0 | 31 | 2.0 | 40.8 |
| Code language | 88 | 84 | 2 | 0 | 3.0 | 39.6 |
| Tauri gpu3d tests | 82 | 71 | 4 | 4 | 19.7 | 61.4 |
| Frontend v2 | 81 | 57 | 18 | 3 | 11.4 | 51.2 |
| MSRV 1.88 | 81 | 72 | 0 | 5 | 7.6 | 79.2 |
| Rust lint | 81 | 68 | 0 | 6 | 16.2 | 101.4 |
| Bridge contract | 79 | 63 | 11 | 2 | 14.3 | 60.0 |
| Tauri Windows cargo check | 71 | 68 | 0 | 2 | 5.7 | 42.6 |
| Rust renderer | 68 | 40 | 21 | 2 | 20.8 | 84.0 |
| actionlint | 65 | 63 | 0 | 1 | 2.0 | 57.5 |
| Cargo --locked guard | 65 | 64 | 0 | 1 | 2.1 | 38.4 |
| Rust engine | 64 | 50 | 3 | 5 | 63.1 | 99.3 |

Uwaga: 18 failure w Frontend v2, 21 w Rust renderer i 11 w Bridge contract. To nie jest sprawa czasu, ale zwiększa liczbę ponownych uruchomień i obciążenie kolejki. Nie analizowano przyczyn.

## K1: joby (czas trwania i kolejka, min)

| workflow | joby | dur mediana | dur p90 | dur max | kolejka mediana | kolejka p90 | kolejka max | minuty wall |
|---|---|---|---|---|---|---|---|---|
| Rust engine | 256 | 1.1* | 63.2 | 75.5 | 2.1 | 25.9 | 64.2 | **5964** |
| Rust renderer | 272 | 13.0 | 18.2 | 28.1 | 2.5 | 33.0 | 72.2 | 2793 |
| Rust lint | 567 | 1.2 | 9.7 | 46.2 | 2.9 | 32.7 | 95.5 | 1654 |
| MSRV 1.88 | 567 | 1.1 | 3.2 | 52.1 | 2.8 | 39.9 | 78.2 | 1039 |
| Tauri gpu3d tests | 99 | 16.1 | 19.9 | 27.5 | 0.9 | 17.9 | 60.5 | 1329 |
| Bridge contract | 79 | 12.0 | 15.1 | 17.1 | 0.3 | 14.9 | 62.2 | 846 |
| Frontend v2 | 81 | 9.6 | 12.9 | 15.8 | 1.1 | 16.7 | 43.2 | 750 |
| Tauri Windows cargo check | 142 | 0.9 | 4.8 | 5.6 | 1.2 | 11.3 | 41.9 | 339 |
| Tools tests | 133 | 1.1 | 1.7 | 21.7 | 0.3 | 6.7 | 39.6 | 208 |
| Code language | 88 | 2.4 | 2.7 | 4.6 | 0.5 | 19.5 | 37.2 | 199 |
| actionlint | 65 | 0.8 | 0.9 | 1.0 | 1.2 | 17.1 | 56.7 | 48 |
| Cargo --locked guard | 65 | 0.9 | 1.1 | 1.7 | 1.3 | 8.3 | 37.4 | 58 |

\* Mediana w "Rust engine" jest zaniżona przez joby bramkowe, które kończą się po ok. 1 min. Miarodajne są p90 i max oraz tabela per job poniżej.

Per job (najdroższe, 48 h, n = joby z czasem):

| job | n | mediana | p90 | max | suma min |
|---|---|---|---|---|---|
| Native Windows parity, tests, clippy and benchmarks (Rust engine) | 58 | 56.2 | 70.6 | 75.5 | 3324 |
| Public parity, tests, clippy and benchmarks (Rust engine) | 58 | 44.2 | 54.0 | 56.5 | 2544 |
| gpu3d tests on lavapipe (serial, no skip) | 79 | 16.8 | 19.7 | 21.4 | 1274 |
| Web vs Rust screenshot comparison (lavapipe + Chromium) | 64 | 15.7 | 20.6 | 28.1 | 1013 |
| Format, clippy and tests (no GPU) | 65 | 13.5 | 18.2 | 18.9 | 923 |
| bridge contract (handler list, engine test, Tauri shell probe) | 76 | 12.0 | 15.1 | 17.1 | 846 |
| civ-client tests (cargo test --all-targets) | 76 | 11.8 | 14.4 | 15.6 | 845 |
| Typecheck i harness:mapa-duza | 78 | 9.6 | 12.9 | 15.8 | 750 |
| MSRV 1.88 build and tests (feature gpu) | 53 | 14.3 | 17.9 | 19.1 | 741 |

## K2: minuty per system i kolejka ogólnie

- Minuty wall (joby zakończone): **Linux 11 608 min**, **Windows 3 619 min**. Po wadze x2 dla Windows: Linux 11 608, Windows 7 238 (razem 18 846 jednostek billing).
- Rust engine to ok. 39% minut wall w próbie (5964 z 15227). Sam Windows parity to 3324 min wall (ok. 22% minut wall, a po wadze x2 ok. 35% jednostek billing: 6648 z 18846).
- Joby ogółem: n = 2414. Kolejka: mediana 1.9 min, p90 25.3 min, max 95.5 min. **513 jobów (21%) czekało >10 min, 197 (8%) >30 min.**
- Kolejka wg godziny startu (UTC):
  - 12-30 14:00: mediana **20.6** min, max **95.5** min, n = 339 (szczyt).
  - 12-30 15:00: mediana 24.1 min, max 46.1 min, n = 50.
  - 12-31 01:00: mediana 7.8 min, max 66.4 min, n = 217 (to okno ok. 01:56 z rejestru D5 poz. 115).
  - Pozostałe godziny: mediana 0.0–4.6 min.
- Wniosek: wąskie gardło jest w pulach runnerów w dwóch pikach dziennych, a nie w stałym czasie. Kolejka ma kształt skokowy.

### Gałęzie -fc i podwójne uruchomienia

- Przebiegów na gałęziach `*-fc`: **748 z 954 (78%)**.
- Commitów w próbie: 172. Commit na >1 gałęzi: **0** (ten sam sha nie biegnie na `-fc` i na gałęzi bazowej).
- Ten sam sha i ten sam workflow więcej niż raz: **3 przypadki** (wszystkie w Tauri gpu3d). Przy pushach nie widać systemowego podwójnego uruchamiania.
- Hipoteza podwójnego uruchomienia przez PR jest **NIESPRAWDZONA**. Próba nie zawiera ani jednego zdarzenia `pull_request` (951 `push`, 3 `workflow_dispatch`), więc podwójne uruchomienie przez PR nie było mierzalne. Nie wiadomo, czy na gałęziach `-fc` istnieją PR-y, bo nie sprawdzono tego w API PR. Workflow mają wyzwalacz `pull_request` i `push` z filtrem ścieżek, więc takie uruchomienie jest możliwe, ale nie zmierzone.
- Wniosek: dla pushów nie ma dowodu na podwójne uruchamianie tego samego commita w oknie 48 h. Dla PR wniosek jest nierozstrzygnięty. Głównym obciążeniem są pushe na gałęziach `-fc`, już filtrowane ścieżkami.

### Anulowania (concurrency)

- 13 z 13 workflow ma blok `concurrency`. 12 ma literalnie `cancel-in-progress: true`. `code-language.yml` ma warunek `${{ github.event_name == 'pull_request' }}`, czyli true dla PR i false dla push. To celowe i nie jest brakiem.
- Anulowane przebiegi: Tools tests 31, Rust lint 6, MSRV 5, Rust engine 5, Tauri gpu3d 4. Anulowania oszczędzają minuty przy nadpisanych pushach.

## K3: propozycje (bez zmian workflow w tym temacie)

Każda propozycja ma szacunek i ryzyko. Szacunki są oznaczone jako szacunek, nie pomiar. Propozycje wymagające wzrostu kosztu minut są decyzją właściciela.

1. **Rozbicie Rust engine (Native Windows i Public parity) na shardy.** Joby trwają ok. 44–56 min (p90 do 71 min). Podział testów na 2–3 shardy mógłby skrócić czas joba do ok. 20–25 min (szacunek). Koszt: więcej minut, bo każdy shard dokłada narzut kompilacji (szacunek +15–30% minut tych jobów). Ryzyko: pokrycie testów musi być zachowane. Decyzja właściciela (koszt minut).
2. **Zawężenie Windows parity do zmian w engine/i18n/client.** Obecnie job Windows (3324 min wall) biegnie przy każdej zmianie ścieżki. Warunek na pełny wariant tylko dla PR do wip zmniejszyłby minuty, ale opóźnia wykrycie błędów Windows. Ryzyko wysokie dla parity. Decyzja właściciela.
3. **Pula runnerów na piki 14:00 i 01:00 UTC.** Kolejka mediana 20–24 min w pikach. Rozwiązania: więcej runnerów albo większe runnery, albo przesunięcie ciężkich workflow (Rust engine, gpu3d) poza piki. To decyzja właściciela (koszt i konfiguracja poza repo). Pomiar runnerów nie był możliwy (403).
4. **Przeniesienie gpu3d i Web vs Rust compare na drugi plan (np. nightly albo po scaleniu).** gpu3d to 1329 min wall, a compare to 1013 min. Ryzyko: regresje wizualne wychodzą później. Decyzja właściciela.

Czego nie proponuję: zmian w triggerach `-fc` (hipoteza podwójnego uruchomienia przez PR jest niesprawdzona w próbie bez zdarzeń `pull_request`) i zmian w Tools tests (mediana 1.1 min, koszt pomijalny).

## PO (pomiar kontrolny)

- Nie wprowadzono zmian w workflow, więc pomiar PO nie zmienia statystyk. Kontrola stanu o 02:18 UTC: przebiegów w oknie 48 h 955 (+1 od pomiaru PRZED), w kolejce 28, w trakcie 12.
- Endpoint runnerów zwraca 403 (proxy). Liczby runnerów nie podano.

## K4

- Zmieniono tylko plik raportu w katalogu runu. `git diff --check`: czysto (rc=0).
- Commit: commit tematu na gałęzi claude-wip/d5-ci-czasy (bieżący SHA: `git log -1 claude-wip/d5-ci-czasy`; SHA nie jest wpisany w treść, bo plik jest jego częścią). Nie pushowano, nie tworzono PR, nie mergowano, nie uruchamiano ani nie anulowano przebiegów.
