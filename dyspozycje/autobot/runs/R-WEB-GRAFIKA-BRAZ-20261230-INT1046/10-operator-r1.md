# Operator, runda 1 — R-WEB-GRAFIKA-BRAZ-20261230-INT1046

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-INT1046 (scalenie G4 + G8 + G9, FALA 1046)
GOAL: po scaleniu wszystkie jednostki z G1–G9 budują swoje najnowsze modele; żadna zmiana grupy nie ginie, brak martwych importów i haków, FALA 1045 bez regresji.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Baza: `07f8a40c5` (FALA 1045); przed pracą HEAD `814ded69b` (commit dispatchu). Gałąź `claude-wip/braz-int1046`.

| Commit | Co |
|---|---|
| `b85bee3512a66038108e6eefc43dfce8452d95c0` | `merge --no-ff` G4 `bc690481e`, bez konfliktów |
| `24057832c2d702d3e6d71e0b4e114c708f1484e8` | `merge --no-ff` G8 `61d1e90ac`, konflikty w `units.ts` i `jednostki-p57-wlocznie-machiny.ts` |
| `d83ee0d212dfce108dc81c327dc8e5c9a1df13cb` | `merge --no-ff` G9 `c2d443811`, konflikty w tych samych dwóch plikach |
| `5cb3d41a9bffdd1cacf460c6307a039b8144429b` | przywrócony próg `dKapM >= PROG_PARA` (0.558) w H19 testu rydwanu celtyckiego (uwaga FC G4) |

Po nich jeden commit z harnessem, pomiarami, zrzutami i tym raportem (SHA w odpowiedzi Operatora).
`bc690481e`, `61d1e90ac`, `c2d443811` i `07f8a40c5` są przodkami HEAD. Różnica `gra/` wobec bazy: 28 plików, +4412 / −1945.

Rozwiązanie konfliktów (obie strony zachowane):

- `gra/src/render/units.ts`: blok importów. Usunięte zostały importy zastąpione przez nowsze grupy (`jednostki-p2-inka`, `jednostki-p3-dystans`, całe `jednostki-p57`). Zostały importy G5, G6, G7, z p4 tylko `buildShangHalberdier`, a z G9 `buildGaleraBrazG9` i `buildWiezaOblezniczaBrazG9`.
- `gra/src/render/jednostki-p57-wlocznie-machiny.ts`: po sumie usunięć G6, G8 i G9 w pliku został tylko Taran (`buildBatteringRam`). Usunąłem też martwe po scaleniu pomocniki, stałe i kolory humanoidów oraz napisałem nowy nagłówek. Ciało funkcji Tarana jest bajt w bajt takie jak w bazie (sprawdzone skryptem).

## TESTY

### Kompilacja

- `tsc --noEmit`: exit 0 po scaleniu oraz na bazie, G4, G8 i G9.
- `tsc --noUnusedLocals --noUnusedParameters`: scalone 538 uwag, baza 538, G4 540, G8 543, G9 544. Wobec bazy przybyły dwie: `LINEN_DK` w `braz-rydwan-mykenski.ts` i `COLOR_GOLD` w `units.ts`. Obie są już na gałęzi G4, nie powstały przy scalaniu; nie ruszałem ich.
- Build vite poza repo (scalone, baza, oba warianty bez ascii): exit 0.

### Dowód routingu (`harness/routing.cjs`, wynik w `pomiary/routing.json`)

- 75 jednostek z `units.json` (nazwy PL i EN) oraz 28 modeli wyłącznie kategorii, widok mapy i widok bitwy.
- 356/356 porównań sygnatury geometrii OK; 0 konfliktów między grupami, 0 niedeterminizmu, 0 błędów.
- Źródło modelu, mapa: baza 154, G8 11, G4 8, G9 5. Bitwa: baza 140, G4 22, G8 11, G9 5.
- Grupy G1–G3 i G5–G7: jedyna różnica to „Konnica”/„Horseman” w widoku bitwy względem G2. To zamierzona zmiana orientacji z G4.
- Jednostki, które FALA 1046 zmienia względem bazy:
  - G4 (mapa): Rydwan egipski, sumeryjski, mykeński, Shang; w bitwie dodatkowo orientacja dla Konnicy, Jeźdźca chińskiego, Rydwanu celtyckiego, obu konnic asyryjskich i Jeźdźca z oszczepami.
  - G8: Impi, uThulwana, Wojownik z toporem, Procarz (Huaracoc), Królewska Gwardia, Gwardzista z champi.
  - G9: Galera, Wieża oblężnicza.

| Jednostka (mapa) | mesh / tri przed | mesh / tri po |
|---|---|---|
| Rydwan egipski | 101 / 1376 | 4 / 25002 |
| Rydwan sumeryjski | 88 / 1304 | 4 / 33488 |
| Rydwan mykeński | 97 / 1384 | 4 / 26672 |
| Rydwan Shang | 97 / 1384 | 4 / 31760 |
| Impi | 36 / 458 | 2 / 26412 |
| uThulwana | 38 / 568 | 2 / 32678 |
| Wojownik z toporem | 35 / 420 | 2 / 25252 |
| Procarz (Huaracoc) | 33 / 396 | 2 / 20976 |
| Królewska Gwardia | 62 / 788 | 2 / 25552 |
| Gwardzista z champi | 38 / 456 | 2 / 24490 |
| Galera | 63 / 740 | 4 / 32760 |
| Wieża oblężnicza | 46 / 656 | 4 / 24702 |

### Zrzuty (`harness/zestawienie.cjs`, błędy konsoli: 0)

- `zrzuty/zestawienie-scalone.png`: 12 zmienionych jednostek w widoku mapy, wszystkie pokazują nowe modele.
- `zrzuty/bitwa-orientacja.png`: 10 jednostek G4 w widoku bitwy z góry, wszystkie zwrócone przodem w +Z.

### Testy z `gra/tools` (pełna lista w `pomiary/testy.txt`)

Zielone na scalonym (0 fail):

- `braz-g5-modele` 74/0, `braz-g8-modele` 89/0, `braz-g9-modele` exit 0, `braz-rydwan-reach` 14/0, `braz-rydwany-orientacja` 95/0.
- `memory-*`: merge-index 24/0, material-pool 7/0, model-pool 6/0, unit-static-merge 9/0 (powtórka), datauri-duplicates PASS, improvement-cpu-release 20/0, geometry-pool 18/0, menu-pixel 3/0, visual-parity 4/0.
- `small-part-lod` 24/0, `unit-info-card-contract` 23/0, `entity-card-contract` 75/0.
- `siege-tower-breach-everywhere` 47/0, `battle-siege-machines-walls` exit 0, mutacje 9/9, `battle-siege-nearby-units-join` 14/0.

Czerwone na scalonym i tak samo na bazie:

| Test | baza | scalone | Uwaga |
|---|---|---|---|
| `battle-siege-archers-advance-when-infantry-frozen` | exit 1 | exit 1 | te same 3 linie FAIL (ziarno 1 presetu) |
| `memory-static-ascii-bundle` | 17/1 | 17/1 | S1b |
| `zelazo-celtowie-miecznik-rydwan` | 81/1 | 81/1 | 0e (dane `units.json`); H19 PASS z przywróconym progiem |
| `zelazo-katapulta` | 20/2 | 20/2 | H13 i M2; na scalonym H13 pokazuje Wieżę z `ok: true`, czerwone są Taran i Taran okuty (meshe 13 i 4 jak w bazie) |
| `zelazo-slowianie-zulusi` | 74/1 | 74/1 | 0a |
| `zelazo-celtowie-soldurii-gaesatae` | 41/1 | 41/1 | 0h |
| `zelazo-falanga` | 49/1 | 49/1 | E7 |
| `zelazo-germanie` | 79/1 | 79/1 | 0d |
| `zelazo-jezdziec-oszczepami` | 55/2 | 55/2 | 0i, 0j |
| `zelazo-konnica-asyryjska` | 30/1 | 30/1 | 0g |
| `zelazo-srodziemnomorze` | 82/1 | 82/1 | 0d:th |

Pozostałe dodatkowe testy (mezopotamia, super Rzym/Grecja, pamięć wycieków, pamięć wojny, nakładki i inne) są zielone po obu stronach.

Uwagi do przebiegów:

- `memory-unit-static-merge` na scalonym padł za pierwszym razem (`GPU process isn't usable`, obciążenie ok. 25); powtórka 9/0.
- `siege-tower-breach-everywhere` na bazie padł na limicie 30 s w `measureScene` pod obciążeniem; nie powtarzałem, scalone 47/0.
- `hotseat-etap6e-render-noop`: NIE_ZMIERZONO. Test wymaga repozytorium git, a testy szły na kopiach drzew; exit 2 po obu stronach.
- Testów na drzewach rodziców G4/G8/G9 nie uruchamiałem. Pliki testów tych grup są na scalonym zielone, a czerwone wyniki porównałem z bazą.

## BLOKADY

Brak.

## Uwagi

1. W `battle-siege-archers-advance` liczba rund dla machin różni się (ziarno 1: 54 → 44, ziarno 3: 54 → 52; ziarno 5 bez zmian: 43). Wniosek z kodu, bez osobnego eksperymentu: preset testu podmienia globalne `Math.random` (`battle-siege-archers-advance-when-infantry-frozen-preset-entry.ts`, linie 13–23), a three.js zużywa je w `generateUUID` przy każdym obiekcie. Inna liczba meshy przesuwa więc strumień losowy w tym teście. W grze walka dostaje własny strumień `combatRng` (komentarz `battleScene.ts`, linie 600–604).
2. Nazwa EN „Axe Warrior” nadal buduje stary model `topor` (26 meshy, 552 tri). Tak jest w bazie i na G8 (odnotował to Evaluator G8): `units.ts` dopasowuje tylko „wojownik z toporem”. Poza zakresem scalenia.
3. Moduły bez importerów w aplikacji: `jednostki-p2-inka.ts` i `jednostki-p3-dystans.ts` (stan sprzed scalenia) oraz `jednostki-p57-wlocznie-machiny.ts` (od tego scalenia; importują go tylko narzędzia podglądu w `gra/tools`). Nie usuwałem plików.
4. Jedno polecenie zawierające `rm -rf` na katalogu w scratchpadzie zostało zablokowane przez kontrolę bezpieczeństwa i nie wykonało się; nie obchodziłem blokady. Robocze drzewa testowe (ok. 2,6 GB, `/tmp/claude-0/s/652261097068/scratchpad/int1046`) zostają do sprzątnięcia.

## NASTĘPNY KROK

Evaluator, potem Final Control, potem integracja przez orkiestratora.
