# DISPATCH R-CLAUDE-R3D-D2-BITWA-PANELE-20261224 (dział D2 OKNO, pozycja D2-45)
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Pozycja 45 rejestru D2, przydzielona przez orkiestratora po Final Control D2-8: po szturmie okno 3D pokazuje pole jeszcze ok. 2 s, samo wysyła FinishSiegeBattle i wraca na mapę. Gracz nie widzi wyniku, strat ani łupu.

## KONTEKST
- Bitwę prowadzi gpu3d/siege_lead.rs (wątek renderowania; opis końca walki w nagłówku pliku). Finish wysyła SiegeLead po FLOAT_LABEL_MS.
- Strona okna 3D (public/map3d/index.html) jest przezroczysta i ma tylko input.js; nie ma w niej paneli, stylów ani i18n. Panele są w main. Wzór „okno 3D pyta, main pokazuje i odpowiada”: city_pick.rs + controller/cityPick.ts (D2-43, D2-46); zdarzenia: state_event.rs + controller/mapStateEvents.ts (D2-30).
- Silnik liczy statystyki końca: rust-port/engine/src/domain/siege_tactics_outcome.rs (side_end_stats, web _sideEndStats) i view-model/src/battle.rs (BattleSideEndStatsDto); sprawdź, czy i którą drogą docierają do odpowiedzi mostu (SiegeBattlePayload: frame, result). Dane łupu: engine data/units_combat.rs BattleLoot; liczenia łupu dla szturmu mogło nie być.
- Front ma ui/battleHudTheme.ts i ui/postBattleSummary.ts, nie ma endScreen1E.ts ani endDetails1E.ts.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/battle/battleScene.ts _showEndScreen (10666-10737), _showEndDetails (10425), _replayBattle (10572), _sideEndStats (10257), zakończenia (3747, 9478, 9496, 10238), klawisze na ekranie końca; gra/src/battle/{endScreen1E.ts,endDetails1E.ts,siegeHud1E.ts}; gra/src/game/battle-loot.ts; w main.ts co dzieje się po onFinish szturmu (podsumowanie na mapie, komunikaty). Które panele bitwy są w web widoczne w szturmie prowadzonym bez ręcznego dowodzenia (_manualMode).

## GOAL
Po zakończonym szturmie gracz widzi ekran końca bitwy taki jak w web, z prawdziwym wynikiem, stratami i łupem z silnika, i to on wraca z niego na mapę.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-panele.md: każdy panel HTML bitwy z web (ekran końca, szczegóły, podsumowanie na mapie, panele boczne oblężenia, pasek oddziałów i karta zaznaczonego oddziału, minimapa, pasek trybu) → web (plik:linia), kiedy widoczny → dane, których używa → źródło w silniku (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Ekran końca pokazuje się przy każdym zakończeniu szturmu (wygrana, przegrana, remis; walka do końca i skip), z tymi samymi polami i układem co w web. Każda liczba i nazwa pochodzi z odpowiedzi silnika; front niczego nie liczy z reguł gry.
3. Pole, którego silnik nie podaje (np. łup, bohater, awans), nie jest zmyślone ani zastąpione zerem udającym wynik: jest pominięte albo opisane jako niedostępne, a w tabeli wskazane dokładnie, czego brakuje w silniku (kandydat na zadanie).
4. Wynik zapisuje się tak jak w web: dopiero gdy gracz zamknie ekran końca. Do tego czasu pole bitwy zostaje na ekranie okna 3D. Finish idzie dokładnie raz (podwójny klik, klawisz i klik naraz, spóźniona odpowiedź).
5. Bitwa nigdy nie zostaje porzucona: jeśli main nie potwierdzi pokazania ekranu w rozsądnym czasie, zgłosi błąd albo zostanie przeładowany, okno 3D kończy bitwę samo, jak dziś. Opisz limit i pokaż go testem. Zmiana sesji zamyka ekran bez Finish do nowej sesji.
6. „Szczegóły bitwy” działają jak w web, o ile silnik daje dane oddziałów (HP przed i po, straty); inaczej kryterium 3. „Rozegraj ponownie”: jeśli silnik tego nie umie, przycisku nie ma albo jest nieaktywny z wyjaśnieniem; nie udawaj działania.
7. Panele widoczne w trakcie walki: w tym temacie tylko te, które web pokazuje w szturmie bez ręcznego dowodzenia i dla których silnik daje dane. Pozostałe (zależne od zaznaczania oddziałów myszą, D2-38) opisz w tabeli jako kandydatów.
8. Po zamknięciu ekranu: main odświeża się jednym zdarzeniem D2-8, fokus wraca do okna 3D, klawisze i klik mapy działają. Ekran końca nie psuje okna wyboru D2-43 i D2-46.
9. Testy: prawdziwy szturm w Rust do zdarzenia (wspólny fixture w testdata), prawdziwy main.ts i DOM ekranu z tego samego fixture, odpowiedź z powrotem do okna 3D aż do przyjętego Finish. Czerwienieją po cofnięciu poprawki. Testy D2-8 dostosowane tylko tam, gdzie zmienia się moment Finish, bez osłabienia. Wygląd: zrzuty z Chromium wygranej i remisu na prawdziwym main.ts obok web z pinu, obejrzane. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{siege_lead.rs,siege_tests.rs,state_event.rs,camera.rs (tylko nowy wariant WindowInput)}, jeden nowy plik w src-tauri/src/gpu3d/ i src-tauri/src/gpu3d/testdata/**, src-tauri/src/gpu3d/runtime.rs (tylko podpięcie nowego zdarzenia i odpowiedzi oraz testy), src-tauri/src/gpu3d/mod.rs (deklaracja modułu i przyjęcie nowej odpowiedzi main), src-tauri/frontend-v2/src/controller/ nowe pliki dla tego tematu i ich testy oraz bridgeTypes.ts (tylko typy brakujących pól istniejącej odpowiedzi), src-tauri/frontend-v2/src/ui/{endScreen1E.ts,endDetails1E.ts} (nowe, przeniesione 1:1 z pinu, zmiany tylko tekstów i18n i źródeł danych), src-tauri/frontend-v2/src/i18n/** (nowe klucze), src-tauri/frontend-v2/tools/*.json (tylko wpisy, których wymaga npm run check dla nowych plików), src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-PANELE-20261224/**.
NIE: scene.rs, map_click.rs, battle.rs poza odczytem, renderer, rust-port/ (brak danych = kandydat, nie zmiana), .github/, gra/, pozostałe ui/**. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-bitwa-panele, baza d4df7c63b41a3ff35c74325d2fbd3fe11d454df8 (wip). Zakres liczony względem niej. Równolegle D2-44 (szturm z mapy: runtime.rs World::click, map_click.rs, state_event.rs, main.ts) i D2-47 (World::click, state_event.rs, main.ts, siege_tests.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-szturm-przycisk i claude-wip/d2-armia-lista. Zmiany w runtime.rs, state_event.rs i main.ts jak najmniejsze.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Ładny ekran zasilony wartościami z testu, których silnik nie wysyła, nie spełnia celu. Zanim uznasz pole za dostępne, pokaż je w odpowiedzi prawdziwego silnika po prawdziwym szturmie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-PANELE-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-bitwa-panele-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24)
Runda 1: Final Control PASS-WITH-NOTES na 68335640f5. Powód rundy 2: D2-47 i D2-44 wchodzą na wip przed tym tematem i kolidują z nim w kodzie (main.ts, state_event.rs, siege_tests.rs).
NOWA BAZA: 31f10b0000482c886059e4457e3ee061f7f02cb8 (lokalne scalenie: wip 1df887406cc2d3a4ca50e3744090353562106c72, -fc D2-47 f2db4031e, -fc D2-44 1280c5ae3). Zakres liczony względem niej. Runda od Obrony, potem Final Control.
ALLOWLISTA jak w rundzie 1, rozszerzona o locales/pl/battle-end.ftl i locales/en/battle-end.ftl oraz wpis w ładowaniu tych plików, jeśli jest potrzebny (src-tauri/frontend-v2/src/i18n/**).
Dodatkowe kryteria:
10. Gałąź stoi na nowej bazie, każdy konflikt rozwiązany z zachowaniem obu stron i opisany.
11. Teksty ekranu są w locales/{pl,en}/battle-end.ftl i ładują się wspólną drogą i18n (jak pozostałe panele); wspólne bramki kluczy i zgodności języków je widzą. Kopia w src/i18n/locales i osobny dostęp tBattle usunięte, o ile wspólna droga wystarcza. Plików city-attack.ftl (D2-44) nie ruszaj, przenosi je dział D5.
12. Test: pełna droga gracza na połączonym stanie, klik wrogiego miasta (D2-44) → StartSiegeStorm → bitwa → ekran końca → powrót na mapę → Finish raz i jedno odświeżenie main. Połowy Rust i front ze wspólnymi fixture są dozwolone.
13. Nacisk mapy (D2-47) i okno „Atak na miasto” (D2-44) przy otwartym ekranie końca: ekran się nie zamyka, żadne okno nie otwiera się nad nim ani pod nim, klawisz 2 nie zaczyna szturmu. Pokaż testem.
14. Test czerwieniejący, gdy powtórzone zamknięcie ekranu ponownie wysuwa okno 3D albo wysyła drugi Finish (uwaga 2 Evaluatora). Błędny numer linii w tabela-panele.md wskazany przez Final Control poprawiony, numery portu zgodne z kodem.
15. Testy D2-8, D2-43, D2-44, D2-46, D2-47 zielone, żaden nie usunięty ani osłabiony; wszystkie bramki powtórzone na nowej bazie. Wypisz próbne scalenie z claude-wip/d2-main-pozycja (D2-48).
Remis w „Szczegółach” zostaje jak w rundzie 1 („remis”); decyzja jest zgłoszona wyżej.
