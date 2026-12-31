# FINAL CONTROL — runda 6/10 — R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231
GOAL: karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
ZMIANY/COMMIT: stan eb05f5e78f54f649b3d746bbac5f4bf853362d4d; Final Control niczego nie commitował ani nie poprawiał (dodany tylko ten raport, niezacommitowany).
RUNDY: 6/10.

## Zakres i baza

- merge-base HEAD z 71ea20b1aa = 71ea20b1aa; z origin/main = a6133784413cbb61ae141f427957c72627bfbce8.
- `git diff --name-only fcd22e8bea..eb05f5e78f` po odfiltrowaniu allowlisty (z dopiskami r5) nie daje żadnej ścieżki spoza niej; gra/, WERSJE.md, playbook.json nietknięte.
- Commity od 7fa398274e: stopka dokładnie `Co-Authored-By: Claude <noreply@anthropic.com>`.
- `git diff --check` (bez *.md): kod 0.

## Orzeczenie per zarzut

**1. ODDAL** (na stanie eb05f5e78f). Zarzut był zasadny wobec stanu sprzed d5e07ad02a, odpowiedź PRZYJMUJĘ jest prawdziwa, nie zostaje nic do naprawy.
- `claimCards` nie istnieje w src. Karta bez wartości niesie `<template data-rules-wait="generacja|klucz">` (buildingAdapter.ts, medalion; entityCardRules.ts `buildingCardRulesWaitMarker`), a `fetchOnOpen` rysuje tylko karty z tym znacznikiem.
- Testy buildingCardOnOpen + buildingCardRules na HEAD: 17/17. Po przywróceniu entityCardRules.ts i buildingAdapter.ts z d5e07ad02a~1: 15 pass, 2 fail (dokładnie oba scenariusze zarzutu). Liczby "8 pass / 2 fail" z odpowiedzi dotyczą samego pliku OnOpen i zgadzają się z tym wynikiem (razem z 7 testami drugiego pliku).

## Kryteria końca

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 00-K1 każde pole z silnika albo nazwana luka | wartości w buildingAdapter.ts pochodzą z `rules.*`, brak wpisu = "—"; test `answer_has_no_gap_and_round_trips_through_json` ok | spełnione |
| 00-K2 wartości równe webowi, mutacja czerwieni | cargo test engine: 5930 pass, 0 fail, 8 ignored; mutacja `civ_cost_markers_for(None)`: building_card_web_vectors 3 pass / 2 fail | spełnione |
| 00-K3 brak MOCK w ścieżce produkcyjnej | grep `MOCK_BUILDING_CARD_RULES` w frontend-v2/src: brak trafień | spełnione |
| 00-K4 / r3 komenda w testach kontraktu | `get_building_card_rules` w rust-port/engine/tests/bridge_contract.rs (r3: ten wpis wystarcza); `node tests/bridge_contract.cjs` kod 0, PASS | spełnione |
| 00-K5 / r5-K2 bramki Rust | cargo test: engine 5930/0, view-model 160/0, client 293/0, renderer 856/0 (2 ignored), src-tauri --lib 85/0; fmt 1.100.1 (6 crate'ów) kod 0; clippy --all-targets -D warnings 1.100.1 (5) kod 0; cargo +1.88.0 check --locked (5) kod 0 | spełnione |
| 00-K5 / r6-K2 bramki frontu | npm ci 0; tsc 0; npm run check 0; node --test (91 plików) 879 testów, 873 pass, 0 fail, 6 skipped; harness:i18n PASS, kod 0 | spełnione |
| r6-K2 bramki-przed-push, diff --check | `node tools/bramki-przed-push.mjs` kod 0, 13 zielonych, czerwone: brak; długie i tylko-CI nieuruchomione przez skrypt (ręcznie sprawdzone: testy i clippy Rust, node --test, bridge_contract.cjs, check 1.88 wyżej; gpu3d, Windows i pełny CI nie sprawdzone) | spełnione |
| r3 test frontu: liczby z mostu, mutacja podłączenia czerwona | usunięcie `fetchOnOpen` z dostawcy: 10 testów czerwonych; uwaga 1 o prefetchu panelu | spełnione (z uwagą) |
| r5-K1 cywilizacje z premią równe webowi | wektory zielone w pełnym przebiegu, mutacja premii czerwona (wyżej) | spełnione |
| r5 zad. 3 / r6-K1 żadne wejście nie pokazuje "—" po pobraniu | buildingCardOnOpen.test.mjs: dialog, inline, hover, link z karty budynku, link z karty technologii, karta boczna — zielone; bez primowania czerwone | spełnione |
| r5-K3 pomiar prefetchu | własny pomiar (tymczasowy test, release, sam silnik, bez IPC): 112 zapytań w 9,1 ms i 8,3 ms | liczba zmierzona; obecność w raporcie: patrz niżej |
| r6-K3 / r5 zad. 4 komentarze i nazwy testów po angielsku | przegląd dodanych linii 9cb64ae8e7..HEAD (polskie znaki): tylko tekst uzasadnienia w JSON ledgera, żadnego komentarza ani nazwy testu; bramka i18n-kod-en zielona | spełnione |
| r6 zad. 1 raporty zacommitowane | 26, 27, 28, 30, 31, 32 i dispatch 50 w diffie/HEAD; git status czysty | spełnione |
| r6 zad. 3 martwe civBonusy | brak pola w BuildingCardStateDto, BuildingCardCityState i k05b-karty.ts; npm run check 0 | spełnione |
| r6 zad. 4 c4 / repin-ui2d jak na bazie 71ea20b1aa | `run-c4.mjs --pin-dir <edb8fb56>`: oba stany kod 1, różnic=213, identyczne md5 logu; `run-repin-ui2d.mjs --web-dir <origin/main>`: oba kod 2, ten sam zbiór błędów (brak loadera .webp) | spełnione |

Nie do zmierzenia w tej kontroli (wymagają czytania katalogu raportów, zakazane): r5-K3 "pomiar w raporcie" i r5 pkt 6 "w raporcie wykaż pochodzenie różnic". Dla pkt 6 pomiar pośredni: runda 6 nie dodaje różnic c4 względem 71ea20b1aa.

## Uwagi (nie wymagają poprawki przed integracją)

1. Podłączenie prefetchu panelu nie ma strażnika w testach: po zamianie `setBuildingCardRulesCache(cardEntries)` na `void (cardEntries)` w cityPanelMount.ts `node --test` wszystkich plików nadal daje 873 pass, 0 fail. Użytkownik i tak dostaje liczby (karta sama pobiera przy braku wpisu), więc to luka testowa optymalizacji, nie błąd wyniku.
2. Z lektury kodu (bez testu): karta pozostawiona z "—" po odmowie silnika nie zostanie uzupełniona, jeśli ten sam klucz trafi potem do cache z prefetchu panelu (kolejne otwarcie jest trafieniem i nie rysuje starej karty). Wymaga odmowy silnika i karty pozostającej na ekranie.

TESTY: jak w tabeli. Natywnej aplikacji Tauri nie uruchamiano; weryfikacji w przeglądarce nie było (testy DOM w jsdom).
BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
