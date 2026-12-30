# Evaluator, runda 3 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: Chaska, Estólica, Oszczepnik Zulu i Taran mają w grze webowej grafikę na poziomie wzorcowego wojownika.
Oceniany commit: `b592ffa0237327eeee174f50caecdad358d3e48b` (baza `0eca8e685`, nadal równa `origin/main`). Kodu nie zmieniałem, nic nie commitowałem.

U2 z rundy 2 naprawione. Nie znalazłem wady wymagającej kolejnej rundy Obrony.

## Kryteria

| Kryterium | Wynik | Dowód (własny pomiar) |
|---|---|---|
| Zakres = allowlista | OK | 3 pliki (`kamien-avatar-g2.ts` nowy, `kamien-inka-opus5.ts`, `kamien-zulu-taran-opus5.ts`), eksporty bez zmian, `git diff --check` czysto |
| Buildery wołane przez grę | OK | `buildUnitModel` po nazwie daje te same trójkąty co buildery; `obleznicza` bez nazwy = nowy Taran |
| U2: kołczan trzyma się postaci | OK | r2: sekcja kołczanu z pociskami (18 meshy) luźna, 0,0088 od ciała; r3: połączona, odstęp 0 (dolna obręcz i troki); trzon kołczanu nie wchodzi w unku |
| Kucyk × kołczan / pociski / troki | OK | 0 przecięć (odstęp od włosów 0,0076 / 0,0156 / 0,0211) |
| Pętla macany Chaski | OK | opaska na nadgarstku + rzemień do gałki; nie przecina pięści (zbliżenia z 8 kątów) |
| Nic nie przenika | OK | pary przecięć między sekcjami to styki zamierzone (ramię pod naramiennikiem, strój na ciele, konstrukcja Tarana); broń nie przecina głowy, tułowia ani tarczy |
| Broń w dłoni, naramiennik po stronie tarczy (+X), tył, kolor gracza | OK | zrzuty niebieski i czerwony, obrót co 45° |
| Czubek poniżej 0,772 | OK | Chaska 0,747, Estólica 0,737, Zulu 0,727, Taran 0,638 |
| Zrzuty przed/po w katalogu runu | OK | `*-po.png` i `szereg-gra-*-po.png` odświeżone po r3; z harnessu (dopisek 1) |

## Liczby

| Jednostka | Trójkąty przed/po | Meshe przed/po | Geometrie żetonu po |
|---|---|---|---|
| Chaska | 1308 / 31456 | 100 / 19 | 716 kB |
| Estólica | 1112 / 29652 | 85 / 17 | 677 kB |
| Zulu | 1342 / 31998 | 86 / 13 | 734 kB |
| Taran | 1244 / 28906 | 85 / 13 | 728 kB |

NaN: 0, błędne normalne: 0. Zgodne z raportem Obrony r3.

Koszt klatki (40 żetonów, 1280x720, swiftshader, 4 CPU, maszyna obciążona innymi pracami): mediana 174 i 80 ms przed, 322 i 303 ms po; draw calls 3560 / 620; trójkąty 50 tys. / 1,22 mln. Rozrzut bazy jest duży, więc to tylko rząd wielkości (ok. 2-4 razy drożej na rendererze programowym). GPU: NIE_ZMIERZONO.

## Uwagi nieblokujące (dla FC i orkiestratora)

- Chaska (31 456) i Zulu (31 998) są o 5-7% ponad „ok. 30 tys.” trójkątów.
- Koszt klatki rośnie wyraźnie (wyżej); warto sprawdzić dużą bitwę na prawdziwym GPU po deployu.
- Drobiazgi niewidoczne w skali gry: 3 kępki futra umqhele Zulu schowane całe w głowie (zbędne trójkąty), 2 romby nakarczka Chaski ok. 3 mm nad powierzchnią.
- `pomiary/stats-po.json` i `frame-*.json` pochodzą z rundy 1; aktualne liczby są w tabeli wyżej.
- Merge `b592ffa02` z `wip-gk-G1` i `wip-gk-G3` (`git merge-tree`) bez konfliktów.
- Commity r1 i r2 nie mają linii `Co-Authored-By`, r3 ma.

## Testy

- `tsc --noEmit -p .` na kopii `gra` z commita po `npm ci`: rc=0.
- `memory-static-geometry-pool-test --gra` 18/0, `material-pool-pixel` 7/0, `model-pool-pixel` 6/0, `memory-unit-static-merge-test` 9/0, `small-part-lod-test` 24/0, `unit-deferred-reveal-dim-real-render-test` 19/0, `battle-side-colors-3d-test` OK, `battle-side-colors-3d-live-test` 0 fail.
- `unit-card-3d-preview-coverage-test`: rc=1 po i na bazie, te same błędy (brak loadera `.webp`); błąd zastany.
- Harness własny (esbuild + three-mesh-bvh + Playwright/Chromium) poza repo. Bez `npm run build/dev`, bez aplikacji natywnej.

ZMIANY/COMMIT: brak zmian w kodzie; w katalogu runu ten raport.
TESTY: jak wyżej.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
