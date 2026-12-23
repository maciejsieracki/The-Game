TEMAT: R-CLAUDE-D4-GENOPTS-GENERATE-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator map pod 3D)

## WYZWALACZ
Decyzja właściciela 2026-12-23: dział D4, co najmniej 3 tematy naraz. Pozycja 6 sekcji D4 w ZADANIA-DZIALOW.md. Dane wejściowe: robocza wersja STAN-MAPGEN.md (temat R-CLAUDE-D4-STAN-MAPGEN-20261223, jeszcze bez Final Control), więc każdą tezę potwierdź w kodzie.

## KONTEKST
Web (pin 07d2fbd72): gra/src/main.ts, doStartGame, wywołanie generujSwiatAsync z genOpts: worldDensity, mapSizeMenuLabel, landFraction = (landFractionPercent ?? 30)/100, difficulty, civTypesCount, cityStatesCount, villageRewardsEnabled ?? true. Port: rust-port/engine/src/domain/playable_map_gen.rs, session_gen_opts i session_world_gen_options. Zgłoszone luki:
- L1: port pomija worldDensity, gdy wszystkie poziomy to „Normalnie”; web przekazuje obiekt zawsze, a jego obecność zmienia wynik (warunek w newGameMapDefaults.ts ok. :512, mnożnik złóż);
- L2: difficulty, civTypesCount, cityStatesCount, villageRewardsEnabled nie docierają do generatora (..default()), choć generate.rs je obsługuje;
- L3: udział lądu równy domyślnemu dla typu świata jest pomijany; dla Ziemi web daje 0,20, a port 0,21.
Uwaga: w web cityStatesCount może być 0 (trudność miast-państw „off”). W tym temacie przekaż wartość ze stanu sesji; obsługa „off” należy do pozycji 10.

## GOAL
Sesja portu przekazuje do generatora dokładnie te same genOpts co doStartGame w webie, więc dla tych samych ustawień kreatora i seeda mapa wygenerowana dla sesji jest identyczna z mapą webu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Każde z 7 pól genOpts ma w porcie tę samą wartość co w webie, także przy ustawieniach domyślnych; tabela pole | web | port w raporcie.
2. NOWY test tests/p6_d4_genopts_session.rs porównuje pełną mapę sesji (teren, nakładka, rzeki, złoża, wioski, przed rzutowaniem na PlayableTerrain) z wektorami z uruchomionego webu wywołanego z genOpts kreatora. Zbiór co najmniej: ustawienia domyślne dla 4 typów świata; gęstości niska i wysoka; udział lądu inny niż domyślny; inna trudność; villageRewardsEnabled=false; inne liczby cywilizacji i miast-państw. Mapy małe, żeby test debug mieścił się w około 1 minucie. Generator wektorów .mjs jest w repo obok wektorów i podaje pin.
3. Nietautologiczność: usunięcie każdego z pól L1, L2 i L3 po kolei czerwieni test (mutacja cofnięta przez kopię pliku). Jeśli któreś pole nie zmienia mapy na żadnym zbadanym seedzie, zastąp dowód asercją na samych opcjach.
4. Sejwy: sesje zapisane wcześniej (znacznik generatora 0 i 1) odtwarzają tę samą mapę co przed zmianą; nowe sesje dostają nowy numer znacznika. Test round-trip dla starego i nowego znacznika.
5. Testy playable_map_generation, playable_mapgen_d1b, session_map_features, mapgen_gen_opts, p6_sesja_ai_a, p6_m18_a_generate, p6_m18_b_generate i nowy test są zielone; zmienione złote skróty uzasadnione zgodnością z webem.

## ALLOWLISTA
rust-port/engine/src/domain/playable_map_gen.rs, playable.rs, playable/first_city.rs, map_generator.rs, mapgen/params.rs (tylko opcje generatora i znacznik); rust-port/engine/tests/p6_d4_genopts_session.rs i tests/p6_d4_genopts_vectors/**; istniejące testy z kryterium 5 (tylko uzasadnione zmiany); dyspozycje/autobot/runs/R-CLAUDE-D4-GENOPTS-GENERATE-20261223/**

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektorów nie wolno tworzyć portem ani poprawiać ręcznie; pochodzą wyłącznie z uruchomionego kodu pinu z tymi samymi genOpts, które buduje doStartGame. Zgodność samych opcji bez porównania mapy nie spełnia GOAL.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-genopts-generate, gałąź claude-wip/d4-genopts-generate, baza 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28. Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich.

## BRAMKI
CARGO_BUILD_JOBS=2. Testy tematu; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Porażka testu istniejąca już na bazie: potwierdź tym samym testem na bazie i opisz, nie naprawiaj.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## DOPISEK DO RUNDY 2/5 (2026-12-23, kierownik działu D4)
Powód: Operator r1 zwrócił BLOCK (10-operator-r1.md). 13 z 14 map zgodnych, `density-high` różni się, bo po skasowaniu złoża przez relief nazwa zostaje w DepositMeta; plik generate.rs był poza allowlistą. GOAL i kryteria 1–5 bez zmian.

ALLOWLISTA ROZSZERZONA o: rust-port/engine/src/domain/mapgen/generate.rs i rust-port/engine/src/domain/mapgen/deposits.rs, wyłącznie w zakresie tej naprawy i jej przełącznika.

ZAKRES RUNDY 2:
1. Naprawa: `DepositMeta::sync_deleted` i oba miejsca wywołania mają mieć treść jak w commicie e42cc4a57 (gałąź lokalna claude-wip/d4-mapa-zlota-seedy, temat R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223), żeby integracja obu tematów była prosta. Tamtej gałęzi nie zmieniaj.
2. Domyślnie `generate` działa jak web, czyli z naprawą. Dawne zachowanie wybiera tylko odtwarzanie sesji ze znacznikiem 1 (jawny przełącznik; nie dodawaj pola do WorldGenOptions, bo ta struktura odwzorowuje genOpts webu). Znacznik 0 używa starego rdzenia i pozostaje bez zmian.
3. Dowody: 14/14 map zgodnych; mapy znaczników 0 i 1 zgodne ze skrótami zmierzonymi na bazie, w tym co najmniej jeden zapis ze znacznikiem 1, którego mapę naprawa by zmieniła (test czerwony po usunięciu przełącznika); round-trip 0/1/2; ponownie testy z kryterium 5 oraz p6_m00_skeleton.

OBCIĄŻENIE: CARGO_BUILD_JOBS=2, ciężkie testy pojedynczo. Wzór generatora wektorów: rust-port/engine/tests/p6_m18_b_vectors/gen_m18_b_vectors.mjs; esbuild we własnym katalogu roboczym.
Raport etapu do ok. 400 słów. Runda 2 i następne idą wspólnym skryptem autobot-temat-wf.js; raporty w katalogu runu.
