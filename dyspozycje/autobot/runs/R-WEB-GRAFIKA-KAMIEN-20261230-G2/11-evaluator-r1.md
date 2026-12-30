# Evaluator, runda 1 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: Chaska, Estólica, Oszczepnik Zulu i Taran mają w grze webowej grafikę na poziomie wzorcowego wojownika.
Oceniany commit: `ebdcba9b09a2208bcaf52fece99d8f2f53ccf0c6` (baza `0eca8e685`). Kodu nie zmieniałem, nic nie commitowałem.

Jedno ustalenie obowiązkowe (przenikanie u Estóliki). Pozostałe kryteria, które zmierzyłem, są spełnione.

## Ustalenie do naprawy (U1, obowiązkowe): Estólica, kucyk przenika kołczan i oba pociski

Wymóg dispatchu: „nic nie przenika”.

- `gra/src/render/kamien-inka-opus5.ts:476-487` (kołczan: `qDir`, `qBase`, dwa pociski) kontra `:556-561` (długi kucyk: kula, pierścień, 4 kosmyki).
- Test przecięć trójkątów (three-mesh-bvh, builder bez scalania, części otagowane wg sekcji): `kołczan × kucyk` 9 par meshy, `pociski kołczanu × kucyk` 4 pary.
- Widać to na zbliżeniu od tyłu: `zrzuty/eval-r1-estolica-kucyk-kolczan.png`. Oba drzewca przechodzą przez kucyk, a jego koniec wchodzi w wylot kołczana. Wylot leży ok. (0,025; 0,384; -0,118), końce kosmyków ok. y 0,35-0,36, z -0,12 do -0,14.
- Oczekiwana poprawka: rozsunąć kołczan z pociskami i kucyk (przesunąć lub odchylić kołczan poza oś głowy albo przełożyć czy skrócić kucyk). Kryterium: 0 przecięć `kucyk × kołczan` i `kucyk × pociski`, a pociski nie mogą zacząć przecinać głowy, ręki ani naramiennika. Czubek nadal poniżej 0,772.
- Raport Operatora („rażących przenikań nie widać”) w tym punkcie się nie potwierdza.

## Uwagi drobne (nie blokują; można zrobić przy okazji)

- N1. `kamien-inka-opus5.ts:65` i `:76`: `LIP = LEATHER` (brązowa skóra rzemieni), więc górna warga Chaski na zbliżeniu czyta się jak cienki wąsik, choć opis mówi „bez brody”.
- N2. `kamien-zulu-taran-opus5.ts:258-259`: rzemień płaszcza z lamparta odstaje od torsu o ok. 1-2 cm i z profilu wygląda jak luźna pętla.
- N3. Estólica od przodu: atlatl z pociskiem skierowany w kamerę czyta się słabo (krótka bryłka przy pięści).

## Własne pomiary (świeży worktree, własny harness esbuild + Playwright)

| Jednostka | Trójkąty przed/po | Meshe po | Górna krawędź przed/po | Promień po | Geometrie na żeton |
|---|---|---|---|---|---|
| Chaska | 1308 / 31296 | 19 | 0,852 / 0,747 | 0,304 | 710 kB |
| Estólica | 1112 / 29260 | 17 | 0,917 / 0,737 | 0,291 | 669 kB |
| Zulu | 1342 / 31854 | 13 | 0,738 / 0,727 | 0,294 | 731 kB |
| Taran | 1244 / 28906 | 13 | 0,610 / 0,638 | 0,328 | 726 kB |

- Liczby trójkątów, meshy i obwiedni zgodne z raportem Operatora. NaN: 0, błędne normalne: 0.
- Zakres diffu: dokładnie 3 pliki (`kamien-avatar-g2.ts` nowy, `kamien-inka-opus5.ts`, `kamien-zulu-taran-opus5.ts`), zgodne z allowlistą G2. `git diff --check` czysto.
- Buildery wołane przez grę: potwierdzone w `units.ts` (:1573, :1587, :1657, :1691, Taran także domyślnie w `obleznicza`).
- Broń w pięściach; maczuga i oszczep Zulu przecinają tylko własną rękę. Naramienniki po lewej (stronie tarczy). Plecy opracowane. Chaska zachowuje maczugę.
- Kolor gracza z kamery 52° (8 obrotów, piksele zmieniające się po zmianie koloru) jest wyraźniejszy niż w bazie dla wszystkich czterech. Zulu ma go najmniej.
- Koszt klatki (40 żetonów, 1280x720, swiftshader, bez cieni, bez puli i scalania po stronie mapy): 38-40 ms przed, 135-141 ms po; draw calls 3560 / 620; trójkąty 50 tys. / 1,21 mln. To inna scena niż u Operatora, więc liczby bezwzględne są inne, rząd wzrostu ten sam. GPU: NIE_ZMIERZONO.
- Pamięć w bitwie (bez puli): ok. 0,7 MB geometrii na figurę. Dużej bitwy nie mierzyłem.

## Testy

- `tsc --noEmit -p .` na kopii `gra` po `npm ci`: rc=0, 0 błędów. Operator podał „40 błędów przed i po”; przy pełnej instalacji ich nie ma (najpewniej artefakt jego środowiska). Bez wpływu na werdykt.
- `memory-static-geometry-pool-test --gra` 18/0, `material-pool-pixel` 7/0, `model-pool-pixel` 6/0, `memory-unit-static-merge-test` 9/0, `small-part-lod-test` 24/0.
- `unit-card-3d-preview-coverage-test`: rc=1 przez brak loadera `.webp` w esbuild, na plikach spoza tematu (bazy osobno nie uruchamiałem).

ZMIANY/COMMIT: brak zmian w kodzie; w katalogu runu ten raport i jeden zrzut.
TESTY: jak wyżej.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (naprawa U1)
DEPLOY/PUSH: NIE WYKONANO
