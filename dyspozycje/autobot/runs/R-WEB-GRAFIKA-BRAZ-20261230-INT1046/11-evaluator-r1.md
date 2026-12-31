# Evaluator, runda 1 — R-WEB-GRAFIKA-BRAZ-20261230-INT1046

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-INT1046 (scalenie G4 + G8 + G9, FALA 1046)
GOAL: po scaleniu wszystkie jednostki z G1–G9 budują swoje najnowsze modele; żadna zmiana grupy nie ginie, brak martwych importów i haków, FALA 1045 bez regresji.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Oceniany commit `0799a683fcd0eb1ef123d2e65e0cb082c4cd4239`, baza `07f8a40c5` (równa `origin/main`). Evaluator nie zmieniał kodu i nie commitował; jedyny zapis w repo to ten raport.

- Historia: dispatch `814ded69b`, merge G4 `b85bee351`, G8 `24057832c`, G9 `d83ee0d21`, próg H19 `5cb3d41a9`, raport `0799a683f`. Drugi rodzic każdego merge'a to SHA z dispatchu, równe `refs/keep/*-fc`.
- Allowlista: merge G4 jest równy automatycznemu `git merge-tree`. W G8 i G9 ręczne zmiany są tylko w dwóch plikach konfliktowych (`units.ts`, `jednostki-p57-wlocznie-machiny.ts`): usunięte bloki importów i martwy po scaleniu kod, nowy nagłówek. `5cb3d41a9` dotyka jednego testu i wynika z uwagi w dispatchu. `0799a683f` dotyka tylko katalogu runu. `git diff --check` na `gra/` jest czysty. `gra/data` bez zmian.
- `gra/` wobec bazy: 28 plików, +4412 / −1945.
- Ciało `buildBatteringRam` w p57 jest identyczne z bazą (4724 znaki).
- Usunięte eksporty i `galera-model.ts` nie mają żadnych importerów w `gra/src` i `gra/tools`.
- H19: w bazie próg `dKapM` wynosił `PROG_PARA` (0.558), po scaleniu jest ten sam, a H19 przechodzi.

## TESTY (własny worktree na 0799a683f)

### Kompilacja

- `tsc --noEmit`: exit 0.
- `tsc --noUnusedLocals --noUnusedParameters`: scalone 538, baza 538. Nowe wobec bazy: `LINEN_DK` i `COLOR_GOLD`; znikły: `WM_STEEL` i `getGWMNecklace`.
- Build vite poza repo: scalone, baza i oba warianty bez ascii, exit 0.

### Routing (własny harness, niezależny od harnessu Operatora)

- 75 jednostek z `units.json` (PL i EN) plus modele kategorii, widok mapy i bitwy: 352 porównania, 0 różnic geometrii, 0 różnic struktury węzłów i kluczy `userData`, 0 konfliktów między grupami.
- Zmienione przez G4: cztery rydwany (geometria) oraz orientacja i struktura jeźdźców i rydwanu celtyckiego. Przez G8: Impi, uThulwana, Wojownik z toporem, Procarz (Huaracoc), Królewska Gwardia, Gwardzista z champi. Przez G9: Galera, Wieża oblężnicza. Pozostałe są równe bazie.
- Liczby trójkątów nowych modeli (z uwzględnieniem `drawRange`) zgadzają się z tabelą Operatora.
- Oba zrzuty Operatora obejrzane: 12 nowych modeli w widoku mapy, jeźdźcy i rydwany G4 przodem w +Z.

### Testy z `gra/tools`

Zielone na scalonym:

- `braz-g5` 74/0, `braz-g8` 89/0, `braz-g9` PASS, `braz-rydwan-reach` 14/0, `braz-rydwany-orientacja` 95/0.
- `memory-*`: merge-index 24/0, material-pool 7/0, model-pool 6/0, unit-static-merge 9/0, datauri-duplicates PASS (15), improvement-cpu-release 20/0, geometry-pool 18/0, menu-pixel 3/0, visual-parity 4/0.
- `small-part-lod` 24/0, `unit-info-card-contract` 23/0, `entity-card-contract` 75/0.
- `siege-tower-breach-everywhere` 47/0, `battle-siege-machines-walls` OK (13 scenariuszy), mutacje 9/9, `battle-siege-nearby-units-join` 14/0.

Czerwone, z tymi samymi liniami FAIL na bazie i na scalonym (oba uruchomione):

| Test | wynik |
|---|---|
| `battle-siege-archers-advance-when-infantry-frozen` | te same 3 linie (ziarno 1) |
| `memory-static-ascii-bundle` | 17/1 (S1b) |
| `zelazo-celtowie-miecznik-rydwan` | 81/1 (0e) |
| `zelazo-katapulta` | 20/2 (H13, M2) |
| `zelazo-slowianie-zulusi` | 74/1 (0a) |
| `zelazo-jezdziec-oszczepami` | 55/2 (0i, 0j) |
| `zelazo-konnica-asyryjska` | 30/1 (0g) |

Pozostałych testów `zelazo-*` spoza kryteriów, których diff nie dotyka, nie powtarzałem.

### Rundy machin w teście łuczników

Operator wyprowadził przyczynę różnicy (54 → 44 i 54 → 52) z kodu, bez eksperymentu. Sprawdziłem ją pomiarem: po odłączeniu `generateUUID` z three.js od podmienionego `Math.random` scenariusz `oblezenie_machiny` daje identyczne wyniki na bazie i na scalonym (ziarno 1: 42 i 42 rundy, ziarno 3: 41 i 41, wygrywa atakujący). W tym scenariuszu nowe modele nie zmieniają przebiegu walki; różnica pochodzi ze strumienia losowego testu.

## Uwagi (nie wymagają Obrony)

1. „Axe Warrior” (EN) buduje stary model (26 meshy, 552 tri), a „Wojownik z toporem” (PL) nowy G8. Tak samo jest w bazie i na G8, więc scalenie tego nie wprowadziło; dopasowanie w `units.ts` poza konfliktem jest poza allowlistą. Nadaje się na osobny temat R-WEB-*. Bitwa przekazuje zwykle nazwę PL (`stats['Jednostka']`), EN tylko przez fallback `bu.nazwa`.
2. Po G4 zostały dwie nieużywane stałe: `COLOR_GOLD` (`gra/src/render/units.ts:365`) i `LINEN_DK` (`gra/src/render/braz-rydwan-mykenski.ts:23`). To nie są importy ani haki i pochodzą z gałęzi G4, nie ze scalania.

## BLOKADY

Brak.

## NASTĘPNY KROK

Final Control, potem integracja przez orkiestratora. Mój worktree i pliki robocze w `scr-int1046` są usunięte. Drzewa testowe Operatora (`/tmp/claude-0/s/652261097068/scratchpad/int1046`, według jego raportu ok. 2,6 GB) zostają do sprzątnięcia przez orkiestratora.
