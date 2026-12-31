# R-WEB-GRAFIKA-BRAZ-20261230-G8 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G8

GOAL: modele Impi, uThulwana (Białe Tarcze), Wojownika z toporem, Procarza (Huaracoc), Gwardzisty
z champi i Królewskiej Gwardii mają jakość co najmniej 5–6/10 w stylu klockowym (Roblox), jak
jednostki epoki kamienia z F1041. Ocenę jakości wystawia właściciel na podstawie zrzutów.

## ZMIANY/COMMIT

Commit z kodem i dowodami: `88ec8098eec6323606c06484d5cb16836e50d017` (baza `a7150ee5e`,
gałąź `claude-wip/braz-G8`). Raport jest w osobnym, następnym commicie.

- `gra/src/render/braz-g8-avatar.ts` (nowy): wspólny zestaw awatara (głowa, twarz, włosy, tułów,
  kończyny, pięści, pióra, pamięć podręczna geometrii).
- `gra/src/render/braz-g8-zulu.ts` (nowy): Impi i uThulwana.
- `gra/src/render/braz-g8-inka.ts` (nowy): topornik, procarz Huaracoc, champi, Królewska Gwardia.
- `gra/src/render/units.ts`: pięć starych funkcji to teraz cienkie przekierowania do nowych modeli,
  champi kieruje wprost do `buildChampiBrazG8`. Warunki nazw w routingu bez zmian.
- `jednostki-p2-inka.ts`, `jednostki-p57-wlocznie-machiny.ts`, `jednostki-p8b-rozni.ts`: usunięte
  stare buildery i stałe oraz geometrie, które przez to zostały bez użycia. Symbole nieużywane już
  w bazie (`WM_STEEL`, `getGWMNecklace`, `P8_ROMAN_RED`) zostały.
- `gra/tools/braz-g8-modele-test.cjs` (nowy).
- `gra/tools/zelazo-slowianie-zulusi-real-render-test.cjs`: zmieniona mutacja M7 (uwaga 2).
- Katalog runu: `opisy-jednostek.md` (spisane przed kodem), `harness/`, `zrzuty/`, `pomiary/`.

Co widać w modelach (szczegóły w `opisy-jednostek.md`):

| Jednostka | Znaki rozpoznawcze |
|---|---|
| Impi | ciemna tarcza isihlangu w łaty, iklwa, czarne pióra, wypad do przodu |
| uThulwana | biała tarcza, korona isicoco, pióro żurawia, ogony krowie, proporzec na plecach, broda |
| Wojownik z toporem | topór brązowy, pleciony hełm z czubem, pasiaste unku, kwadratowa tarcza |
| Procarz (Huaracoc) | proca nad głową, kamień w drugiej dłoni, sakwa, płaszcz na jednym ramieniu |
| Gwardzista z champi | gwiaździsta maczuga, unku w szachownicę, czerwony trójkąt, okrągła tarcza |
| Królewska Gwardia | złota korona z piórami, płaszcz, słońce na piersi, halabarda, wysoka tarcza |

## TESTY

### Typy

- `npx tsc --noEmit -p .` w `gra/`: przed EXIT=0, po EXIT=0.

### Testy (pliki `pomiary/testy-przed.txt` i `testy-po.txt`)

- Przed: 41 plików, 27 zielonych, 14 czerwonych.
- Po: 42 pliki, 28 zielonych, 14 czerwonych. Jedyna różnica w liczbie to nowy test.
- `braz-g8-modele-test.cjs`: 89 pass, 0 fail (nazwy PL i EN, 2 meshe, budżet trójkątów,
  współdzielone geometrie, kolor gracza, stopy na y = 0, sąsiednie jednostki bez zmiany modelu).
- Czerwone przed i po, te same kody wyjścia i liczby: `ambush-deploy-identity` (EXIT=2),
  `army-stack-limit`, `map-models-scale-2x` (EXIT=2), `unit-card-3d-preview-coverage`,
  `unit-info-card-entitycard-migration`, `wpiecie-dispatch-check` (trzy ostatnie: błąd esbuild),
  `zelazo-celtowie-miecznik-rydwan` 81/1, `zelazo-celtowie-soldurii-gaesatae` 41/1,
  `zelazo-germanie` 79/1, `zelazo-jezdziec-oszczepami` 55/2, `zelazo-katapulta` 20/2,
  `zelazo-konnica-asyryjska` 30/1, `zelazo-slowianie-zulusi` 74/1 (asercja 0a o Drużynniku),
  `zelazo-srodziemnomorze` 82/1.

### Udział koloru gracza w pikselach sylwetki (%), przód / kamera gry 52° / tył

| Jednostka | Przed | Po |
|---|---|---|
| Impi | 4,2 / 3,3 / 0 | 14,7 / 17,5 / 9,7 |
| uThulwana | 6,5 / 6,1 / 3,5 | 13,7 / 16,0 / 13,6 |
| Topornik | 9,1 / 7,8 / 2,1 | 12,7 / 11,3 / 27,8 |
| Huaracoc | 5,8 / 4,3 / 5,3 | 8,7 / 8,8 / 26,9 |
| Champi | 14,7 / 9,5 / 2,3 | 16,6 / 15,2 / 10,8 |
| Gwardia | 13,8 / 10,5 / 10,1 | 14,5 / 14,1 / 37,6 |

Zmiana koloru gracza sprawdzona wzrokowo dla 4 kolorów (`zrzuty/kolory-gracza.png`).

### Draw calle i trójkąty na żeton

| Jednostka | Meshe przed → po | Calle po scaleniu przed → po | Trójkąty przed | Trójkąty po, blisko / daleko |
|---|---|---|---|---|
| Impi | 36 → 2 | 12 → 2 | 458 | 26412 / 9706 |
| uThulwana | 38 → 2 | 13 → 2 | 568 | 32678 / 11078 |
| Topornik | 35 → 2 | 10 → 2 | 420 | 25252 / 9742 |
| Huaracoc | 33 → 2 | 12 → 2 | 396 | 20976 / 7778 |
| Champi | 38 → 2 | 12 → 2 | 456 | 24490 / 9473 |
| Gwardia | 62 → 2 | 16 → 2 | 788 | 25552 / 9998 |

Punkt odniesienia (Wojownik epoki kamienia, F1041): 2 calle, 28870 / 9948.
Geometria w pamięci: około 0,74–1,12 MB na typ.

### Tłum 200 żetonów (Chromium z rendererem programowym swiftshader)

| Dystans | Calle przed → po | Trójkąty przed → po | Mediana klatki przed → po |
|---|---|---|---|
| 9 | 1821 → 312 | 77 tys. → 1,51 mln | 87 ms → 466 ms |
| 20 | 2500 → 400 | 103 tys. → 1,93 mln | 126 ms → 462 ms |

### Zrzuty (`zrzuty/`)

- `<jednostka>-przed-po.png` (6 plików), `zestawienie.png`, `zestawienie-kamera-gry.png`,
  `zblizenia-po.png`, `przed-rzad.png`, `kolory-gracza.png`.

### NIE_ZMIERZONO

- Żywa gra w przeglądarce (rozgrywka), aplikacja natywna, prawdziwe GPU.
- Podgląd 3D na karcie jednostki (jego test jest czerwony już w bazie).
- Ocena 5–6/10: sprawdziłem wygląd wzrokowo i poprawiłem widoczne wady, liczby nie nadaję.

## UWAGI

1. Sprzeczność poleceń. Treść zadania mówi „NIE zmieniasz gra/”, a dispatch wymaga zmian w
   `gra/src/render` i ma je w allowliście. Poszedłem za dispatchem i zmieniłem tylko pliki z
   allowlisty (modele, routing, testy w `gra/tools`) oraz katalog runu. Do potwierdzenia przez FC.
2. Test Słowian i Zulusów, mutacja M7. Po zmianie modelu Impi test miał 73/2 zamiast 74/1: M7
   (pomniejszenie tarczy iButho do rozmiaru Impi) przestała czerwienić H7, bo oba modele i tak się
   różnią (H7 na niezmienionym źródle: 0,761 przy progu 0,558). M7 odtwarza teraz „jedną figurkę”
   przez dispatch iButho na model Impi. Asercja H7 i próg bez zmian. Po zmianie 74/1.
3. Wydajność. Calle spadły około 6 razy, ale trójkąty w tłumie wzrosły około 19 razy, a mediana
   klatki w swiftshader 3,7–5,4 razy. Renderer programowy nie mówi, ile to kosztuje na GPU. Rząd
   wielkości na żeton jest taki jak w przyjętych jednostkach F1041.
4. „Wojownik z toporem” nie ma reguły routingu dla nazwy angielskiej. Tak było w bazie, routingu
   nie rozszerzałem, test tej nazwy EN nie sprawdza.
5. Do testów i harnessu wykonałem `npm ci` w `gra/` tego worktree (`node_modules` nie jest w
   commicie). Poleceń `npm run build` ani `npm run dev` nie wywoływałem.

## BLOKADY

Brak.

## RUNDY

1/10.

## NASTĘPNY KROK

Evaluator, potem (w razie zarzutów) Obrona i Final Control. Po nich właściciel ocenia zrzuty;
integracja, deploy i port do Rust dopiero po akceptacji.

## DEPLOY/PUSH: NIE WYKONANO
