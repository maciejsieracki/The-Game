# R-WEB-GRAFIKA-BRAZ-20261230-INT1045 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-INT1045
GOAL: po scaleniu G6 z G5+G7 wszystkie jednostki z trzech grup budują swoje nowe modele; żadna zmiana nie ginie, bez martwych importów i haków po scaleniu.

## ZMIANY/COMMIT

- Commit scalający: `d50333d0f31af70a3bef8b2ac01102cc335e47b9` (rodzice `ba36284c6` i `e12b825053`), gałąź `claude-wip/braz-int1045`.
- Jedyny konflikt: blok importów w `gra/src/render/units.ts`. Rozwiązanie:
  - importy G5 (`braz-g5-*`) i G6 (`braz-lucznicy-mez`, `braz-sumer-jednostki`, `braz-babilon-jednostki`) razem;
  - z `jednostki-p4-melee` zostaje tylko `buildShangHalberdier` (pięć pozostałych eksportów usunął G5);
  - import `jednostki-p3-dystans` usunięty (oba symbole przejął G6, eksportów już nie ma);
  - dodany jeden komentarz nad importami G6. Ręcznych zmian poza tym nie ma.
- Reszta scaliła się automatycznie. `units.ts` to jedyny plik różny od obu rodziców; porównanie linii diffu pokazuje, że delta każdej strony przetrwała w całości (różnica to ten jeden komentarz).
- Drugi commit: ten raport, harness, pomiary i zrzut.
- `origin/main` (`e420cfe82`), G5-fc, G6-fc i G7-fc są przodkami wyniku.

## Pomiar PRZED i PO

PRZED = ROBOCZA F1044 (`e420cfe82`), PO = scalony commit. Żeton: meshe/trójkąty.

| Grupa | Jednostka | PRZED | PO |
|---|---|---|---|
| G5 | Wojownik z khopesh | 28/396 | 3/24944 |
| G5 | Medżaj (Gwardia Faraona) | 40/580 | 3/28192 |
| G5 | Wojownik mykeński | 29/416 | 3/32414 |
| G5 | Wojownik Sherden | 34/460 | 3/24288 |
| G5 | Wojownik tyrreński | 33/452 | 3/24492 |
| G5 | Wojownik szekelesz | 33/452 | 3/25200 |
| G6 | Włócznik sumeryjski | 36/448 | 3/18366 |
| G6 | Gwardia Królewska Sumeru | 42/524 | 3/26652 |
| G6 | Łucznik akadyjski | 36/448 | 3/21360 |
| G6 | Łucznik asyryjski | 37/460 | 3/24860 |
| G6 | Gwardia Ishtar | 35/460 | 3/31752 |
| G6 | Wojownik babiloński | 31/416 | 3/26776 |
| G7 | Hu Ben Wei (Gwardia Tygrysa) | 43/544 | 3/35762 |
| G7 | Halabardnik Shang | 33/412 | 3/28606 |
| G7 | Strażnik bram Harappy | 34/424 | 3/36806 |
| G7 | Piechota induska | 29/384 | 3/30284 |
| G7 | Piechota hetycka | 31/420 | 3/26052 |
| G7 | Wojownik fenicki | 32/458 | 3/35318 |

## TESTY

### Dowód routingu (`harness/routing.cjs`, `pomiary/routing.json`)

Dla 75 jednostek z `units.json`, każda pod nazwą PL i EN (150 nazw), sygnatura obejmuje geometrię, materiały, macierze świata i nazwę żetonu, dla dwóch kolorów gracza.

- 150/150 zgodnych, 0 błędów, 0 niedeterminizmu.
- Źródło modelu: 13 nazw z G5, 12 z G6, 12 z G7, 113 z bazy F1044.
- Żadnej nazwy nie zmieniają dwie grupy naraz ani grupa i main. 16 nazw zmienionych w F1043 (T1) zostaje jak w F1044.
- 13. nazwa G5 to `Iron Khopesh Warrior` (EN), patrz uwaga 1.

Odtworzenie drzew: `git archive <sha> gra/src gra/data gra/tsconfig.json` do katalogów `mb` (a7150ee5e), `base` (e420cfe82), `g5` (454e70af2), `g6` (e12b82505), `g7` (268d1f268), potem `node harness/routing.cjs <wt>/gra <katalog drzew> pomiary/routing.json`.

### Typy

- `tsc --noEmit`: exit 0.
- `tsc --noUnusedLocals --noUnusedParameters`: 538 diagnostyk w scalonym, tyle samo co w F1044 i w rodzicu G5+G7; nowych w scalonym 0 (także względem G5, G6 i G7).

### Testy `gra/tools` (pełne liczby: `pomiary/testy.txt`)

| Test | Scalony | Rodzice |
|---|---|---|
| braz-g5-modele | 74/0 | head 74/0; na G6 brak pliku |
| braz-rydwan-reach | 14/0 | head 14/0; na G6 brak pliku |
| memory-growth-merge-index | 24/0 | 24/0 |
| memory-static-material-pool-pixel | 7/0 | 7/0 |
| memory-static-model-pool-pixel | 6/0 | 6/0 |
| memory-unit-static-merge | 9/0 | 9/0 |
| small-part-lod | 24/0 | 24/0 |
| unit-info-card-contract | 23/0 | 23/0 |
| entity-card-contract | 75/0 | 75/0 |
| memory-datauri-duplicates (`--dist`) | PASS 14 | PASS 14 |
| memory-growth-improvement-cpu-release (`--dist`) | 20/0 | 20/0 |
| memory-static-geometry-pool (`--gra`) | 18/0 | 18/0 |
| memory-datauri-menu-pixel (head vs scalony) | 3/0, 0 różnych pikseli | — |
| memory-growth-visual-parity (head vs scalony) | 4/0, 0 różnych pikseli na kadrze startowym i z posterunkiem | — |
| memory-static-ascii-bundle | 25/1 (S1b) | S1b FAIL identycznie na head i G6 |

Buildy do testów `--dist` robione przez `vite build --outDir` w kopiach poza repo. `npm run build/dev` nie był uruchamiany.

### Przeglądarka

`harness/zestawienie.cjs`: 18 jednostek G5/G6/G7 ze scalonego `units.ts` wyrenderowanych w Chromium (SwiftShader), 0 błędów konsoli. Zrzut: `zrzuty/zestawienie-scalone.png`, obejrzany — wszystkie 18 pokazuje nowe modele. To nie jest test w rozgrywce.

## Uwagi (stan sprzed scalenia, nie zmieniane — poza allowlistą)

1. `Iron Khopesh Warrior` (EN) trafia w model brązowego khopesha, bo łapie go linia `khopesh warrior`; po G5 jest to nowy model brązowy. Nazwa PL `Wojownik z żelaznym khopesh` ma własny model bez zmian. Błąd jest opisany komentarzem w `units.ts` (ok. linii 1735); komentarz mówi, że gra przekazuje nazwę polską.
2. Starsze gałęzie i importy sześciu jednostek G7 (`jednostki-p4-melee`, `p8a`, `p8b`, `buildHuBenWei`) zostają w `units.ts`. Żadna nazwa z `units.json` do nich nie dochodzi, bo G7 przejmuje je na początku `buildNamedUnit`. Tak było już na G7-fc (komentarz: „porządki po scaleniu grup brązu”). Usunięcie to osobne sprzątanie, nie rozwiązanie konfliktu.
3. `memory-static-ascii-bundle` S1b: skrypty poza bundlem mają 6 215 704 znaki przy progu 8192; tak samo na obu rodzicach.
4. Harness przekazał prośbę użytkownika o porównanie liczby trójkątów wersji wojownika z Fable, Opus i Sonnet. Nie należy ona do tego kroku i nie została tu wykonana; tabela wyżej dotyczy wyłącznie 18 jednostek G5–G7.

## BLOKADY

Brak.

## RUNDY

1/10.

## NASTĘPNY KROK

Evaluator, potem Final Control; po nich integracja orkiestratora. `gra/node_modules` w worktree zostało po `npm ci` (ignorowane przez git), do usunięcia przy sprzątaniu tematu.

## DEPLOY/PUSH: NIE WYKONANO
