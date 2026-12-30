# 19 — Evaluator, runda 3

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy.
OCENIANY COMMIT: ff8bec952de948805edb4fbc75f5aa73308ce2f3 (gałąź claude-wip/d5-teksty-3d). Baza dbfaf6865a01321d0d68dd3917aaf23a618ec077. Worktree oceny: detached HEAD ff8bec952d (usunięty po ocenie).
ZMIANY/COMMIT: Zakres diffu względem bazy = 9 plików, wyłącznie w katalogu runu R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230 (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, 16-obrona-r2.md, 18-operator-r3.md, SPIS.md, lexicon.txt, skan-teksty.py). Allowlista ZACHOWANA. Zero zmian w rust-port/, src-tauri/, gra/. `git diff --check` czysto.
TESTY:
- Ponowne uruchomienie skryptu (`python3 -I skan-teksty.py <katalog>` z rust-port/): renderer/src 179, client/src 1, engine/src 944; `--logi` engine 2 (playable.rs:2868, :2892). ZGODNE z raportem operatora.
- Tabela A 180 wierszy, tabela B 944 wierszy (= 1124). Każdy wiersz: plik:linia istnieje i zawiera literał (1124/1124, sprawdzenie luźne ±2 linie).
- Przeliczenie §Liczby z tabel: NIE TEKST GRY 139 (A 120, B 19); tekst 985 (A 60, B 925); NIEWIDOCZNE 126 (A 13, B 113); NIEROZSTRZYGNIĘTE 859 (A 47, B 812); widoczne potwierdzone 0; format 218 (A 6, B 212); locales tak 250 (A 24, B 226) / podciąg 35 / nie 482 / placeholder 218; web (gra/) tak 451 / nie 218 / nieustalony 316; testy tak 437 / nie 232 / nieustalony 316; dział D1 59, D2 1, D3 5, D4 27, D6 893. WSZYSTKIE ZGODNE z raportem.
- Losowe sprawdzenie 40 wierszy „locales = tak” względem locales/pl/*.ftl: klucz istnieje (0 błędów).
- Wszystkie 126 wierszy NIEWIDOCZNE OBECNIE: sprawdzone grep-em po pierwszym identyfikatorze poza komentarzami i definicją w rust-port/ (bez tests/). Jedyne trafienie: economy_city_terrain.rs:239, w module testowym (wiersz 172 poprawnie NIEWIDOCZNY). Klasyfikacja zgodna.
- Kontrola kompletności (K2): literały z co najmniej jedną spacją i polską funkcją słowną (nie/jest/wymaga/zbyt/brak/juz/...) w renderer/client/engine, poza testami, niewystępujące w SPIS: 47 trafień, z czego większość to teksty powodów i komunikatów, które mogą być widoczne w grze (patrz ustalenie 1); część to diagnostyka lub identyfikatory. Ponadto wartość „Wymaga technologii” potwierdzona w web: gra/src/main.ts:13648 (showHintMessage).
- Nie uruchamiano cargo ani npm (commit nie zmienia kodu). Nie uruchamiano natywnej aplikacji Tauri. Nie pushowano, nie tworzono PR, nie mergowano.

BLOKADY:
- Brak blokad technicznych. Ocena wymaga poprawki spisu (ustalenie 1).

RUNDY: 3/10
NASTĘPNY KROK: Obrona r3 (lub operator r4) rozszerza skan i uzupełnia SPIS o brakujące wiersze, potem Evaluator r4 powtarza kontrolę kompletności. Dopiero po tym Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [K2, ważne] Skan nie obejmuje polskich tekstów bez diakrytyków spoza leksykonu i listy pl_words, a K2 wprost wymaga objęcia takich tekstów. Operator przyznał to jako OGRANICZENIE, ale kryterium nie jest przez to spełnione: w SPIS brak wierszy dla widocznych komunikatów. Przykłady (plik:linia, treść, dowód):
   - engine/src/domain/diplomacy.rs:3841 `"Prawo wojskowe wymaga Respekt ≥ {}"` (uzasadnienie odrzucenia propozycji); web: gra/src/game/diplomacy-proposals.ts zawiera ten sam tekst.
   - engine/src/domain/diplomacy.rs:3438, 3488, 3592, 3634, 3668, 3723, 3832, 3865, 3875, 3898, 3906 (m.in. `"Relacja zbyt niska na pakt (wymagana ≥ {})"`, `"Zaufanie zbyt niskie"`, `"Ultimatum odrzucone — warunki zbyt surowe"`, `"Wasalizacja wymaga Respekt ≥ {}"`); web: gra/src/game/diplomacy-proposals.ts:1068-1070.
   - engine/src/domain/diplomacy_nap_trust.rs:156, 175, 195 (`"zablokowana — wymaga Zaufania {} (masz {})"`); engine/src/domain/diplomacy_locks.rs:105, 247 (`"przemarsz wojsk dozwolony"`).
   - engine/src/domain/playable.rs:3700 `"Wymaga technologii".to_owned()`; web: gra/src/main.ts:13648 `showHintMessage('Wymaga technologii', 2500)` (widoczne w grze); playable.rs:3660 `"ten las jest juz w wycince"`.
   - engine/src/domain/dto_bridge.rs:87, 89 (`"fotel {seat} nie ma heksu startu"`, `"fotel {seat} nie istnieje w sesji"`).
   - engine/src/domain/turn_war_inputs.rs:140 (`"war inputs: zly klucz pary '{k}'"`), :492; engine/src/domain/turn_war_dipl_steps.rs:726; engine/src/domain/render_frame.rs:215; engine/src/domain/civ_names.rs:261; engine/src/domain/map_view.rs:83; engine/src/domain/city_capture_apply.rs:470.
   - Do weryfikacji przez operatora (prawdopodobnie diagnostyka lub komentarze w literałach, nie ekran): engine/src/domain/siege_tactics_loop.rs:2429-2456 (`"ProdPathEnv: helpery ..."`), engine/src/domain/siege_transfer.rs:60, 98, 109, 115, 177, 199 (brak wierszy w SPIS).
   Oczekiwana poprawka: rozszerzyć skan (np. literał z co najmniej jedną spacją i polskim słowem funkcyjnym: nie, jest, są, wymaga, zbyt, brak, juz, dla, poza, przez, lub, oraz, istnieje, ma, moze, ...; liczba wyników 47 w poza-tabelowym przeglądzie to punkt startu), dopisać brakujące wiersze do tabeli B z klasyfikacją i kolumnami (widoczność 1-skok, locales, web, testy), przeliczyć §Liczby, §Metoda (usunąć zdanie, że kompletność jest ograniczona tylko do leksykonu, jeśli nie zostanie rozszerzona) i Korekty.
   Skutek: dział D6 dostaje niepełny spis; ponieważ część tekstów ma parytet w gra/, ich pominięcie zmieni testy i bajtowy parytet, których zmiana nie byłaby oznaczona (K3).

2. [nit, liczenie] Identyfikatory i klucze JSON liczone jako tekst gry. Przykład: engine/src/domain/economy_city_terrain.rs:172 `"Teren"` to klucz `row.get("Teren")` (wiersz oznaczony jako tekst STAŁY, NIEWIDOCZNY, z dopasowaniem do locales). Podobne literały `get("...")` mogą zawyżać 985. Oczekiwana poprawka: dodać regułę NIE TEKST GRY dla argumentów `.get("...")` / kluczy danych i przeliczyć §Liczby.

3. [nit, założenie] Reguła NIE TEKST GRY (1) obejmuje cały plik renderer/src/models/unit_core/routing.rs, w tym tabelę UNIT_MODEL_TABLE (routing.rs:707-800), której wpisy mają polskie nazwy (np. `"Hieros Lochos (Święty Zastęp)"`, `"Rydwan (woły)"`). Operator uzasadnił to porównaniem `as_str()` i `has()`, nie sprawdzeniem, że te nazwy nie trafiają na ekran. Oczekiwana poprawka: potwierdzić w kodzie (np. grep na użycie `UNIT_MODEL_TABLE` i `label` w warstwie widoku) albo oznaczyć te wiersze jako NIEROZSTRZYGNIĘTE zamiast NIE TEKST GRY.

## Rzeczy sprawdzone i zgodne z raportem operatora

- Allowlista: diff względem bazy tylko w katalogu runu.
- Ancestry: 68a17d1b, 9744e18b i 96159889 są przodkami ff8bec95 (HEAD gałęzi zgodny z raportem operatora, nie SHA z dispatchu).
- Trailer commita: `Co-Authored-By: Claude Haiku 5.5` oraz linia Claude-Session zgodne z konfiguracją atrybucji.
- Zasada K1 z dopisku dispatchu (1 skok, NIEROZSTRZYGNIĘTE nie liczone jako widoczne): zastosowana poprawnie, „widoczne potwierdzone 0”.
- Rozbieżność przydziału działów (D1/D2/D6 vs D3/D4/D6) i client→D2 wstępnie: oznaczone w SPIS, do potwierdzenia przez orkiestratora.
