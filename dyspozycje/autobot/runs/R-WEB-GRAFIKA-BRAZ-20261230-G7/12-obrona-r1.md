# R-WEB-GRAFIKA-BRAZ-20261230-G7 — Obrona Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G7
GOAL: modele Piechoty hetyckiej, Wojownika fenickiego, Piechoty induskiej, Strażnika bram Harappy, Halabardnika Shang i Hu Ben Wei mają jakość co najmniej 5–6/10 w stylu Roblox. Ocena jakości należy do właściciela.

## Odpowiedzi na zarzuty

Numery linii dotyczą stanu po commicie 3b1975fe9.

1. PRZYJMUJĘ — rama tarczy Strażnika leży teraz na obrysie płyty. `braz-g7-indus.ts:252-258`: zamiast jednej zamkniętej krzywej Catmull-Rom przez 9 narożników jest `rim.forEach(...)` z prostym dwupunktowym odcinkiem na każdej krawędzi (`seg: 1`) i kulką r = 0,034 w każdym narożniku. Oś ramy pokrywa się z łamaną `rimPts(outline, 0.022)`, więc odchylenie 0,081 / 0,066 znika z konstrukcji. Na arkuszu `zrzuty/straznik-harappy-przed-po.png` nie widać prześwitu między ramą a cegłami.
2. PRZYJMUJĘ — skóra nie przebija już przez rękawy. Nowy pomocnik `shoulderCap` (`braz-g7-wspolne.ts:53-56`) zakrywa koniec bryły ramienia. Wywołania: `braz-g7-lewant.ts:79` i `:90` (Hetyta), `:208` i `:229` (Fenicjanin), `braz-g7-indus.ts:214` i `:226` (Strażnik). Dowód: w kopii roboczej poza repo pomalowałem ramię na magentę. Przed poprawką łaty były widoczne na rękawach wszystkich trzech jednostek, po poprawce nad rękawem nie ma żadnej. `braz-roblox-avatar.ts` bez zmian (blob f426f216c, taki sam jak w HEAD).
3. PRZYJMUJĘ — płaski klocek zastąpiła przylegająca czupryna (`braz-g7-indus.ts:126-135`, `rbox(0.612, 0.56, 0.562, 0.18)` z linią włosów w `def`). Dolna krawędź z przodu poszła z y = 0,13 na ok. 0,21, a szczyt z 0,30 na 0,28. Pasma zaczesane do węzła: `:139-144`. Na `zrzuty/indus-przed-po.png` i `zestawienie-z-kamieniem-kamera-gry.png` widać w widoku 52° oczy, przepaskę i krążek. Zastrzeżenie: z góry czupryna nadal jest ciemnym zaokrąglonym kwadratem, bo taki kształt ma wspólna bryła głowy.
4. PRZYJMUJĘ — włosy i broda są teraz ciągłą masą na bryle głowy: `hairMass` i `beardMass` (`braz-g7-wspolne.ts:104` i `:122`), powłoka z drobnymi lokami. Wywołania: Indus `braz-g7-indus.ts:136` i `:146`, Strażnik `:271` i `:276`, Fenicjanin `braz-g7-lewant.ts:256` i `:262`. Usunąłem tylny klocek włosów i boczne paski żuchwy (Indus, Fenicjanin). Pasek z `head(beard: 'short')` u Strażnika przykrywa `beardMass`. Kolczyki przesunąłem na zewnątrz (x = 0,338–0,354), żeby nie tonęły we włosach. Sprawdzone na kolumnach „bok lewy” i „bok prawy” arkuszy oraz w dalekim LOD (płótno 130 px).

## ZMIANY/COMMIT

- `gra/src/render/braz-g7-wspolne.ts`, `braz-g7-indus.ts`, `braz-g7-lewant.ts`.
- Zrzuty i pomiary w katalogu runu wygenerowane od nowa. Arkusze Shang i Hu Ben Wei oraz `mapping.json` bez zmian.
- Commity: 730a920f9 (poprawki), 3b1975fe9 (czupryna Indusa), po nich commit z tym raportem. Baza rundy: 1093452db.
- Bez zmian: `braz-roblox-avatar.ts`, `units.ts`, `braz-g7-chiny.ts`, `braz-g7-jednostki.ts`.

## TESTY

Wyniki na końcowym kodzie, po zmianie czupryny:

| Bramka | Wynik |
|---|---|
| `tsc --noEmit` | exit 0 |
| `git diff --check` (gra/src, od bazy rundy) | OK |
| memory-unit-static-merge | 9 pass, 0 fail |
| memory-static-geometry-pool (`--gra`) | 18 OK, 0 FAIL |
| memory-static-material-pool-pixel | 7 OK, 0 FAIL |
| memory-static-model-pool-pixel | 6 OK, 0 FAIL |
| small-part-lod | 24 pass, 0 fail |
| unit-info-card-contract | 23 pass, 0 fail |
| entity-card-contract | 75 pass, 0 fail |
| unit-renderer-overlay-sync | 17 passed, 0 failed |
| battle-side-colors-3d | OK |
| battle-initial-placement-runtime | PASS |
| unit-card-3d-preview-coverage | exit 1 (brak loadera `.webp`, tak samo na bazie a7150ee5e); kopia z loaderem poza repo: 18 pass, 0 fail |
| army-stack-limit | exit 1, asercja F2; na bazie a7150ee5e też exit 1 |
| wpiecie-dispatch-check | exit 1, brak pliku wejściowego; na bazie a7150ee5e tak samo |
| hotseat-etap6e-render-noop | NIE_ZMIERZONO |

### Pomiary (trójkąty z bliska / z daleka)

| Jednostka | Po rundzie Operatora | Po Obronie |
|---|---|---|
| Piechota hetycka | 25 452 / 8 381 | 26 052 / 8 597 |
| Wojownik fenicki | 28 458 / 10 801 | 35 318 / 12 249 |
| Piechota induska | 23 108 / 7 720 | 30 284 / 9 056 |
| Strażnik bram Harappy | 29 262 / 10 849 | 36 806 / 12 559 |
| Halabardnik Shang | 28 606 / 11 450 | bez zmian |
| Hu Ben Wei | 35 762 / 13 742 | bez zmian |

- Draw calle: nadal 3 na każdą z sześciu jednostek (przed tematem 8–14).
- Tłum 198 żetonów: draw calle bez zmian (416 przy d=9, 594 przy d=20). Trójkąty 1 466 790 → 1 576 568 i 2 077 119 → 2 232 549.
- Mediana klatki w SwiftShader w tym przebiegu: przed tematem 97,5 / 60,5 ms, po 380,7 / 424,8 ms. Pomiar programowy i zaszumiony, czasy na GPU: NIE_ZMIERZONO.
- Piksele koloru gracza (52°, z bliska): Hetyta 1289, Fenicjanin 1285, Indus 843, Strażnik 677, Shang 706, Hu Ben Wei 1430.

## Uwagi (poza zarzutami, niezmienione)

- Zdania zadania „NIE zmieniasz gra/” i allowlisty dispatchu (pliki modeli w `gra/src/render`) są sprzeczne. Poszedłem za dispatchem, tak jak Operator i Evaluator. Web poza `gra/src/render` nie był ruszany.
- Między tuniką a głową widać skórę tułowia (dekolt i pas na plecach). Było tak już w wersji Operatora i nie jest to przebicie przez rękawy.
- Profil Piechoty hetyckiej ma nadal blok włosów Operatora. Zarzuty go nie obejmowały.
- Widok w działającej grze (mapa, bitwa, karta jednostki): NIE_ZMIERZONO. Zrzuty pochodzą z harnessu w Chromium (SwiftShader).
- `11-evaluator-r1.md` zostawiłem niecommitowany w worktree, bo to nie mój plik.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control, potem ocena zrzutów przez właściciela.
DEPLOY/PUSH: NIE WYKONANO
