# 13 Final Control r1 — R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101
GOAL: odczyt najnowszych przebiegów CI na rust-port-wip/civ3-claude-20261220 (poz. 195 z 192 i 193), tylko odczyt, bez rerunów.
ZMIANY/COMMIT: brak zmian kodu i brak commita w tej rundzie. Zapis tylko tego raportu w katalogu runu (worktree wt-cipp, niezacommitowany). Baza: 447c24d9e4; HEAD przeglądu: afc8b565b2; merge-base = 447c24d9e4. Zakres poza `dyspozycje/`: 0 plików (allowlista OK).
DEPLOY/PUSH: NIE WYKONANO

## Wynik

FAIL, defenseNeeded=true. Raport Operatora ma fałszywą lub nieaktualną tezę (zarzut 1) i brakujące elementy wymagane dispatchem (blokada CPU user, wynik bramki z poprawnym zakresem, artefakt 53110145028, źródło liczby 18). Po poprawkach zarzuty 2, 4, 5, 6, 7 dają się domknąć bez zmiany kodu. Zarzut 3 jest oddalony.

Uwaga proceduralna: w trakcie sprawdzania wykonałem grep rekurencyjny po katalogu `dyspozycje/`, który zwrócił kilka linii z plików raportów (Operator i Obrona). Nie czytałem ich celowo i nie opierałem na nich żadnego werdyktu. Wszystkie tezy poniżej zweryfikowane z API GitHub, logów joba, plików repo i uruchomień narzędzi.

## Werdykty per zarzut (brak odpowiedzi = PRZYJMUJĘ, §3c pkt 2)

1. NAPRAW. Zarzut poprawny, ale stan się zmienił. `gh api .../actions/runs/53115025322` zwraca status completed, conclusion success, head_sha d78dcdea9c, start 08:46:24Z, koniec 08:50:02Z. Jest to najnowszy zakończony przebieg Tools tests. Poprzedni to 53114918526 (447c24d9e4, success, 08:45:22→08:49:17). Wpis 53113713700 (a00ca45d43) jest starszy. Wpis „w toku” jest nieaktualny.
2. NAPRAW (częściowo). Liczba 45 potwierdzona logiem: job 164462053192 (Code language, run 53110145028) ma 45 linii `##[error]` (44 pozycje lintu + linia „Process completed with exit code 1”). API annotations dla check-run 164462053192 zwraca 12 pozycji: 10 błędów i 2 ostrzeżenia (`dom-harness-run-helpers.test.mjs:55`, `p6_k5loop_wiring_a_pin.rs:495`; w API pole level jest null, rozróżnienie po treści „Ostrzeżenie, nie blokuje”). Wpisów `approved-text.mjs`, `pin-label.mjs`, `run.mjs` NIE usuwać: są w logu jako `##[error]` (approved-text.mjs:1,3,4,5,6,8,9,10,11,15,27; pin-label.mjs:3,5; run.mjs:173,174,175,176,756). Poprawka: podać 44 pozycje „z logu” oraz „API: 12 annotations”.
3. ODDAL. Bramka `tools/i18n/check-new-code-en.mjs --base d1437bfdc9^ --head d1437bfdc9` zgłasza dokładnie: `siege_tactics_pathstep.rs:40: "zmien"`. Linia 40 zawiera „zmienia”, czyli tokenem jest `zmien`. Słowo „wiec” (`/// wiec wybor hasza…`) nie jest zgłaszane przez bramkę. Cytat „zmien” jest zgodny z wynikiem bramki. Zmiana na „wiec” byłaby błędna. Dopuszczalne doprecyzowanie: „zmien (w „zmienia”)”.
4. NAPRAW. Wynik jest prawdziwy: `node tools/i18n/check-new-code-en.mjs --base 447c24d9e4 --head HEAD` → `0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked`, exit 0 (sprawdzone osobno, bez pipe). Zakres jest pusty, bo różnica 447c24d9e4..HEAD to wyłącznie pliki dyspozycji. Wynik ten NIE dotyczy czerwieni 53110145028 (commity z kodem są przed 447c24d9e4; linie nadal są w HEAD, np. `p6_k5loop_wiring_a_pin.rs:484`). Należy wpisać wynik z zaznaczeniem zakresu.
5. NAPRAW. Artefakt `test-logs-new-code-en-53110145028-1` istnieje wg API (8883 B, expired=false). Zawartość niezweryfikowana: pobranie z `productionresultssa14.blob.core.windows.net` zablokowane przez proxy (HTTP 403). Dopisać z adnotacją „zawartość niezweryfikowana”.
6. NAPRAW. Brak czasu CPU (user) potwierdzony: API runów/jobów nie udostępnia go, a logi jobów linux-slow i windows-slow nie zawierają linii czasu `user/real/sys`. Dispatch wymaga tego pomiaru, więc to blokada; wpisać do sekcji BLOKADY.
7. NAPRAW. Sprawdzenie źródła: `gra/data/e-start-params.json@07d2fbd72` nie zawiera liczby miast dla Malenki/ziemia/77 sumer (blok Malenki, linie 11–30, bez liczby 18). Liczba 18 pochodzi z `rust-port/engine/tests/p6_d4_start_city_names_vectors/web-start-city-names.json:5` (przypadek size Malenki, typ ziemia, seed 77, civ sumer; tablica `cities` ma 18 wpisów). Wektor wygenerowany przez `gen_d4_start_city_names_vectors.mjs` z uruchamianego kodu webu (pin 07d2fbd72, nagłówek generatora). Strona silnika: left = 15, right = 18 (log joba 164438776228 i 164438776235, linia asercji `p6_d4_start_city_names.rs:293`). Poprawka: źródło wskazać na plik fixture:5 i generator, nie na e-start-params.json.

## Pomiary K1 (dispatch): najnowsze zakończone przebiegi na afc8b565b2 (stan z API)

Czasy UTC (start → update). Czerwień z przyczyną i właścicielem podano dla każdej.

| workflow | run | SHA | wynik | czas | czerwień: przyczyna / właściciel |
|---|---|---|---|---|---|
| Tools tests | 53115025322 | d78dcdea9c | success | 08:46:24→08:50:02 | — |
| Bridge contract | 53110145352 | 8566ec3cb2 | success | 07:59:56→08:19:32 | — |
| Code language (blocking) | 53110145028 | 8566ec3cb2 | FAILURE | 07:59:56→08:02:29 | lint języka, job 164462053192 (log: 44 błędy `##[error]`, pliki w zarzucie 2). Właściciel: D5 (bramka) i działy plików: engine/tests p6_k5loop (D5-143), siege (D5-143), src-tauri/frontend-v2/tools (harness). Kod w HEAD nadal zawiera te napisy. |
| Frontend v2 | 53110145128 | 8566ec3cb2 | success | 07:59:56→08:17:51 | — |
| MSRV 1.88 | 53110145074 | 8566ec3cb2 | success | 07:59:56→08:03:27 | — |
| Rust engine (Linux+Windows parity) | 53102623723 | 7e0ef22df2 | FAILURE | 06:46:51→07:53:21 | joby „Slow engine targets” Linux (164438776228, 06:48:52→07:05:23) i Windows (164438776235, 06:49:02→07:13:25): test `p6_d4_start_city_names::session_start_city_names_match_web`, `rust-port/engine/tests/p6_d4_start_city_names.rs:293`, „Malenki/ziemia/77 sumer: start cities differ from web”, left 15 vs right 18. Właściciel: D4 (nazwy miast klastra), nie D5. Run 53110145066 (8566ec3cb2) był in_progress i nie został policzony jako ostatni zakończony. |
| Rust lint | 53110145051 | 8566ec3cb2 | success | →08:09:16 | — |
| Rust renderer | 53110145037 | 8566ec3cb2 | success | →08:32:07 | — |
| Tauri Windows cargo check | 53110145046 | 8566ec3cb2 | success | →08:04:54 | — |
| Tauri gpu3d tests | 53110145036 | 8566ec3cb2 | success | →08:21:17 | — |
| actionlint | 53102623788 | 7e0ef22df2 | success | →06:47:45 | — |
| Cargo --locked guard | 53102623774 | 7e0ef22df2 | success | →06:47:57 | — |
| Dependency audit (report only) | 53087580371 | d83920904f | success | →04:23:09 | — |

Nie zmierzono (powód): przebiegi pod starymi nazwami sprzed 2026-12-31, np. `.github/workflows/rust-renderer.yml` 51209878996 (failure, 2026-12-23), `.github/workflows/z1-native-tauri.yml` 46946654350 (failure, 2026-12-02), `Tauri Windows x64` 51320144112 (success), `Code language (warn mode)` 51687730515 (success), DIAG 51492850613 i 51414002553 (success). Nie wiadomo, czy nazwy te są nadal aktywne. Czerwień 51209878996 wymaga ustalenia, czy plik workflow nadal istnieje. Decyzja: DO DECYZJI CZŁOWIEKA (czy stare nazwy mają być liczone).

Zarzut zgodności: kryterium K1 jest spełnione dla bieżących nazw workflow; starsze przebiegi są niezmierzone (jak wyżej).

## K2

- Poz. 192 (czy czerwony job zapisał artefakt z logami, także Windows):
  - Code language 53110145028: artefakt `test-logs-new-code-en-53110145028-1` (8883 B, nie wygasł) istnieje wg API. Zawartość: niezweryfikowana (blokada proxy).
  - Rust engine 53102623723: `test-logs-linux-slow-53102623723-1` (5084 B) i `test-logs-windows-slow-53102623723-1` (5110 B), oba nie wygasły, w API. Zawartość: niezweryfikowana (ta sama blokada). Log tekstowy joba jest dostępny przez API i zawiera panikę testu. Windows ma artefakt.
  - Wynik: istnienie potwierdzone; zawartość nie.
- Poz. 193 (czasy linux-slow / windows-slow): Linux 16 min 31 s wall (suita 541,25 s), Windows 24 min 23 s wall (suita 735,20 s). Czas CPU (user): NIEZMIERZONY (brak w API i logach). Blokada, patrz zarzut 6.

## K3

Poprawka czerwieni Code language wymaga zmian napisów i komentarzy w plikach poza allowlistą (`rust-port/engine/**`, `src-tauri/frontend-v2/tools/**`). Allowlista to `.github/**`, `tools/**`, katalog runu. Nie wykonano. Decyzja: DO DECYZJI CZŁOWIEKA (rozszerzenie allowlisty albo jawny wyjątek „dopuszczenie z powodem”). Poprawka testu `p6_d4_start_city_names` (źródło liczby miast) też poza allowlistą, właściciel D4.

## Tabela kryteriów końca (K1, K2, K3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 wynik, SHA, czas najnowszych zakończonych przebiegów | `gh api repos/maciejsieracki/The-Game/actions/runs --paginate` + filtr `status=completed` po nazwie; tabela wyżej | spełnione dla bieżących nazw; starsze nazwy niezmierzone |
| K1 czerwienie z przyczyną i właścicielem | logi jobów 164462053192 i 164438776228/164438776235 | spełnione dla 2 czerwieni |
| K2 192: artefakt z logami, także Windows | `gh api .../runs/<id>/artifacts` | częściowo: istnienie tak, zawartość nie (blokada proxy) |
| K2 193: czasy linux-slow / windows-slow | `gh api .../runs/53102623723/jobs` (started_at, completed_at) | czasy wall spełnione; CPU user niezmierzone |
| K3 poprawka czerwieni, zmiany w allowliście z testem | brak zmian w tej rundzie | niespełnione (poza allowlistą, DO DECYZJI) |

Niezmierzalne: czas CPU (user) z CI (brak źródła w API i logach). Zawartość artefaktów 53110145028, 53102623723 (blob storage zablokowany proxy 403).

## Bramki (tej rundy)

- `node tools/i18n/check-new-code-en.mjs --base 447c24d9e4 --head HEAD` → 0 trafień, 0 in-scope lines, exit 0 (zakres pusty, patrz zarzut 4).
- Nie uruchamiano cargo ani `npm`. Worktree FC usunięty. Brak rerunów CI, brak push, PR, merge.

## BLOKADY

- Czas CPU (user) z CI nie jest dostępny (API i logi), dispatch tego wymaga.
- Zawartość artefaktów niedostępna (blob storage, proxy 403).
- K3 poza allowlistą.

## RUNDY

1/10. Werdykt: FAIL, po poprawkach z zarzutów 1, 2, 4, 5, 6, 7 kolejna runda (Operator).

## NASTĘPNY KROK

Operator poprawia raport wg NAPRAW (zarzuty 1, 2, 4, 5, 6, 7) i nie zmienia zarzutu 3. Ewaluator i Final Control ponownie mierzą te same pozycje na tym samym ID. Decyzje DO DECYZJI CZŁOWIEKA: allowlista dla K3, stare nazwy workflow.

DEPLOY/PUSH: NIE WYKONANO
