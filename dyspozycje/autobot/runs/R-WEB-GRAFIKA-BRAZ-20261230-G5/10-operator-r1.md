# Operator, runda 1: R-WEB-GRAFIKA-BRAZ-20261230-G5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G5
GOAL: sześć jednostek epoki brązu (Wojownik mykeński, Sherden, z khopesh, Medżaj, tyrreński, szekelesz) ma modele o jakości co najmniej 5–6/10 w stylu klockowym jak F1041. Ocena jakości należy do właściciela; nie jest to wynik żadnego pomiaru.

## ZMIANY/COMMIT

Baza: `80969a463`. Gałąź lokalna `claude-wip/braz-G5`.

- `ca56fd8baecda3bd45fe69580692766a119a498e`: nowe modele, wpięcie, test, opisy, zrzuty, pomiary.
- `45f327d8140ea375485875f46c5152ce02d062bc`: szarfa gracza u Sherdena, odświeżone zrzuty i pomiary.
- Osobny commit z tym raportem.

Pliki:
- nowe: `gra/src/render/braz-g5-avatar.ts`, `braz-g5-mykenski.ts`, `braz-g5-ludy-morza.ts`, `braz-g5-egipt.ts`;
- `gra/src/render/units.ts`: pięć funkcji opakowujących i `buildMedjay` wołają nowe modele; nazwy w routingu bez zmian;
- `gra/src/render/jednostki-p4-melee.ts`: usunięte pięć starych modeli, został tylko Halabardnik Shang (funkcja bez zmian);
- nowy test `gra/tools/braz-g5-modele-test.cjs`;
- katalog runu: `opisy-jednostek.md`, `harness/`, `zrzuty/`, `pomiary/`.

Poza allowlistą w diffie `80969a463..HEAD` nie ma żadnego pliku.

Co dostała każda jednostka:
- mykeński: hełm z kłów dzika z kitą, pancerz z Dendry, tarcza ósemkowa, miecz;
- Sherden: rogaty hełm z dyskiem, pasowy pancerz, kilt z klinem, długi miecz, okrągła tarcza;
- khopesh: niebieska korona khepresh, kołnierz usekh, biały kilt, sierpowaty miecz, egipska tarcza;
- Medżaj: dwa pióra, skóra lamparta, łuk, włócznia, pałka i sztylet, kołczan;
- tyrreński: szpiczasty hełm, medalion, topór oburęczny, tarcza na plecach;
- szekelesz: czapka z opaską i frędzlami, napierśnik w odwrócone V, włócznia, tarcza z umbem.

## TESTY

| Sprawdzenie | PRZED | PO |
|---|---|---|
| `tsc --noEmit` | EXIT 0 | EXIT 0 |
| `braz-g5-modele-test.cjs` (nowy) | nie istniał | 74/0 |
| paczka 31 testów | 21 EXIT 0, 10 EXIT różny od 0 | te same linie wyników (`pomiary/testy-przed.txt`, `testy-po.txt`) |
| `unit-card-3d-preview-coverage` | EXIT 1 (brak loadera `.webp`) | tak samo |
| ten sam test z loaderem w kopii tymczasowej | 18/0 | 18/0 |
| `map-models-scale-2x` | 150 PASS, 135 FAIL | 150 PASS, 135 FAIL |

Dziesięć czerwonych testów z paczki jest czerwonych także na bazie:
- osiem testów `zelazo-*-real-render`: te same linie FAIL przed i po;
- `wpiecie-dispatch-check`: ten sam błąd (nie znajduje własnego pliku wejściowego);
- `hotseat-etap6e-render-noop`: przed i po fazy PRZED i PO przechodzą 20 tur, a faza „ZEPSUTY” kończy się BLOCK (`city-founded` timeout). Ten test sam uruchamia `vite build` z `outDir` poza repo. Bazę dla niego trzeba było uruchomić w kopii z zainicjowanym gitem.

Paczka 31 testów poszła przed dodaniem szarfy Sherdena. Po szarfie powtórzyłem: `tsc` (EXIT 0), nowy test (74/0), overlay-sync (17/0), unit-static-merge (9/0), small-part-lod (24/0), geometry-pool (EXIT 0), sharpness-guard (PASS), owner-emblem-ring (15/0), deferred-reveal (19/0).

Weryfikacja wizualna: rendery w Chromium przez harness (`zrzuty/`). W działającej grze i w aplikacji natywnej: NIE_ZMIERZONO.

## POMIARY

Na żeton (`pomiary/stats.json`):

| Jednostka | draw calli przed → po | trójkąty przed → po blisko / daleko |
|---|---|---|
| mykeński | 8 → 3 | 416 → 32414 / 10337 |
| Sherden | 8 → 3 | 460 → 24288 / 8347 |
| khopesh | 8 → 3 | 396 → 24084 / 9242 |
| Medżaj | 16 → 3 | 580 → 28192 / 10125 |
| tyrreński | 9 → 3 | 452 → 24492 / 8424 |
| szekelesz | 9 → 3 | 452 → 25200 / 8340 |
| wzorzec: Wojownik z epoki kamienia | 2 | 28870 / 9948 |

Udział koloru gracza w sylwetce, w procentach: przód / kamera gry 52° / tył (`pomiary/kolor-udzial.json`):

| Jednostka | przed | po |
|---|---|---|
| mykeński | 4 / 4,2 / 0 | 13,1 / 12,4 / 11,3 |
| Sherden | 29 / 19,6 / 6,8 | 19,6 / 14,7 / 5,7 |
| khopesh | 20,7 / 15,8 / 4,9 | 11,7 / 9 / 4,4 |
| Medżaj | 9,9 / 10,7 / 3,1 | 7,7 / 6,7 / 7 |
| tyrreński | 2,6 / 6,1 / 25,1 | 10,9 / 7,9 / 19,6 |
| szekelesz | 22,5 / 14,6 / 6,5 | 17,1 / 16,3 / 10,6 |

Tłum 200 żetonów, renderer programowy (swiftshader), maszyna mocno obciążona, dwa przebiegi:

| Odległość | draw calli | trójkąty | ms na klatkę, przebieg 1 | ms na klatkę, przebieg 2 (`pomiary/crowd.json`) |
|---|---|---|---|---|
| 9 | 1425 → 471 | 69 tys. → 1,43 mln | 87,9 → 324 | 220 → 596 |
| 20 | 1930 → 600 | 92 tys. → 1,82 mln | 55,7 → 298 | 138 → 620 |

Draw calli jest około 3 razy mniej, ale trójkątów około 20 razy więcej, i w rendererze programowym klatka jest 2,7–5,4 razy wolniejsza. Wpływ na prawdziwym GPU: NIE_ZMIERZONO. Czasy bezwzględne są niestabilne między przebiegami.

Geometria wspólna: 0,81–1,07 MB na typ jednostki. Tłum i pamięć zmierzone przed dodaniem szarfy Sherdena (+632 trójkąty blisko).

## UWAGI

1. **`gra/`**: treść zadania mówi „NIE zmieniasz gra/”, a dispatch każe zmieniać `gra/src/render`. Poszedłem za dispatchem (temat grafiki webowej). Zmiany są tylko w lokalnym worktree. Wykonałem `npm ci` w `gra/` tego worktree (potrzebne do testów); `npm run build` i `npm run dev` nie uruchamiałem.
2. **Mykeński, do decyzji właściciela**: `units.json` (`Uwagi`) wymienia „długą włócznię”. Model ma miecz, jak poprzedni, zgodnie z `Typ: Swordsman`. Zmiana na włócznię to osobna poprawka.
3. **Medżaj**: poprzedni model miał khopesh i tarczę, nowy ma łuk i włócznię, bo `units.json` mówi „łucznik (łuk); w zwarciu krótkie włócznie, pałki i sztylety”.
4. **„Iron Khopesh Warrior” (nazwa EN)**: trafiał i trafia do modelu brązowego khopesh (istniejący błąd, opisany w `units.ts` przy linii 1731; test A8 w `zelazo-srodziemnomorze`). Teraz pokazuje nowy model brązowy. Polska nazwa żelazna działa bez zmian. Nie ruszałem; to temat na osobne zgłoszenie.
5. **Stałe barwy**: niebieska korona khopesh oraz turkusowe, niebieskie i zielone tuniki Ludów Morza nie zmieniają się z graczem. Mogą mylić się z niebieskim lub zielonym graczem. Kolor gracza jest na pasie, fartuchu, tarczy, kicie lub opasce.
6. **Kolor gracza**: u Sherdena, khopesh, Medżaja i szekelesza jego udział z przodu jest mniejszy niż w starych modelach (tabela). Najsłabiej widać go od tyłu u khopesh (4,4%) i Sherdena (5,7%).
7. Mykeński (32,4 tys. trójkątów) jest cięższy od wzorca z epoki kamienia (28,9 tys.).
8. Komentarze w `jednostki-z2-srodziemne.ts` i `braz-miecznik-opus5.ts` nadal wspominają stare funkcje z `jednostki-p4-melee.ts`; nie edytowałem tych plików.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator; potem Final Control i ocena zrzutów przez właściciela (`zrzuty/zestawienie.png` i pliki `*-przed-po.png`). Bez merge i deployu przed akceptacją; port do Rust po akceptacji weba.
DEPLOY/PUSH: NIE WYKONANO.
