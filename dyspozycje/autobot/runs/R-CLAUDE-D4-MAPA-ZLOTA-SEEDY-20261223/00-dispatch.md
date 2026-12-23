TEMAT: R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator map pod 3D)

## WYZWALACZ
Decyzja właściciela 2026-12-23: dział D4, co najmniej 3 tematy naraz; zwolnione miejsce po R-CLAUDE-D4-STAN-MAPGEN-20261223 (FC PASS-WITH-NOTES). Pozycja 14 sekcji D4 w ZADANIA-DZIALOW.md. Wzięta przed 7-10 i 13, bo tamte zmieniają te same pliki co trwająca pozycja 6.

## KONTEKST
Web (pin 07d2fbd72): gra/src/map/generator.ts (generateMap, ROZMIAR_DIMS), genOpts budowane w gra/src/main.ts doStartGame. Port: rust-port/engine/src/domain/mapgen/generate.rs. Istniejący p6_m18_b_generate porównuje pełne mapy bez genOpts: 2 seedy x 4 typy na 76x52 i 1 seed na 168x120. Według STAN-MAPGEN brakuje 5 seedów x 3 rozmiarów, rozmiaru 108x74 i jakichkolwiek genOpts kreatora.

## GOAL
Test złotych map dowodzi, że dla 5 seedów i 3 rozmiarów (76x52, 108x74, 168x120) hash pełnej mapy z generatora portu jest równy hashowi mapy z webu przy tych samych genOpts.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. NOWY test tests/p6_d4_golden_maps.rs: 15 przypadków (5 seedów x 3 rozmiary), hash portu = hash webu. Typy świata są rozłożone tak, że każdy z 4 występuje w każdym rozmiarze, a genOpts są takie, jakie doStartGame buduje przy ustawieniach domyślnych kreatora dla danej mapy (tabela w raporcie). Seedy inne niż w p6_m18_*.
2. Hash obejmuje dla każdego heksu: klucz, teren, nakładkę, rzekę i jej krawędzie, złoże, wioskę; oraz riverPaths z rodzajami, startPositions i liczbę wywołań losowości. Kanoniczna serializacja jest opisana w teście i w generatorze wektorów, identyczna po obu stronach. Osobne hashe składowych, żeby porażka wskazywała część mapy.
3. Generator wektorów .mjs jest w repo obok wektorów, podaje pin i uruchamia kod webu z pinu bez zmian; ponowne uruchomienie daje identyczny plik (sprawdza Evaluator co najmniej dla mapy każdego rozmiaru).
4. Test woła mapgen::generate::generate z jawnie podanymi opcjami, a nie session_gen_opts, które zmienia równoległa pozycja 6.
5. Nietautologiczność: mutacja jednej stałej generatora czerwieni test (cofnięta przez kopię pliku).
6. Czas: raport podaje czas każdego rozmiaru w profilu debug. Bez #[ignore]. Jeśli całość przekracza 3 minuty, podziel na osobne pliki testów według rozmiaru; jeśli i to nie wystarcza, opisz opcje z liczbami w raporcie, zamiast zmniejszać zbiór.
7. Rozbieżność z webem: ustal pierwszą różniącą się fazę i przyczynę. Naprawa w mapgen/** należy do tematu; złotego hasha nie wolno dopasowywać do portu.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_golden_maps*.rs, rust-port/engine/tests/p6_d4_golden_maps_vectors/**; rust-port/engine/src/domain/mapgen/** (tylko przy udowodnionej rozbieżności, z wyjątkiem params.rs i cluster_*.rs, które należą do równoległych tematów 6 i 11); dyspozycje/autobot/runs/R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223/**

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-mapa-zlota-seedy, gałąź claude-wip/d4-mapa-zlota-seedy, baza d1ec17fb252985ee9e65c195f303ae82cad752c9. Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Hash zapisany z portu nie jest dowodem parytetu. Wszystkie hashe pochodzą wyłącznie z uruchomionego kodu pinu. Złote skróty w playable_mapgen_d1b.rs są skrótami portu i nie mogą być źródłem.

## BRAMKI
CARGO_BUILD_JOBS=2. Nowy test oraz p6_m00_skeleton i p6_m18_a_generate; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Porażka istniejąca już na bazie: potwierdź na bazie i opisz, nie naprawiaj.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## RUNDA 2/5 — połączenie z pozycją 6 (kierownik działu D4 na polecenie orkiestratora, 2026-12-23)
Runda 1: Final Control PASS-WITH-NOTES, commit e42cc4a57, raporty 198771230. Pozycja 6 (GENOPTS-GENERATE) jest już na wip i zmienia ten sam fragment generatora. Runda zaczyna się od Obrony i obejmuje:
1. Scalenie commita 552b823b9d92d103be55ad707cffc6b2e64d33fe (wip z pozycją 6) do gałęzi tematu, zwykłym commitem scalającym, bez rebase i bez force. Znany konflikt: rust-port/engine/src/domain/mapgen/generate.rs przy obu wywołaniach sync_deleted. Rozwiązanie: wersja z pozycji 6, z warunkiem sync_deleted_deposits. Pliki deposits.rs i generate.rs mają być po scaleniu identyczne z 552b823b9d92d103be55ad707cffc6b2e64d33fe.
2. Zielone na połączonym drzewie: p6_d4_golden_maps, p6_d4_golden_maps_108x74, p6_d4_golden_maps_168x120, p6_d4_genopts_session, p6_m18_a_generate, p6_m18_b_generate, p6_m00_skeleton; cargo fmt --check, clippy --locked --all-targets -D warnings, git diff --check.
3. Wektory złotych map bez zmian wobec 198771230.
4. Allowlista rundy 2: pliki tematu z rundy 1 (testy, wektory, katalog runu). Diff wobec 552b823b9d92d103be55ad707cffc6b2e64d33fe ma zawierać wyłącznie je.
5. Nietautologiczność: wyłączenie warunku sync_deleted_deposits (false w generate) czerwieni 108x74 wyspy/4711 i kontynenty/314159; cofnięte przez kopię pliku.
Ciężkie testy po jednym, CARGO_BUILD_JOBS=2. Procesy zatrzymuj wyłącznie po własnym PID.
