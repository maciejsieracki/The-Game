# Final Control, runda 1: R-WEB-GRAFIKA-BRAZ-20261230-G7

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G7
GOAL: modele sześciu jednostek (Piechota hetycka, Wojownik fenicki, Piechota induska, Strażnik bram Harappy, Halabardnik Shang, Hu Ben Wei) w jakości co najmniej 5–6/10, w klockowym stylu Roblox jak jednostki epoki kamienia z F1041.
ZMIANY/COMMIT: stan `e20525bdec16173832a0a6a9ef32c6e5a4c2868a` (gałąź `claude-wip/braz-G7`), baza `a7150ee5e` (jest przodkiem). W `gra/`: 7 plików, 1594 wstawienia (`braz-g7-chiny.ts`, `braz-g7-indus.ts`, `braz-g7-jednostki.ts`, `braz-g7-lewant.ts`, `braz-g7-wspolne.ts`, `braz-roblox-avatar.ts`, `units.ts` +7 wierszy). Reszta to katalog runu. Final Control kodu nie zmieniał i nie commitował.
TESTY: tabele niżej.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja przez orkiestratora; ocenę wyglądu robi właściciel (dispatch: bez deployu i merge).
DEPLOY/PUSH: NIE WYKONANO.

Werdykt: PASS-WITH-NOTES, defenseNeeded=false. Żadna uwaga nie wymaga poprawki przed integracją.

## Orzeczenia o zarzutach

ODDAL oznacza tu: na stanie `e20525bde` nie ma czego naprawiać. Wszystkie cztery zarzuty były zasadne wobec `926d08244` i zostały usunięte.

### 1. Rama tarczy Strażnika: ODDAL (naprawione)

- Kod: `braz-g7-indus.ts:253-258`, proste odcinki po krawędziach obrysu i kulki w narożnikach zamiast zamkniętej krzywej Catmull-Rom.
- Własny rachunek dla starej krzywej: odchylenie od obrysu 0,081 u dołu i 0,066 z boków, czyli liczby z zarzutu. Nowa oś ramy leży na obrysie z konstrukcji.
- Zbliżenia przed i po z trzech kątów (20°, 55°, -15°): przed poprawką rama odstaje od płyty, po poprawce przylega, prześwitu nie widać.

### 2. Skóra na barkach: ODDAL (naprawione)

- Kod: `shoulderCap` w `braz-g7-wspolne.ts:53`, wywołania w `braz-g7-lewant.ts:79,90,208,229` i `braz-g7-indus.ts:214,226`.
- Test własny: koniec bryły ramienia (y lokalne do 0) pomalowany na czysty niebieski w kopii poza repo, 7 widoków na jednostkę, liczone piksele znacznika.

| Jednostka | Widok 52° od przodu: stan `926d08244` | Ten sam widok: HEAD bez `shoulderCap` | HEAD |
|---|---|---|---|
| Hetyta | 1092 | 1092 | 0 (0 we wszystkich 7 widokach) |
| Fenicjanin | 1019 | 908 | 0 (0 we wszystkich 7 widokach) |
| Strażnik | 1076 | 1049 | 0 (0 we wszystkich 7 widokach) |
| Shang, Hu Ben Wei | nie dotyczy | nie dotyczy | 0 we wszystkich 7 widokach |

- Piechota induska ma gołe ramiona bez rękawów, więc widoczna skóra jest zamierzona.
- `braz-roblox-avatar.ts` niezmieniony przez poprawki: blob `f426f216c`, ten sam co w `claude-wip/braz-G1`.

### 3. Włosy Piechoty induskiej: ODDAL (naprawione, z uwagą)

- Kod: `braz-g7-indus.ts:126-145`. Płaski klocek 0,588 x 0,17 x 0,54 zastąpiła przylegająca czupryna z linią włosów i pasmami do węzła.
- Zbliżenia 52° przed i po: dolna krawędź z przodu stoi wyżej, opaska obiega włosy, oczy, nos i krążek na czole są widoczne.
- Uwaga: z góry czupryna nadal czyta się jako ciemny zaokrąglony kwadrat, a zmiana w widoku gry jest umiarkowana. Wynika to z klockowej bryły głowy i z kąta 52°. Odpowiedź mówi to uczciwie. Do oceny właściciela razem z całym wyglądem.

### 4. Profil głów: ODDAL (naprawione)

- Kod: `hairMass` (`braz-g7-wspolne.ts:104`) i `beardMass` (`:122`), użyte w `braz-g7-indus.ts:136,146,271,276` i `braz-g7-lewant.ts:256,262`.
- Zbliżenia obu boków przed i po dla Strażnika, Fenicjanina i Indusa: zniknęły prostokątny blok, osobne kule z prześwitem i cienki pasek żuchwy. Jest ciągła masa włosów i brody z lokami.

## Kryteria końca (K1)

Źródła: `00-dispatch.md` G7 (dopisków rund brak) oraz dispatch G1, do którego G7 odsyła („Sposób pracy i kryteria jak w ... G1”). Pomiary w świeżym worktree na `e20525bde`; rendery i liczby powtórzone harnessem z katalogu runu, zbudowanym poza repo (przeglądarka Chromium, SwiftShader).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Sześć jednostek w jakości co najmniej 5–6/10, styl Roblox jak F1041 | `run.mjs ... sheets,lineup`: sześć arkuszy przed/po i rząd obok Wojownika epoki kamienia; ta sama bryła, proporcje i poziom detalu | spełnione w ocenie wizualnej Final Control; ostateczną ocenę daje właściciel |
| Własny wygląd właściwy dla cywilizacji, pozostałe jednostki bez zmian | `run.mjs ... map`: 150 nazw (PL i EN), zmieniło się dokładnie 12, czyli 6 jednostek | spełnione |
| Bardzo szczegółowy opis każdej jednostki w katalogu runu | `grep "^##" opisy-jednostek.md`: część wspólna i 6 sekcji jednostek, 120 wierszy | spełnione (kolejność wobec kodu: niżej) |
| Zrzut przed/po z przeglądarki w katalogu runu | 6 plików `zrzuty/*-przed-po.png`; porównanie z własnym renderem: 0 pikseli różnych o więcej niż 24 | spełnione, zrzuty są aktualne |
| Działający kolor gracza | `run.mjs ... colors`: czerwony i niebieski różnią się w 2192–7050 px (przód), 1908–6784 px (tył), 677–1430 px (52°); arkusz 4 kolorów x 6 jednostek | spełnione |
| Draw calle i trójkąty zmierzone przed/po, bez rażącego wzrostu | `run.mjs ... stats`: calle 8–14 → 3; trójkąty 384–544 → 26 052–36 806 (daleki LOD 8 597–13 742). Kamień: 19 350–28 870 (daleki 6 522–9 948), 2 calle | spełnione przy porównaniu z jednostkami kamienia (średnio ok. 1,4x); patrz uwaga 1 |
| `tsc` zielony | `node node_modules/typescript/bin/tsc --noEmit -p .`: exit 0 | spełnione |
| Istniejące testy modeli zielone | tabela testów niżej | spełnione; dwa testy wymagają zastrzeżenia, żadne nie wynika z tej zmiany |
| Allowlista | `git diff --name-only a7150ee5e HEAD` po odfiltrowaniu `render/braz-*.ts`, `units.ts` i katalogu runu: pusto | spełnione |
| `git diff --check` | exit 0, brak wypisu | spełnione |
| Bez deployu i merge | `e20525bde` nie jest w `origin/main`, żadna gałąź zdalna go nie zawiera; `WERSJE.md` bez zmian; w diffie brak `gra/dist` | spełnione |

### Testy

| Test (`gra/tools`) | Wynik na HEAD |
|---|---|
| `memory-unit-static-merge-test` | 9 pass, 0 fail |
| `memory-static-geometry-pool-test --gra <gra>` | 18 OK, 0 FAIL |
| `memory-static-material-pool-pixel-test` | 7 OK, 0 FAIL |
| `memory-static-model-pool-pixel-test` | 6 OK, 0 FAIL |
| `unit-renderer-overlay-sync-test` | 17 passed, 0 failed |
| `unit-deferred-reveal-dim-real-render-test` | 19 pass, 0 fail |
| `unit-info-card-contract-test` | 23 pass, 0 fail |
| `unit-card-3d-preview-coverage-test` | w obecnej postaci nie buduje się (brak loadera `.webp`, ten sam błąd na bazie). Kopia tymczasowa z loaderem: 18 pass, 0 fail |
| `map-models-scale-2x-test` | 150 PASS, 135 FAIL. Domyślną bazą testu jest `HEAD~1`, a `gra/` jest tam identyczne, więc asercje „2x” nie mogą przejść. FAIL-e dotyczą złóż i ulepszeń, żaden jednostek. Historyczna baza nie jest dostępna w tym klonie: NIE_ZMIERZONO wobec niej |

### Kryteria, których nie da się zmierzyć

- Opis napisany przed kodem: opis i kod weszły jednym commitem `926d08244`.
- Zakaz `npm run build`/`dev` w `gra/` i `git add -A`: historia nie zapisuje poleceń. Pośrednio: w diffie nie ma `dist` ani plików spoza zakresu.
- Model Sonnet, effort high, wszystkie role: commity mają stopkę Sonnet 5.6, effortu repo nie zapisuje.
- Próg „5–6/10”: ocena subiektywna, należy do właściciela.

## Uwagi (bez poprawki przed integracją)

1. Koszt trójkątów wobec starych modeli wzrósł ok. 70x. Scena 198 żetonów tych sześciu typów: 60 tys. → 1,58 mln trójkątów (87 tys. → 2,23 mln przy d=20), calle 1506 → 416 (2211 → 594), mediana klatki na SwiftShader 50 → 327 ms (40 → 308 ms). To renderer programowy; na GPU NIE_ZMIERZONO. Poziom na żeton jest zbliżony do jednostek kamienia z F1041.
2. Czupryna Piechoty induskiej z góry: patrz zarzut 3.
3. Integracja: `braz-roblox-avatar.ts` dodaje też `claude-wip/braz-G1` z tym samym blobem, więc ten plik nie powinien dać konfliktu. `units.ts` przy scalaniu grup brązu trzeba sprawdzić.
4. W `wt-braz-G7` plik `11-evaluator-r1.md` jest nieśledzony (nie ma go w `e20525bde`), podobnie ten raport. Orkiestrator powinien je zapisać w gicie przed sprzątaniem worktree.
