# Evaluator, runda 2 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: Chaska, Estólica, Oszczepnik Zulu i Taran mają w grze webowej grafikę na poziomie wzorcowego wojownika.
Oceniany commit: `82a69f8dc9c69310d0fbe959d28c02fd308fdf6b` (baza `0eca8e685`). Kodu nie zmieniałem, nic nie commitowałem.

Poprawki z rundy 1 (U1, N1-N3) potwierdzone. Zostaje jedna wada w zakresie tematu: kołczan Estóliki wisi za plecami bez żadnego mocowania.

## Ustalenie do naprawy

### U2 (obowiązkowe): kołczan z dwoma pociskami niczego nie dotyka

- `gra/src/render/kamien-inka-opus5.ts:476-494` (`qBase` :479, `qDir` :478).
- Wymóg dispatchu: dopracowany tył. Opis Operatora (`05-opisy-jednostek-G2.md`, Estólica) mówi, że szarfa nosi kołczan. W modelu go nie nosi.
- Pomiar (builder bez scalania, three-mesh-bvh): cała sekcja kołczanu (18 meshy) to osobna, niepołączona bryła. Przecięć z resztą figury: 0. Najmniejszy odstęp od ciała: 0,0088 (dół kołczana a dół unku). Na wysokości y = 0,39 przerwa między plecami a kołczanem ma ok. 0,02.
- Widać to z boku (az 90): między plecami a kołczanem prześwituje tło. Zrzut: `zrzuty/eval-r2-estolica-kolczan-odstaje.png` (widok 1).
- To nie regresja Obrony r2. W `ebdcba9b0` kołczan też nie dotykał ciała (stykał się tylko z przenikającym go kucykiem). W rundzie 1 tego nie wyłapano.
- Oczekiwana poprawka: widoczne mocowanie do szarfy lub pleców (np. rzemień z obu obręczy kołczana do szarfy) albo dosunięcie kołczana do szarfy tak, żeby na niej leżał.
- Kryteria: kołczan (lub rzemień) styka się z szarfą/plecami; `kucyk × kołczan` i `kucyk × pociski` nadal 0; brak nowych przecięć z głową, rękami i naramiennikiem; czubek poniżej 0,772.

### Przy okazji

- Po poprawce odświeżyć `zrzuty/estolica-po.png` i `zulu-po.png` (oraz `chaska-po.png`, `szereg-gra-*-po.png`). Pokazują stan sprzed rundy 2, a dispatch wymaga zrzutów po, z przodu i z tyłu.

## Uwagi nieblokujące

- Pętla macany Chaski (`kamien-inka-opus5.ts`, rurka z `leatherDk` pod gałką) zwisa pod pięścią i nie obejmuje nadgarstka, choć opis mówi o pętli na nadgarstek.
- Chaska 31 296 i Zulu 31 998 trójkątów, lekko ponad „ok. 30 tys.”.
- Koszt klatki rośnie mocno (niżej). Na prawdziwym GPU: NIE_ZMIERZONO.

## Własne pomiary (świeży worktree, własny harness esbuild + Playwright; wejście przez `buildUnitModel`)

| Jednostka | Trójkąty przed/po | Meshe przed/po | Górna krawędź przed/po | Promień po | Geometrie żetonu po | Budowa żetonu śr. ms przed/po |
|---|---|---|---|---|---|---|
| Chaska | 1308 / 31296 | 100 / 19 | 0,852 / 0,747 | 0,304 | 713 kB | 0,9 / 6,7 |
| Estólica | 1112 / 29260 | 85 / 17 | 0,917 / 0,737 | 0,309 | 669 kB | 0,5 / 3,3 |
| Zulu | 1342 / 31998 | 86 / 13 | 0,738 / 0,727 | 0,294 | 734 kB | 0,6 / 3,6 |
| Taran | 1244 / 28906 | 85 / 13 | 0,610 / 0,638 | 0,328 | 728 kB | 0,3 / 4,5 |

- NaN: 0, błędne normalne: 0. Trójkąty z `buildUnitModel` = z bezpośredniego wywołania buildera. Domyślny model `obleznicza` to nowy Taran.
- 20 jednakowych żetonów przez pule materiałów i geometrii: unikalnych geometrii tyle co dla jednego (19/17/13/13), więc pula je współdzieli.
- Koszt klatki (40 żetonów, 1280x720, swiftshader, bez cieni, z pulami; 2 przebiegi): 34,0 / 34,2 ms przed, 246,8 / 257,5 ms po; draw calls 680 / 620; trójkąty 50 tys. / 1,21 mln.
- Przecięcia: `kucyk × kołczan/pociski` 0; `rzemień Zulu × kołnierz/głowa` 0; `rzemień × tors` 12 i `× nogi` 1 (zamierzone, niewidoczne). Maczuga, oszczep Zulu i atlatl nie przecinają głowy ani tarczy. Ręce nie przebijają lica tarcz. Poza kołczanem jedyne luźne bryły to dwa kamienie leżące przy płozach Tarana (zamierzone).
- Ocena wzrokowa: skok jakości wobec bazy wyraźny; broń w pięściach, naramienniki po stronie tarczy, kolor gracza czytelny (niebieski i czerwony, z przodu i z tyłu); N1 (brak „wąsika”), N2 (rzemień przy torsie) i N3 potwierdzone.

## Zakres i testy

- Diff `0eca8e685..82a69f8dc`: dokładnie 3 pliki (`kamien-avatar-g2.ts` nowy, `kamien-inka-opus5.ts`, `kamien-zulu-taran-opus5.ts`), przeczytany w całości, zgodny z allowlistą G2. Eksporty builderów bez zmian. `git diff --check` czysto.
- `tsc --noEmit -p .` na kopii `gra` po `npm ci`: rc=0, 0 błędów.
- `memory-static-geometry-pool-test --gra` 18/0, `material-pool-pixel` 7/0, `model-pool-pixel` 6/0, `memory-unit-static-merge-test` 9/0, `small-part-lod-test` 24/0, `unit-deferred-reveal-dim-real-render-test` 19/0, `battle-side-colors-3d-test` OK.
- `unit-card-3d-preview-coverage-test`: rc=1 po i na bazie, te same błędy (brak loadera `.webp`); błąd zastany, potwierdzony na bazie.
- Zrzuty pochodzą z harnessu (dopuszcza to dopisek 1), nie z uruchomionej gry. Natywnej aplikacji nie uruchamiałem.

ZMIANY/COMMIT: brak zmian w kodzie; w katalogu runu ten raport i jeden zrzut.
TESTY: jak wyżej.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (naprawa U2)
DEPLOY/PUSH: NIE WYKONANO
