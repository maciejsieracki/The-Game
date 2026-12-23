TEMAT: R-CLAUDE-D4-NAZWY-MIAST-KLASTER-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (przydział działu D4 od orkiestratora)

## WYZWALACZ
Decyzja właściciela 2026-12-23: dział D4, co najmniej 3 tematy naraz. Pozycja 24 sekcji D4 w ZADANIA-DZIALOW.md (kandydat K3 ze STAN-MAPGEN), po pozycji 11.

## KONTEKST
Web (pin 07d2fbd72): buildClusterSpawnPlan w gra/src/map/cluster-spawn.ts, ok. linii 408-430, trzyma jeden globalny zbiór usedNamesGlobal: najpierw nazwa stolicy gracza, potem kolejne sloty; funkcje nazw w gra/src/game/civ-names.ts i city-names-pool.ts. Port: rust-port/engine/src/domain/mapgen/cluster_compute.rs (ok. linii 1566-1570) trzyma zbiór per cywilizacja, a nazwy sesji nadaje potem StartCityNamePicker (domain/start_city_names.rs) z własnym zbiorem globalnym. Czy końcowe nazwy sesji są równe webowi: niezmierzone. To hipotezy z rozpoznania, każdą potwierdź w kodzie.

## GOAL
Nazwy miast startowych (stolica gracza, stolice obcych cywilizacji, miasta-państwa) w sesji portu są takie same jak w nowej grze webu dla tych samych map i ustawień, a dowodzi tego test na seedach.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Najpierw pomiar PRZED na co najmniej 6 seedach i 3 typach świata, z co najmniej jednym przypadkiem, w którym pule nazw dwóch obecnych cywilizacji się nakładają: port i web, slot po slocie. Raport podaje, na jakiej mapie i z jakimi opcjami.
2. NOWY test tests/p6_d4_start_city_names.rs porównuje z wektorami z uruchomionego webu: (a) nazwy z planu klastra (build_cluster_spawn_plan), (b) końcowe nazwy miast startowych sesji. W wektorach jest co najmniej jeden przypadek nakładania pul. Test najpierw sprawdza, że mapa i sloty są zgodne, żeby różnica mapy nie udawała różnicy nazw.
3. Różnica wykryta w (a) lub (b) jest naprawiona w tym temacie. Gdy pomiar nie wykaże różnicy w (b), kodu ścieżki sesji nie zmieniasz, a raport mówi to wprost.
4. Nietautologiczność: powrót do zbioru per cywilizacja czerwieni test na przypadku nakładania pul (mutacja cofnięta przez kopię pliku).
5. Sprawdzone na pinie, czy po planie klastra web zmienia jeszcze te nazwy przed pierwszą turą (main.ts, zakładanie miast), i czy port robi to samo. Rozjazd wymagający zmiany poza allowlistą opisz (plik:linia, oczekiwana zmiana) jako kandydata.
6. Zielone: nowy test, p6_m12_*, p6_1c_start_cluster, p6_d4_start_hex, p6_sesja_ai_a, p6_sesja_ai_b, playable_map_generation oraz istniejące testy nazw miast.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_start_city_names.rs, rust-port/engine/tests/p6_d4_start_city_names_vectors/**; tylko przy udowodnionej rozbieżności: rust-port/engine/src/domain/mapgen/cluster_compute.rs, rust-port/engine/src/domain/start_city_names.rs, rust-port/engine/src/domain/city_names.rs; dyspozycje/autobot/runs/R-CLAUDE-D4-NAZWY-MIAST-KLASTER-20261223/**
Pliku playable_map_gen.rs NIE zmieniasz (zmienia go równoległa pozycja 6).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory pochodzą wyłącznie z uruchomionego kodu pinu. Zgodność samego planu klastra nie dowodzi zgodności nazw w sesji. Test bez nakładających się pul nie odróżnia obu wariantów zbioru, więc nie wystarcza.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-nazwy-miast-klaster, gałąź claude-wip/d4-nazwy-miast-klaster, baza 9731ca97e019c2e51dcb422299144c88702207e6 (gałąź -fc pozycji 11). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich. Procesy zatrzymuj wyłącznie po własnym PID; żadnego pkill ani killall po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, ciężkie testy po jednym. Testy z kryterium 6; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Wzór generatora wektorów: rust-port/engine/tests/p6_d4_start_hex_vectors/gen_d4_start_hex_vectors.mjs (esbuild instaluj we własnym katalogu roboczym, nie w gra/). Znana różnica: na części seedów mapa portu ma inny relief niż web; dobierz seedy z identyczną mapą i wymień odrzucone. Porażka testu istniejąca już na bazie: potwierdź na bazie i opisz.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## RUNDA 2/5 — rozszerzenie allowlisty (kierownik działu D4, 2026-12-23)
Runda 1: BLOCK Operatora, commit kodu 34dd27207, raport b9791d71c. Powód: wektory p6_m12 pochodzą ze starszego webu, który miał zbiór nazw per cywilizacja (sprawdzone przez kierownika: `git show 23dd158e9:gra/src/map/cluster-spawn.ts`, linie 408-418), a pin 07d2fbd72 ma jeden zbiór globalny.
Do ALLOWLISTY dochodzi: rust-port/engine/tests/p6_m12_vectors/web-vectors.json, wyłącznie wartości `nazwa` w `cases.spawn[].result.slots[]`.
Dodatkowe kryteria:
7. Nowe nazwy pochodzą z uruchomionego kodu pinu. Raport zawiera niezależny dowód, że poza polami `nazwa` plik jest identyczny (porównanie JSON stary/nowy), oraz liczbę zmienionych nazw i przypadków.
8. Plik ma w `meta.pin` wartość edb8fb56, a skrypt i raport mówią o 23dd158e9. Wyjaśnij to w raporcie jednym zdaniem; pola meta nie zmieniaj.
9. p6_m12_spawn, p6_m12_compute, p6_m12_integration i p6_m12_tables są zielone bez zmiany kodu testów.
