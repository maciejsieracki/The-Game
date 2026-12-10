# R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1 (ALLIANCEMEAS, #434) — raport Operatora r1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo, zmiany kodu gry: brak)
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1
GOAL: zmierzyć na żywo (pełne partie AUTO, 60 tur) sojusze i wojny między komputerami w bazie (FALA 980) i kandydacie (FALA 984).
ZMIANY/COMMIT: tylko katalog `dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1/` (pomiary/, dane/, ten raport). gra/ BEZ zmian (w trakcie roboty skopiowany tymczasowo `live-harness-endturn.cjs` do gra/tools został usunięty przed commitem; `git status` gra/ czysty).

## Wersje i SHA

- BAZA: `208e3dc387505ff1fc4bd6477eb29a2f3e23d030` (origin/main, FALA 980), bundle `/home/user/ameas-baza` (vite build, index.html 17 839 528 B).
- KANDYDAT: `b2317acf574aae5a71c0527bb59efd19083965ab` (origin/main, FALA 984), bundle `/home/user/ameas-kand` (index.html 17 855 804 B).
- Mapy identyczne między wersjami dla każdego ziarna (mapHash w summary.json: 4242 `d9264e81…`, 7 `69e45a91…`, 1337 `b3fca77e…`, 123 `484245e4…`). Porównanie jest więc na tych samych światach.

## Parametry i read-back (NIE ZMIERZONO tam, gdzie wpisano)

- 60 tur, tryb AUTO, pace kosztów jednostek `wysoki` (argument), poziom AI Trudny (readback `difficulty: hard`), 8 cywilizacji (`--civ-types 8`), mapa „Standardowy” (ustawiona hakiem `?civTest=1`), helper końca tury ON (`--endturn-helper 1`), ziarna 4242, 7, 1337, 123 (4 pary) + determinizm 4242 ×2 (baza).
- Read-back ustawień (`__settingsLive.getSettings()`): `kosztJednostekPace: "niski"`, `diplomacyWarLevel: "latwa"`, `wzrostSurowcowZEpoka: false`. Pole `kosztJednostekPace` NIE zgadza się z argumentem `wysoki`, mimo że runner odczytał `setUnitCostPace` = `wysoki` (brak wyjaśnienia w tym przebiegu). NIE ROZSTRZYGNIĘTE — do sprawdzenia przez orkiestratora (czy readback czyta inne pole niż faktyczne tempo).
- „Maksymalny” poziom: NIE ZWERYFIKOWANO. Runner używa 8 cywilizacji (limit dla epoki kamiennej wg AICOUNT, nie maksimum kreatora); według K-AI-MAX-IGNORED kreator dopuszcza do 14 AI przy 15 cywilizacjach. Nie mierzono 15 cywilizacji ani innej wielkości mapy niż domyślna „Standardowy” z haka. Jeśli właściciel chce maksimum kreatora — to osobny przebieg.

## Wyniki (surowe dane: `dane/<wersja>-s<ziarno>/`; analiza: `dane/*/analiza.json`)

Legenda: „odc.” = odcinki wojen AI↔AI (od–do, w turach; „trwa” = jeszcze trwa na T60). Próbkowanie co 1 turę, T2–T60 (59 rekordów).

| Ziarno | Wersja | Sojusze AI↔AI (para, tura zawarcia) | Sojusze AI na T20/T40/T60 | Wojny AI↔AI: starty / max jednocz. / odc. | Wojny z graczem (max jednocz.) | Wojny epoki | Max blok sojuszy (cyw. / % wszystkich, tura) |
|---|---|---|---|---|---|---|---|
| 4242 | baza | 1 (4-7, T56) | 0/0/1 | 3 / 2 / 1-10 40–50; 13-19 40–60; 1-10 51–trwa | 1 (od T40, cyw. 10) | 1 (brąz, 10→0, T40) | 2 / 25 % (T56) |
| 4242 | kand | 1 (4-7, T56) | 0/0/1 | 3 / 2 / jak baza | 1 | 1 | 2 / 25 % (T56) |
| 7 | baza | 1 (4-7, T58) | 0/0/1 | 4 / 3 / 4-10 40–54; 7-19 49–trwa; 4-13 55–trwa; 10-16 55–trwa | 1 | 0 | 2 / 25 % (T58) |
| 7 | kand | 1 (4-7, T58) | 0/0/1 | 4 / 3 / jak baza | 1 | 0 | 2 / 25 % (T58) |
| 1337 | baza | 0 | 0/0/0 | 1 / 1 / 7-13 40–60 | 1 | 1 | 1 / 12 % |
| 1337 | kand | 0 | 0/0/0 | 1 / 1 / jak baza | 1 | 1 | 1 / 12 % |
| 123 | baza | 0 | 0/0/0 | 3 / 2 / 4-10 40–55; 13-16 40–60; 4-10 56–trwa | 1 | 1 | 1 / 12 % |
| 123 | kand | 0 | 0/0/0 | 3 / 2 / jak baza | 1 | 1 | 1 / 12 % |
| 4242 (powtórka determinizmu) | baza | 1 (4-7, T56) | 0/0/1 | jak baza | 1 | 1 | 2 / 25 % |

Uwagi do tabeli:
- Wojny z graczem: w każdej z 9 partii najwyżej 1 cywilizacja AI w wojnie z graczem naraz (od T40 do T60 w każdej partii, na ziarnie 4242 przez cywilizację 10). Gracz nie został otoczony w żadnej partii.
- Wojny epoki: występują w 3 z 4 ziaren (4242, 1337, 123) przy tej samej regule startu (T40); na 7 brak.
- Sojusze AI: ≤1 para naraz w żadnej partii; zawarte tylko w 2 z 4 ziaren (4242, 7), oba późno (T56, T58), nigdy w pierwszych 50 turach. Liczenie „trwa” wg analiza.cjs.

## Wyniki zbiorcze (wersje porównane)

- Dla każdego z 4 ziaren wynik KANDYDATA (FALA 984) jest identyczny z BAZĄ we wszystkich zapisanych polach diplomacji: sojusze, wojny AI↔AI (pary i tury), wojny z graczem, wojny epoki, bloki. W rekordach dyplomatycznych tur 2–60 różnica = 0 (porównanie pola `dipl`: 0 różnic we wszystkich 4 parach).
- Skrót stanu (`stateHash`) różni się między wersjami od tury 2 (59/59 tur), więc stan gry NIE jest bajt-identyczny. Źródła tej różnicy nie zbadano (prawdopodobnie nowe pola stanu z FALI 983/984); NIE ZMIERZONO, czy różnica dotyczy także mechaniki poza dyplomacją.
- Wniosek z danych (bez rekomendacji decyzji): w tych 4 partiach pakiet FALI 983/984 nie zmienił przebiegu dyplomacji, bo mechanika, którą zmienia (sojusze, wspólna wojna, wejście sojuszników do wojny), praktycznie nie wystąpiła: sojusze AI były rzadkie i późne, więc nie było wojen z udziałem sojuszników, które mogłyby wywołać automatyczne wejście.

## Determinizm (wymóg #3)

- baza, ziarno 4242, dwa przebiegi (`baza-s4242` i `bazarep-s4242`): 59/59 skrótów stanu identycznych, 0 różnic w `dipl`. PASS.

## Błędy i blokady

- Konsola / błędy strony: w logach 9 przebiegów 0 wystąpień `pageerror` / `console.error` (grep po run.log).
- Blokady końca tury: 3–6 zdarzeń `endturn-blocked` na partię (zob. events.log: „endTurnInProgress”, „prognoza skarbca/spichlerza < 0 (NNS)”). Wszystkie obsłużone przez helper końca tury (helperAttempts ≈ 61 na partię, zakończone sukcesem do T60). Harness nie urwał się w żadnej partii.
- Chromium: pierwsze uruchomienie przez `/usr/bin/google-chrome` (skrypt-otoczka) kończyło się SIGSEGV w `waitForFunction` (ta sama klasa błędu co pozycja #72). Obejście: `CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome` — bez crashu w 9 partiach.

## Czego NIE zmierzono (jawnie)

- Liczby wspólnych wojen („wspólna wojna”: propozycje/akceptacje), wejść sojuszników do wojny jako zdarzenia z logu gry — harness nie czyta logu zdarzeń gry; wejścia wywnioskowano by z próbek (analiza.cjs), a tu nie wystąpiła żadna wojna z udziałem sojusznika, więc zero wejść jest wnioskiem z próbek, nie zmierzonym zdarzeniem.
- Czas trwania sojuszy: jedyna para w 4242 (4-7) trwała od T56 do końca gry (5 tur próbkowania), w 7 (4-7) od T58 (2 tury) — z próby co turę, bez zdarzeń wewnątrz tury.
- Sojusze w trakcie wojny pary (w `resolvePokojTrustTier` sojusz nie jest widoczny przy wojnie) — ograniczenie metody (zob. nagłówek analiza.cjs).
- Maksymalne ustawienia kreatora (15 cywilizacji, wielkość mapy inna niż domyślna) — NIE ZMIERZONO (zob. wyżej).
- Przyczyna różnicy stateHash między wersjami — NIE ZMIERZONO.
- Zachowanie na poziomie Łatwy/Normalny — poza zakresem dispatchu.

## Kryterium DECISION_REQUIRED (zasada właściciela)

- Największy blok sojuszy na T2–T60 w kandydacie: maks. 2 z 8 cywilizacji (25 %) w 2 z 4 ziaren (4242, 7) — zawsze w T56–T58; 1 z 8 (12 %) w 2 ziarnach. Próg „> połowy cywilizacji w ≥2 z 4 ziaren” NIE został przekroczony. Status nie jest DECISION_REQUIRED.

## Dane i pliki

- Skrypty: `pomiary/run-alliances.cjs` (runner, kopia ai-economy-measure-run.cjs z hakiem dyplomacji), `pomiary/live-harness-endturn.cjs` (helper końca tury), `pomiary/analiza.cjs` (podsumowanie), `pomiary/run-lane.sh` (pasy partii), `pomiary/determinizm.py` i `pomiary/run-base.cjs` (z wersji poprzedniego Operatora, nieużyte w tym przebiegu; pozostawione bez zmian).
- Dane: `dane/<wersja>-s<ziarno>/` — `seed<S>.jsonl.gz` (rekordy tur, zgzipowane), `seed<S>.summary.json`, `seed<S>.state.json`, `seed<S>.events.log`, `run.log`, `analiza.json`.
- Bundle, profile i surowe katalogi wyjściowe przebiegów (POZA repo) zostały usunięte po zarchiwizowaniu danych w `dane/` (zgodnie z dispatchem). Pozostały wcześniejsze katalogi poprzedniego Operatora (`/home/user/ameas-base`, `/home/user/ameas-src-base`, `/home/user/ameas-out/{base,kand,kandrep,kandrep2}-*`, logi buildów) — NIE moje, nietknięte.

## Uwagi dla orkiestratora

- Readback `kosztJednostekPace: niski` vs argument `wysoki` — wymaga wyjaśnienia przed użyciem liczb o kosztach (ten przebieg nie zmienia wniosku o dyplomacji, bo obie wersje mają ten sam readback).
- Poprzedni Operator w wip-preserve zostawił skrypt, który wskazywał nieistniejący worktree (`wf_dd325610-d36-1`); w tym przebiegu ścieżki wskazują na worktree bieżący (przez `GRA_DIR_OVERRIDE`).
- Na dysku zostały po poprzednich próbach katalogi `/home/user/ameas-out/{base,kand,kandrep,kandrep2}-*` i `/home/user/ameas-base` / `/home/user/ameas-src-base`; nie są użyte w tym przebiegu i nie zostały usunięte (nie ja je tworzyłem).

NASTĘPNY KROK: orkiestrator decyduje, czy zamknąć temat jako PASS (brak decyzji wymaganej) i czy uruchomić przebieg 15-cywilizacyjny / na innych wielkościach mapy, jeśli właściciel chce „maksimum kreatora”.
DEPLOY/PUSH: NIE WYKONANO
