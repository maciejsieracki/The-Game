# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele jednostek „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, w klockowym stylu Roblox jak
nowe jednostki epoki kamienia (F1041). Ocenę jakości wystawia właściciel; zrzuty są w `zrzuty/`.

## ZMIANY/COMMIT

Commit kodu, testu, pomiarów i zrzutów: `9b59970ad37fe2db924a5831cae7b90f459c1557` (baza `a7150ee5e`). Raport jest w
osobnym, następnym commicie.

- `gra/src/render/braz-g9-galera.ts` (nowy): długa łódź wiosłowa mykeńsko-egejska. Kadłub z klepek, pas burty
  w kolorze gracza, trójzębny taran z brązu, oko apotropaiczne na obu burtach, aplustre, wiosło sterowe, wydęty
  żagiel ze słońcem z brązu, proporzec, po 6 wioseł z wioślarzami i 5 tarcz na burtę, sternik, bębniarz, wojownik
  na dziobie. Obsługuje pozy `plyniecie` i `atak`, jak dotychczasowa sygnatura.
- `gra/src/render/braz-g9-wieza.ts` (nowy): wieża na czterech pełnych kołach, skóry i płachta gracza z przodu,
  boki z desek z okienkami, otwarty tył z drabiną, blanki, pomost zrzutowy z hakami, łucznik, włócznik, strzelec
  w okienku, dwóch pchaczy.
- `gra/src/render/braz-g9-wspolne.ts` (nowy): bryła z przekrojów, lina, tarcza, postać załogi, nakrycia głowy.
- `gra/src/render/units.ts`: tylko dwa importy i komentarze routingu.
- Usunięte nieużywane: `gra/src/render/galera-model.ts` i dawny `buildSiegeTower` w
  `jednostki-p57-wlocznie-machiny.ts`.
- `gra/tools/braz-g9-modele-test.cjs` (nowy test modeli).
- Katalog runu: `opisy-jednostek.md` (spisane przed kodem, z dopisanymi korektami), `harness/`, `zrzuty/`,
  `pomiary/`.

Żadna z tych jednostek nie dzieli modelu z inną i obie mają w danych `Kultura: null`, więc mają jeden wygląd dla
wszystkich cywilizacji. Porównanie skrótów modeli dla 75 jednostek: zmieniły się tylko „Galera” i „Wieża
oblężnicza” (73 bez zmian). Zmienił się też fallback kategorii `galera` (ten sam builder).

## Pomiary (przed → po)

| Jednostka | Meshe przed scaleniem | Draw calle żetonu (po scaleniu) | Trójkąty | Wysokość (HEX_R) |
|---|---|---|---|---|
| Galera | 63 → 4 | 12 → 4 | 740 → 32 864 | 0,573 → 0,720 |
| Wieża oblężnicza | 46 → 4 | 7 → 4 | 656 → 24 702 | 0,745 → 0,756 |

Scena 200 żetonów (po 100 każdej), Chromium headless z SwiftShaderem:

| Kamera | Draw calle | Trójkąty bez LOD | Trójkąty z LOD drobnych części (3 px, jak w grze) |
|---|---|---|---|
| d=9 | 1143 → 486 (z LOD tak samo) | 84 568 → 3 631 110 | 84 568 → 2 304 558 |
| d=20 | 1900 → 800 (z LOD 1700 → 700) | 139 600 → 5 756 600 | 128 400 → 2 556 200 |

Liczba draw calli spadła, liczba trójkątów wyraźnie wzrosła (ok. 44× galera, 38× wieża). Poziom jest zbliżony do
figurek F1041 i rydwanów z G4 (19–33 tys.). Galera przekracza o ok. 3 tys. mój własny cel 18–30 tys. Czy to jest
„rażący wzrost” w rozumieniu dispatchu, rozstrzyga Evaluator i właściciel. Geometria scalona jest współdzielona
między żetonami (ok. 1,3 MB galera, 1,0 MB wieża). Pierwsze zbudowanie modelu trwa w headless 26–150 ms (rozrzut
między biegami), kolejne 7–40 ms.

Kolor gracza: sprawdzony dla czterech kolorów (`zrzuty/kolory-gracza.png`); geometria nie zależy od koloru.

## TESTY

Pełna tabela: `pomiary/testy.txt`.

- `npx tsc --noEmit -p .`: baza PASS, po PASS.
- `braz-g9-modele-test`: po 21 PASS / 0 FAIL; ten sam test na bazie daje 6 FAIL (rozróżnia stare i nowe modele).
- PASS przed i po: unit-static-merge 9/0, small-part-lod 24/0, unit-renderer-overlay-sync 17/0, material-pool 7/0,
  model-pool 6/0, geometry-pool 18/0, commander-star-emblem 12/0, unit-info-card-contract 23/0,
  siege-tower-breach-everywhere, battle-siege-machines-walls, battle-commander-star.
- Czerwone tak samo przed i po: `map-models-scale-2x-test` (150 PASS / 135 FAIL, identyczna lista, dotyczy złóż,
  wzgórz, gór i fortów); `unit-card-3d-preview-coverage-test` (test nie buduje się: brak loadera `.webp`).
- NIE URUCHOMIONY: `memory-static-ascii-bundle-test` (wymaga zbudowanych dist; `npm run build` w `gra/` zakazany).
- NIE_ZMIERZONO: czas klatki na prawdziwym GPU, zachowanie na urządzeniu właściciela, natywna aplikacja Tauri.

## Uwagi

1. **Zwrot galery zmieniony.** Stary model miał dziób na −Z, a widok bitwy zakłada przód na +Z, więc galera płynęła
   na przeciwnika rufą. Teraz dziób jest na +Z (`zrzuty/bitwa-przed-atk-z-gory.png` i `bitwa-po-atk-z-gory.png`).
   Skutek na mapie i miniaturze: widać ją od dziobu (dotąd od rufy).
2. Łódź przy zaokrętowaniu jednostek lądowych (`attachEmbarkBoat` w `units.ts`) nadal ma dziób na −Z. Poza
   zakresem tematu; nadaje się na osobny temat.
3. Wieża (0,756·HEX_R) jest w bitwie wyraźnie niższa niż mur. Tak było też przed zmianą (0,745); kod bitwy jest
   poza allowlistą.
4. Znacznik obozu oblężniczego na mapie (`siegeCampModels.makeSiegeTower`) nie został zmieniony, bo to nie żeton
   jednostki.
5. Sprzeczność w poleceniu: ogólny opis roli mówi „NIE zmieniasz gra/”, a dispatch tematu webowego dopuszcza
   `gra/src/render` i `gra/tools`. Przyjąłem allowlistę dispatchu i poza nią niczego w `gra/` nie zmieniłem.
6. Możliwe konflikty przy integracji z G6 i G8 w bloku importów `units.ts` (import z
   `jednostki-p57-wlocznie-machiny`). Nagłówek tego pliku nadal wymienia `buildSiegeTower`; nie ruszałem go, żeby
   nie zwiększać konfliktów, a na końcu pliku dodałem notkę, gdzie jest nowy model.
7. Gałąź nie była pushowana ani mergowana.

## Odtworzenie pomiarów

Kopia bazy: `git archive a7150ee5e gra/src gra/data gra/tsconfig.json` do katalogu poza repo. `node_modules`:
`npm ci` z `gra/package-lock.json` poza repo. Potem `node harness/build.mjs <gra PO> <gra PRZED> <node_modules> <out>`
i `node harness/run.mjs <out> <wyniki> [sheets,lineup,colors,stats,changed,battle,close]`.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Evaluator, następnie Final Control i ocena właściciela. Port do Rust dopiero po akceptacji weba.

DEPLOY/PUSH: NIE WYKONANO
