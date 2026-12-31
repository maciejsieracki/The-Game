# 18 — Operator r3 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231
GOAL: Poz. 141 — komunikaty i błędy silnika widoczne dla gracza → klucze Fluent (Q76). Runda 3: naprawa zarzutów 1–4 Final Control r2 (17-final-control-r2.md), wyłącznie dokumentacja runu. Bez zmian kodu (rust-port/**, src-tauri/**, locales/**, gra/ nietknięte).
RUNDA: 3/10

## ZMIANY / COMMIT

Baza: `cb4f706d2acbcf7ffc38d8c3df7338dd68cd5e77` (HEAD gałęzi `claude-wip/d5-teksty` przed rundą 3). Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty`. Commit: patrz pole `commit` w StructuredOutput (SHA po `git commit`).

Zmienione / dodane pliki (tylko katalog runu, `git add` konkretnych plików, bez `git add -A`):
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/12-obrona-r1.md` (zarzut 2 i 3: kanał 4 i uwaga o „9"; zarzut 4: 98 i liczba kandydatów; zarzut 1: odesłanie do pliku kandydatów)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/10-operator-r1.md` (adnotacja korekty kanału 4, pkt 38)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/14-operator-r2.md` (sekcja „KOREKTA R3")
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/16-obrona-r2.md` (wiersz 21 tabeli K1: 644/662)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/18-k1-kandydaci-r3.tsv` (nowy: pełny wykaz kandydatów literałów, 714 pozycji)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/18-operator-r3.md` (ten raport)

Nieśledzone, nie dodawane (artefakty Evaluatora/Final Control r1–r2, poza zakresem tej rundy): `11-evaluator-r1.md`, `15-evaluator-r2.md`, `17-final-control-r2.md`.

## KOREKTY Z FINAL CONTROL r2 (pkt 1–4)

1. [K1, zarzut 1] CZĘŚCIOWO NAPRAWIONE, K1 NIEDOMKNIĘTE → BLOKADA 1.
   - Metoda (zapisana, odtwarzalna): skaner Python (`-I`) po `rust-port/engine/src`, pomija `data/` i `target`, maskuje komentarze `//`, wyciąga literały `"..."` także wieloliniowe (`re.S`), filtr: polskie znaki diakrytyczne (`ąćęłńóśźż` + wielkie) → 409 literałów (3 wieloliniowe). Drugi przebieg, dla literałów ASCII-only bez polskich znaków: heurystyka słów kluczowych (`brak`, `nie`, `nieznan*`, `dla`, `już`, `wymaga*`, `poza`, `zablokowan*` itd.) → 305 trafień, z czego część to komentarze w stringach lub teksty deweloperskie (fałszywe trafienia możliwe).
   - Wynik: 714 pozycji w `18-k1-kandydaci-r3.tsv` (kolumny: plik, linia start/koniec, wieloliniowy, źródło, tekst ucięty do 140 znaków, klasa, widoczność). Dla surowego grepu `rg`/`grep -P` po liniach: 410 linii (w tym komentarze), co odpowiada 409 literałom po maskowaniu komentarzy.
   - Klasa: wszystkie 714 oznaczono „nieklasyfikowane (r3)". Widoczność: wszystkie „nieustalone: konsument bridge→viewmodel→UI nie prześledzony", z wyjątkiem pozycji już ustalonych w r1/r2 (kanał 2 `general_quick_follow.rs` — martwy kod; kanał 3 `diplomacy.rs` — hak `previewNegotiation` nieprzypisany; kanał 1 — tylko klucz `mh-march-*`), które są opisane w `16-obrona-r2.md` i `14-operator-r2.md`, nie w TSV.
   - Czego NIE zrobiono: klasyfikacji [TEKST]/[DANE]/[DEV]/[ID] dla 714 pozycji i śledzenia widoczności per literał. To wymaga ręcznego przeglądu per pod-temat albo parsera AST (decyzja zakresu, BLOKADA 2).
   - Ustalenie metodologiczne: skaner po samych diakrytykach NIE łapie polskich tekstów ASCII-only, np. `Brak identyfikatora technologii` (`diplomacy.rs:2354`), `Brak klucza surowca` (`diplomacy.rs:2446`). Dlatego wykaz 5b (r1/r2) był niepełny również z tego powodu.
2. [Sprzeczność, zarzut 2] NAPRAWIONE w r2, potwierdzone w r3: w `12-obrona-r1.md:12` nie ma już słowa „Kompletne” (`grep -n Kompletn` po pliku: tylko cytaty w 15-, 16-, 17-evaluator/final-control). Linia brzmi: „K1 NIE domknięte … Listy plik:linia po kanałach (częściowe)”. Zgodne z pkt 1.
3. [Kanał 4, zarzut 3] NAPRAWIONE:
   - Zweryfikowane `grep`/`sed` w r3: `diplomacy.rs` — 63 linie z polskim literałem w cudzysłowie (skaner), brak modułu `cfg(test)` (`grep -n cfg(test)` pusty; `wc -l` = 4343). Zdanie „tylko 9 miejsc w diplomacy.rs” było fałszywe i jest usunięte.
   - `diplomacy_war_peace_profile.rs`: miejsca `reason:` w liniach 643 i 661; literały tekstowe w liniach 644 („za wcześnie na pokój …”) i 662 („AI czuje się silniejsze …”). Linia 55 (`ZDROWIE_AI_PARAM_KEY`) to klucz, nie tekst.
   - `okolica/manual.rs`: 0 polskich literałów w cudzysłowie (`grep -nP` z polskimi znakami: pusto); wartości `reason` to identyfikatory snake_case (`juz_obsadzone`, `brak_robotnika` itd.). Potwierdzone.
   - Adnotacje dopisane: `12-obrona-r1.md` (kanał 4 i uwaga o 9), `10-operator-r1.md` (pkt 38), `16-obrona-r2.md` (wiersz 21), `14-operator-r2.md` (sekcja KOREKTA R3).
   - Liczba „9” (miejsca `reason: Some(` z polskim tekstem) pozostaje poprawna w wąskiej metryce: 7 w `diplomacy.rs` (2354, 2370, 2383, 2409, 2446, 2454, 2468) + 2 w `diplomacy_war_peace_profile.rs`. Pozostałe 7 miejsc `reason:` w `diplomacy.rs` (2596, 2603, 2647, 2662, 4176, 4188, 4198) to enumy — potwierdzone.
4. [Nit, liczba 98, zarzut 4] NAPRAWIONE: w `12-obrona-r1.md`, sekcja 5b, napisano wprost, że 98 to surowe trafienia filtra słów kluczowych sprzed klasyfikacji, nie kandydaci i nie literały gracza. Kandydaci [TEKST] w sekcji 5b: 22 tagi surowo, 16 po czyszczeniu (zgodnie z `16-obrona-r2.md`). Pełny wykaz r3: 714 pozycji w TSV (pkt 1).

## TESTY

- Bramki kodu (cargo check/clippy/fmt 1.100.1, testy node, check-new-code-en): NIE dotyczą; zmian w `rust-port/**`, `src-tauri/**`, `locales/**` brak. Nie utworzono prywatnego `CARGO_TARGET_DIR`, nic do usunięcia.
- Pomiary (tylko odczyt): skaner Python na worktree (`scratchpad/k1/scan.py`, `scan2.py`, poza repo); `grep -nP`; `sed -n`; `wc -l`.
- `git diff --check`: wykonać przed commitem (wynik w sekcji poniżej po commicie).

## POMIAR PRZED/PO

Przed: 0 tekstów przeniesionych do kluczy Fluent; K1 niedomknięte. Po: 0 tekstów przeniesionych (runda dokumentacyjna); kandydatów w wykazie 714 (409 diakrytyki + 305 heurystyka ASCII), wszystkie „nieklasyfikowane”.

## BLOKADY

1. K1 NIEDOMKNIĘTE: 714 kandydatów literałów w `18-k1-kandydaci-r3.tsv` bez klasyfikacji [TEKST]/[DANE]/[DEV]/[ID] i bez dowodu widoczności dla gracza (poza pozycjami z r1/r2). Wymaga pracy per pod-temat 141a albo parsera AST. Decyzja zakresu orkiestratora (jak w `14-operator-r2.md` pkt 7 i `16-obrona-r2.md` BLOKADY 1–3).
2. Decyzja zakresu (bez zmian od r2): podział poz. 141 na 141a–d i rozszerzenie allowlisty o `src-tauri/src/gpu3d/` dla 141b (`hint.rs`, `map_click.rs`).
3. Dispatch `00-dispatch.md` nadal podaje „RUNDA: 1/10” i „BAZA: e8a3b6a290”. Korekta po stronie orkiestratora; Operator nie zmienia dispatchu.
4. F1/F2 z D5-43 (`armyListHud`, wykluczenia) nadal otwarte; poz. 141 ich nie zamyka.

## RUNDY

3/10 (limit nie wyczerpany).

## NASTĘPNY KROK

Evaluator r3 weryfikuje pkt 1–4 (w szczególności: metodę skanowania w pkt 1, liczby 63/644/662/0 w pkt 3 oraz TSV). Orkiestrator: decyzja o zakresie K1 (ręczna klasyfikacja per pod-temat czy parser AST) i o podziale 141a–d (BLOKADY 1–2). Bez zmian kodu do tej decyzji.

## DEPLOY/PUSH: NIE WYKONANO

Brak push, merge, PR, zmian w `gra/`, `WERSJE.md` i deployu. Commit tylko w worktree tematu (gałąź `claude-wip/d5-teksty`).
