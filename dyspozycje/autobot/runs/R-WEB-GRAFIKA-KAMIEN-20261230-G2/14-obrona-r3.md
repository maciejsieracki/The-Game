# Obrona, runda 3 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: Chaska, Estólica, Oszczepnik Zulu i Taran mają w grze webowej grafikę na poziomie wzorcowego wojownika.

## ZMIANY/COMMIT

Commit `b592ffa0237327eeee174f50caecdad358d3e48b` (gałąź lokalna `wip-gk-G2`, na bazie `82a69f8dc`, worktree `/tmp/claude-0/s/652261097068/gk-G2`). Jeden plik z allowlisty: `gra/src/render/kamien-inka-opus5.ts`.

- **U2 (obowiązkowe), naprawione.** Kołczan dosunięty do pleców (`qBase.z` -0,104 -> -0,092, `qDir.z` -0,10 -> -0,06): dolna obręcz opiera się o pas unku. Z obu obręczy do kołków na szarfie biegną dwa skórzane rzemienie z kościanymi kołkami.
- **Uwaga nieblokująca (macana Chaski), poprawiona.** Luźną pętlę pod pięścią zastępuje opaska na nadgarstku i rzemień od niej do gałki trzonka.

Odstępstwo od zlecenia w formacie commita: przed linią `Claude-Session` (ostatnia) dodałem `Co-Authored-By`, bo tego wymaga instrukcja atrybucji sesji. Zlecenie mówiło „bez nazwy modelu”, a commity z rund 1-2 tej linii nie mają. Jeśli ma jej nie być, trzeba to poprawić przy integracji.

## TESTY

Harness poza repo (`scratchpad/obr-g2-r3`: esbuild, three-mesh-bvh, Playwright/Chromium); „przed” = `82a69f8dc`, „po” = treść commita. Bez `npm run build/dev`, bez aplikacji natywnej.

| Kryterium U2 | przed | po |
|---|---|---|
| Sekcja kołczanu połączona z ciałem (meshe niepołączone) | 10 z 10 niepołączonych | 0 z 14 |
| Najmniejszy odstęp kołczan/rzemienie — ciało | 0,0088 | 0 (styk z pasem i szarfą) |
| Kucyk × kołczan / pociski (przecięcia) | 0 / 0 | 0 / 0 |
| Kucyk — kołczan / pociski (odstęp) | 0,0102 / 0,0274 | 0,0076 / 0,0213 |
| Kołczan/pociski/rzemienie × głowa, ręce, naramiennik | 0 | 0 |
| Czubek Estóliki (limit < 0,772) | 0,737 | 0,737 |

- Nowe przecięcia u Estóliki: tylko zamierzone (rzemienie × obręcze i szarfa, dolna obręcz × pas unku).
- Chaska: przecięć `macana × prawa ręka` 13 -> 15 (opaska obejmuje nadgarstek); innych nowych par nie ma.
- Trójkąty: Chaska 31296 -> 31456, Estólica 29260 -> 29652, Zulu 31998 i Taran 28906 bez zmian. Meshe po scaleniu bez zmian (19/17/13/13). NaN: 0, błędne normalne: 0.
- `tsc --noEmit -p .` na kopii `gra` po `npm ci`: rc=0.
- `memory-static-geometry-pool-test --gra` 18/0, `material-pool-pixel` 7/0, `model-pool-pixel` 6/0, `memory-unit-static-merge-test` 9/0, `small-part-lod-test` 24/0, `unit-deferred-reveal-dim-real-render-test` 19/0, `battle-side-colors-3d-test` OK.
- `unit-card-3d-preview-coverage-test`: rc=1 (brak loadera `.webp`, pliki spoza tematu; błąd zastany, potwierdzony na bazie w rundzie 2).
- `git diff --check`: czysto.

## Zrzuty (katalog `zrzuty/`)

- Odświeżone ze stanu commita, tym samym harnessem co u Operatora: `{chaska,estolica,zulu,taran}-po.png`, `*-zbl-po.png`, `szereg-gra-przod-po.png`, `szereg-gra-tyl-po.png`.
- Nowe: `obrona-r3-estolica-kolczan.png` (az 90, 125, 180, 215), `obrona-r3-chaska-petla.png`.

## Uwagi

- Zrzuty pochodzą z harnessu, nie z uruchomionej gry.
- Koszt klatki nie był mierzony ponownie (+552 trójkąty na dwie jednostki, liczba meshy bez zmian). Na prawdziwym GPU: NIE_ZMIERZONO.
- Chaska i Zulu pozostają lekko ponad „ok. 30 tys.” trójkątów.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator / Final Control
DEPLOY/PUSH: NIE WYKONANO
