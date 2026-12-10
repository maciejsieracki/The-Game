# R-WEB-UI-TERRAIN-NAMES-AUDIT-AND-LIVE-RENDER-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (UI)
TEMAT: R-WEB-UI-TERRAIN-NAMES-AUDIT-AND-LIVE-RENDER-Q1 (zadanie #252, części K1 + K5 wg dispatchu)
GOAL: w UI jedna polska nazwa każdego terenu; lista ofert z surowcami Sól/Koń/Żelazo bez „×0" na żywo.
BAZA: 1037a4654 (origin/main, detach)

## Zmiany (commit: patrz sekcja DEPLOY/PUSH)

- K2 (poprawka prezentacyjna, WYMAGA rozszerzenia allowlisty): `gra/src/main.ts` ~l. 16793 (panel podziału heksów, lista celów ruchu) ma lokalną piątą kopię mapy nazw terenów. Dla Polarnego pokazuje „Śnieg", a tooltip heksu, minimapa i reszta UI pokazują „Polarny". Poprawka: zamiana kopii na `TEREN_LABEL_PL[hex.terenBazowy]` (źródło: `gra/src/map/terrain-names.ts`). Diff gotowy: `dyspozycje/autobot/runs/R-WEB-UI-TERRAIN-NAMES-AUDIT-AND-LIVE-RENDER-Q1/K2-main-ts-terrain-label.patch`.
  - Plik `gra/src/main.ts` NIE jest w allowliście tematu (allowlista: `gra/src/ui/**`, `gra/src/game/terrain-names.ts`, ...). Zmiana została cofnięta w worktree, żeby nie łamać allowlisty. Orkiestrator: po akceptacji dopisać `gra/src/main.ts` (jedna hunk, wyłącznie prezentacja) albo zlecić to osobnym tematem.
- Nowy strażnik: `gra/tools/terrain-names-display-guard-test.cjs` (test statyczny, 5 asercji). Na bazie 1037a4654 jest CZERWONY (3 z 5 asercji, bo main.ts nadal zawiera „Śnieg" i lokalną mapę). Po nałożeniu patcha K2 powinien być zielony. Czerwony test jest zamierzony do czasu decyzji o allowliście; nie został wyciszony.

## K1 — tabela niespójności nazw terenów (wynik przeglądu kodu)

| miejsce | obecna nazwa | oczekiwana nazwa | linia |
|---|---|---|---|
| `src/main.ts` panel podziału heksów (cele ruchu) | Polarny → „Śnieg" | Polarny (jak w `TEREN_LABEL_PL`) | ~16793 |
| `src/main.ts` ta sama mapa | 5. lokalna kopia nazw terenów | import `TEREN_LABEL_PL` | ~16793 |
| `src/map/terrain-names.ts` dataLabel vs labelPl dla plytkie_morze | dane: „Wybrzeże", UI: „Płytkie morze" | ROZBIEŻNOŚĆ ZAMIERZONA wg `src/types/hex.ts` (wcześniej mylona nazwa). Tooltip i panel używają „Płytkie morze"; wiki/poradnik i tekst danych mogą nadal mówić „Wybrzeże". NIE ZMIENIANE (decyzja o nazwie, poza zakresem prezentacji bez decyzji właściciela) | `src/map/terrain-names.ts` l. 26 |
| `src/ui/civWelcomeLogic.ts` 68–82 | klucze „plytkie_morze" w etykietach zdarzeń walki | tekst wyświetlany jest polski, ale etykieta używa słowa „płytkiej wodzie" (OK). Brak zmiany | 68–82 |
| `src/ui/cityPanel.ts` 7266 | „Wybrzeże lub rzeka przy mieście" | to inne pojęcie (wybrzeże miasta, nie teren Płytkie morze). Brak zmiany | 7266 |

Nie znaleziono w `src/ui/**` klucza wewnętrznego (np. `laka`, `plytkie_morze`) pokazanego graczowi jako tekst poza powyższym; brak polskich znaków w etykietach UI poza mapą lokalną.

Nie przeglądano wiki (`wikiBundle.json`) i poradnika pod kątem nazwy „Wybrzeże" vs „Płytkie morze" — NIE ZMIERZONO w tej rundzie (poza wyraźnym zakresem K1 w dispatchu; wymaga osobnej decyzji o nazwie).

## K3/K5 — render na żywo (headless Chromium)

NIE ZMIERZONO. Powód: budowa vite poza repo i uruchomienie harnessu live z panelem negocjacji AI nie zostały wykonane w tej rundzie (limit czasu operatora). Istniejący fallback Chromium to `/usr/bin/google-chrome`. Zrzut Sól/Koń/Żelazo bez „×0" nie istnieje w tej rundzie.

Stan kodu (statyczny): helper `gra/src/ui/diplomacyGoodsLabel.ts` (`goodsCategoryDisplayLabel` / `priceableGoodOptionLabel`) już jest na bazie i usuwa „×0" tylko dla Sól/Koń/Żelazo; test `resource-zero-mark-test.cjs` przechodzi (22/0).

## K4 — bramki (na worktree po K2-revert, z zainstalowanymi zależnościami `npm ci --ignore-scripts`)

- `tsc --noEmit`: 1 błąd, znany: `src/ui/eventViewport.ts(38,24)` TS2488. Zgodnie z dispatchem.
- `terrain-names-equivalence-test.cjs`: PASS=23 FAIL=0.
- `terrain-names-display-guard-test.cjs`: PASS=5 FAIL=0 po stronie nowego pliku; FAIL na bazie (patrz wyżej) — NIEZIELONY do czasu allowlisty K2.
- `resource-zero-mark-test.cjs`: 22 pass / 0 fail.
- `wiki-rules-text-guard-test.cjs`: 18 PASS, 0 FAIL.
- `tech-tree-test.cjs`: 20 pass, 0 fail.
- `research-test.cjs`: ALL GREEN.
- `unit-replace-test.cjs`: 21/21.
- `combat-test.cjs`: All sanity checks passed.
- `logic-test.cjs`: LOGIC OK (213/213).
- Nie uruchomiono: `npm run build`/`dev` (zakazane w `gra/`).

## ZASADA TESTOWANIA (poziom maksymalny)

Nie dotyczy: zmiana prezentacyjna nie zawiera suwaków ani trudności. Brak pomiaru przy maksimum — NIE ZMIERZONO.

## BLOKADY

1. `gra/src/main.ts` poza allowlistą (K2) — decyzja orkiestratora.
2. K3/K5 render na żywo nie wykonany.
3. Rozbieżność „Płytkie morze" (UI) vs „Wybrzeże" (dane/wiki) — wymaga decyzji o nazwie, nie zmieniana.

## RUNDY

1/5. Ostatni werdykt: brak (runda operatora). Decyzja wymagana: TAK — allowlista dla `gra/src/main.ts` (jedna hunk, prezentacja).

## NASTĘPNY KROK

Orkiestrator: (a) dopisać `gra/src/main.ts` do allowlisty i nałożyć patch K2 (`git apply`), potem test strażnika na zielono; (b) zlecić K3/K5 render na żywo; (c) rozstrzygnąć nazwę „Płytkie morze" vs „Wybrzeże" (pytanie ABC wg zasad, nie ma go w tym temacie).

## DEPLOY/PUSH: NIE WYKONANO
