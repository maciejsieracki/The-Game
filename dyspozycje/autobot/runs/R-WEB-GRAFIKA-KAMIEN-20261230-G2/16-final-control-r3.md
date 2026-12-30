# Final Control, runda 3 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: Chaska, Estólica, Oszczepnik Zulu i Taran mają w grze webowej grafikę na poziomie wzorcowego wojownika.
Oceniany commit: `b592ffa0237327eeee174f50caecdad358d3e48b`. Baza `0eca8e685` = merge-base = `origin/main` (po `git fetch`). Kodu nie zmieniałem, nic nie commitowałem.

Nie znalazłem wady wymagającej kolejnej rundy Obrony ani fałszywej tezy w raportach r3 w sprawdzonym zakresie.

## Weryfikacja (świeży worktree, własny harness esbuild + three-mesh-bvh + Playwright/Chromium)

| Punkt | Wynik |
|---|---|
| Zakres | 3 pliki (`kamien-avatar-g2.ts` nowy, `kamien-inka-opus5.ts`, `kamien-zulu-taran-opus5.ts`), eksporty bez zmian, `git diff --check` czysto |
| Buildery w grze | `units.ts` :1792, :2175, :2494, :3247; `buildUnitModel` po nazwie = builder; `obleznicza` bez nazwy = nowy Taran |
| Trójkąty przed/po | Chaska 1308/31456, Estólica 1112/29652, Zulu 1342/31998, Taran 1244/28906 |
| Meshe przed/po | 100/19, 85/17, 86/13, 85/13 |
| Czubek (dół tabliczki 0,772) | 0,747 / 0,737 / 0,727 / 0,638 |
| NaN, błędne normalne | 0 |
| U2 (kołczan) | połączony z ciałem przez dolną obręcz i troki; poza 4 częściami pocisku wewnątrz tuby; 0 przecięć z włosami (min. odstęp 0,0076), rękami i naramiennikiem |
| Broń | w pięściach; osie drzewc nie przechodzą przez głowę, tułów ani tarczę |
| Oględziny (6 kątów + zbliżenia) | skok jakości wobec bazy wyraźny, tył opracowany, naramiennik po lewej, kolor gracza (niebieski) czytelny |
| Zrzuty przed/po w runie | są, `*-po.png` odświeżone po r3 (z harnessu, dopisek 1) |
| Scalenie z `wip-gk-G1`, `wip-gk-G3` | `git merge-tree` bez konfliktów (każdy osobno) |

Koszt klatki (40 żetonów, 1280x720, swiftshader, bez pul i cieni, po 2 przebiegi): 35,3 / 34,5 ms przed, 115,6 / 111,2 ms po (ok. 3,3 raza); draw calls 3560 / 620; trójkąty 50 tys. / 1,22 mln. GPU: NIE_ZMIERZONO.

## Testy

- `tsc --noEmit -p .` na kopii `gra` z commita po `npm ci`: rc=0.
- `memory-static-geometry-pool-test --gra` 18/0, `material-pool-pixel` 7/0, `model-pool-pixel` 6/0, `memory-unit-static-merge-test` 9/0, `small-part-lod-test` 24/0, `unit-deferred-reveal-dim-real-render-test` 19/0, `battle-side-colors-3d-test` OK, `battle-side-colors-3d-live-test` 0 fail.
- `unit-card-3d-preview-coverage-test`: rc=1; na bazie też rc=1 z tymi samymi błędami loadera `.webp`. Błąd zastany.
- Bez `npm run build/dev`, bez aplikacji natywnej.

## Uwagi (nieblokujące, dla orkiestratora)

- Chaska i Zulu są o 5-7% ponad „ok. 30 tys.” trójkątów.
- Koszt klatki rośnie wyraźnie; po deployu sprawdzić dużą bitwę na prawdziwym GPU.
- Styki przy nadgarstku, na zbliżeniach nierażące: dolne owijki macany i rzemień pętli wchodzą w karwasz Chaski; zapasowe oszczepy Zulu muskają karwasz lewej ręki.
- Niewidoczne w skali gry: 3 osobne kępki futra Zulu schowane w głowie, 2 romby nakarczka Chaski tuż nad powierzchnią.
- `pomiary/*.json` pochodzą z rundy 1; aktualne liczby są w tabeli wyżej.
- Commity r1 i r2 nie mają linii `Co-Authored-By`, r3 ma.
- Zrzuty z harnessu, nie z uruchomionej gry.

ZMIANY/COMMIT: brak zmian w kodzie; w katalogu runu ten raport.
TESTY: jak wyżej.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
