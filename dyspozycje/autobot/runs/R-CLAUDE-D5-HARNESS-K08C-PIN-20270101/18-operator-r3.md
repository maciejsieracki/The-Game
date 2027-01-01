# 18-operator-r3 — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101
GOAL: Poz. 205: harness run-k08c nie uruchamia się na dostępnych pinach (uwaga FC kodh): przywrócić go na pin web 07d2fbd72.
ZMIANY/COMMIT: w tej rundzie brak zmian kodu i danych. Commit tylko tego raportu w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8cp, gałąź claude-wip/d5-k8cp (SHA w polu `commit` wyniku). Allowlista dopisku r3 nie została wykorzystana do zmian: patrz BLOKADA 1 i 2. Bez zmian gra/, bez zmian CI, bez push/merge/PR. Worktree tematu nie usunięty.

## Dispatch i baza

- `git fetch origin rust-port-wip/civ3-claude-20261220` wykonany; dispatch `00-dispatch.md` odczytany z `claude-wip/d5-k8cp` (HEAD worktree 117ee2e110, 117ee2e1109a16213e02ca00ec20c099fc78d8fb).
- Worktree tematu: czysty (`git status --short` puste). node_modules w src-tauri/frontend-v2 obecne, npm ci nie było potrzebne.
- Cargo: nie uruchamiano, katalog `.target` nie powstał (nic do usunięcia).
- Tauri: nie uruchamiano.

## K1 — odtworzenie błędu PRZED zmianą (HEAD 117ee2e110)

Piny: web 07d2fbd72 (`scratchpad/pin-07d2fbd72/gra/src`), CI 9b019a7d (`scratchpad/pin-9b019a7d`). Katalog: src-tauri/frontend-v2 worktree tematu.

| Harness | Pin 07d2fbd72 | Pin 9b019a7d (CI) |
|---|---|---|
| run-k08c-wiring | rc=0, 28/28 zgodnych | rc=0, 28/28 |
| run-k08c-praca-pin | rc=0, 26/26 zgodnych | rc=0, 26/26 |
| run-k08c-podzial-pin | rc=0, 20/20 zgodnych | rc=0, 20/20 |
| run-k08c-owned-purchase-pin | **rc=2**, `BLAD-HARNESU: Error: zakres renderBuildingsOwned 9504-9575 nie pasuje do pinu` | rc=0, 61/61 |

Przyczyna błędu owned: funkcja `renderBuildingsOwned` na 07d2fbd72 ma 73 linie (9711-9783), na 9b019a7d 72 linie (9504-9575). `relocateRange` znajduje początek po literale, ale kontrola długości zakresu (linia końca `}`) nie przechodzi: funkcja urosła o 1 linię. Patrz też `pin-relocate.mjs` (celowe: zmiana długości = czerwony check, nie dopasowanie po cichu).

## Różnice web 07d2fbd72 vs port (plik:linia)

Porównanie `diff` 9b019a7d:9504-9575 vs 07d2fbd72:9711-9783 (jedyne różnice funkcji):

1. pin 07d2fbd72:9727 i :9749 — `sumOwnedBuildingsResourceUpkeep(built, data, city)` (3 argumenty). Port `k08b-owned.ts:47` i `:63` woła z 2 argumentami. Sygnatura portu `k01b-r.ts:267` to `(built, data)`.
2. pin 07d2fbd72:9766-9767 — `const grupaLabel = buildingGroupDisplayLabel(grupa);` w etykiecie grupy. Definicja pin 07d2fbd72:1085-1089 (`BUILDING_GROUP_DISPLAY_LABEL = { 'Handel i pieniądz': 'Podatek i pieniądz' }`). Port nie ma tej funkcji (grep po `buildingGroupDisplayLabel` w src/ i tools/: 0 trafień); `k08b-owned.ts:67` używa surowego `${grupa}`.
3. Semantyka poza funkcją, wymuszona przez pkt 1: pin 07d2fbd72:6863-6875 — `sumOwnedBuildingsResourceUpkeep(built, data, city?)` używa `buildingOwnedLevel(def, city)` jako poziomu i `buildingResourceUpkeepRatioForView()` jako współczynnika (pin 07d2fbd72:6844-6850 → `readBuildingResourceUpkeepRatio(econParams, cfg.difficulty)`, game/economy-upkeep.ts:691). Port `k01b-r.ts:267-277` wywołuje `reguly().buildingResourceUpkeep(def)` bez poziomu i bez współczynnika (`k01b-reguly.ts:26`).
4. `sumOwnedBuildingsUpkeep(built, data, city)` (pin 07d2fbd72:6757) — port przez delegat `k08b-deps.ts:16` (`...args`), argument `city` przechodzi; zgodne.
5. Teksty: web ma literały, port `t(...)`. Różnica treści tylko w kluczach i24n, harness porównuje wyrenderowany DOM pl/en; nie jest blokadą.

## BLOKADA 1 — port reguł upkeep z poziomem i współczynnikiem nie ma wykonawcy w produkcji

Pkt 3 wymaga, aby `reguly().buildingResourceUpkeep` przyjmowało `(def, level, ratio)` i zwracało wartości z poziomem i współczynnikiem. Rozpoznanie w worktree:

- `ustawRegulyKontrolera` (wstrzyknięcie portu `k01b-reguly.ts:48`) nie jest wołane w `src/` poza definicją i komentarzami. Wołają go wyłącznie harnessy `tools/dom-harness/*` (np. `run-k01b.mjs:168`, `run-k08c-owned-purchase-pin.mjs:132`, `run-k05b-units.mjs`). Skutek: w produkcji `reguly()` rzuca (`k01b-reguly.ts:55`), więc już dziś ścieżka `built > 0` nie ma działającego portu reguł.
- `K06B buildingOwnedLevel` (potrzebny do poziomu) to delegat `niePodpiete` w `src/controller/cityPanelK06bDelegates.ts:60` (rzuca przy wywołaniu). Istnieje za to lokalne `buildingOwnedLevelFromDto` w `src/ui/cityPanel/k04-buildings.ts:27`, ale nie jest podpięte pod `k08b-deps`.
- Współczynnik: `econParams` jest w `GameData` jako `unknown` (`k05b-host.ts:122`). Odczyt `readBuildingResourceUpkeepRatio` to reguła gry (web `game/economy-upkeep.ts:691`). Zgodnie z P5.13 nie może być liczona w UI; musi przyjść z portu reguł (kontroler) albo z DTO. Nie sprawdzałem, czy DTO silnika (Rust) niesie `utrzymanie_surowce_wspolczynnik`; to do potwierdzenia przez FC.

Wniosek: poprawny port pkt 3 wymaga zmian w `src/controller/**` (wiring `ustawRegulyKontrolera` i `cityPanelK06bDelegates.ts`), co jest poza allowlistą r3 (dopisek r3 obejmuje k01b-r.ts, k01b-reguly.ts, k08b-*, gen-k08b-port.mjs, verify-k08b-copies.mjs, locales i testy). Zgodnie z dispatchem („jeśli brakujące API wymaga zmian silnika lub mostu — zgłosić BLOCK, nie obchodzić”) nie dodaję sygnatury `city` w k01b-r.ts bez wykonawcy: port z ignorowanym argumentem byłby atrapą zgodności (harness owned podaje stałą `buildingResourceUpkeep: () => ({ drewno: 2 })`, więc różnica dla poziomów ≠ 1 i innego współczynnika byłaby niewidoczna).

## BLOKADA 2 — bramka generatora jest czerwona już na HEAD (przed zmianą)

Partia `owned` jest generowana (`gen-k08b-port.mjs --batch owned`, pin twardo wpisany `edb8fb56` w `k08b-subs.mjs`). Pomiar na bazie (bez zmian):

- `verify-k08b-copies.mjs --pin-dir pin-edb8fb56 --batch owned`: rc=1, **16 różnic**, np. `FAIL COVER: renderBuildingsOwnedRightPanel zakres portu 9661-9677 != pin 9661-9676`, `FAIL TEXT: renderBuildingsOwnedRightPanel różni się od pinu od linii 1`.
- `--batch rail`: rc=1, **24 różnice**, np. `FAIL TEXT: withW4TabCard różni się od pinu od linii 1 (port: "export function withW4TabCard(", pin: "")`.
- Nagłówki bloków `k08b-owned.ts` mówią `pin 9b019a7d8`, a bramka oczekuje `edb8fb56`. Baza generatora/bramki jest więc niespójna z samym portem. Regeneracja partii `owned` na 07d2fbd72 nie da wyniku zielonego bramki, dopóki ta niespójność nie zostanie zbadana i naprawiona. To nie jest pominięte: nie wiem jeszcze, które z 16/24 różnic są błędem bramki, a które portu.

Uwaga: polecenie `verify-k08b-copies.mjs` bez `--pin-dir` nie działa (ścieżka `tools/verify-k08b-copies.mjs` nie istnieje; właściwa to `tools/dom-harness/`), stąd pierwszy pomiar rc=1 był błędem wywołania, nie wynikiem; właściwy pomiar podany wyżej.

## Co nie zostało zrobione i dlaczego

- Label `buildingGroupDisplayLabel` (pkt 2) jest wykonalny po stronie frontendu, ale bez pkt 1 port nie jest 1:1, a regeneracja `owned` jest zablokowana BLOKADĄ 2. Częściowa zmiana ręczna bloku `// pin …` byłaby FAIL bramki, a zmiana poza blokiem nie przeszłaby COVER.
- Przeniesienie zakresów harnessu `run-k08c-owned-purchase-pin.mjs` na 9711-9783 (tools/** w allowliście) nie zostało wykonane: harness z nowym zakresem wykonałby pin-exec z odwołaniem do `buildingGroupDisplayLabel`, którego port nie eksportuje, i wymagałby decyzji z BLOKADY 1 (atrapa reguł).
- Pin CI 9b019a7d dla czterech harnessów K08C pozostaje bez zmian (`.github/**` wymaga decyzji o konfiguracji).

## TESTY

PRZED = PO (brak zmian kodu). Wyniki z 2 pomiarów w tej rundzie:

| Komenda | Wynik |
|---|---|
| run-k08c-wiring / praca-pin / podzial-pin, pin 07d2fbd72 | rc=0, 28/28, 26/26, 20/20 |
| run-k08c-owned-purchase-pin, pin 07d2fbd72 | rc=2, BLAD-HARNESU (zakres 9504-9575) |
| te same trzy + owned, pin 9b019a7d (CI) | rc=0, 28/28, 26/26, 20/20, 61/61 |
| verify-k08b-copies --batch owned, pin edb8fb56 | rc=1, 16 różnic (baza, przed zmianą) |
| verify-k08b-copies --batch rail, pin edb8fb56 | rc=1, 24 różnice (baza, przed zmianą) |

Nie uruchamiano w tej rundzie: `node --test`, `check-new-code-en.mjs`, `git diff --check` (brak zmian kodu, nie ma czego sprawdzać). Cargo i Tauri: nie uruchamiano.

## BLOKADY

1. BLOKADA 1: port reguł upkeep z poziomem i współczynnikiem nie ma wykonawcy w produkcji (`ustawRegulyKontrolera` bez wywołania w `src/`; `buildingOwnedLevel` to `niePodpiete` w `src/controller/cityPanelK06bDelegates.ts:60`). Wymaga allowlisty `src/controller/**` lub decyzji, że wiring jest poza tematem.
2. BLOKADA 2: bramka `verify-k08b-copies` jest czerwona na bazie (16 różnic owned, 24 rail), a nagłówki bloków wskazują inny pin niż bramka. Regeneracja partii owned nie przejdzie bramki bez naprawy bazy.
3. Pin CI 9b019a7d dla czterech harnessów K08C pozostaje; zmiana wymaga decyzji o CI.

## DECYZJA potrzebna od właściciela / orkiestratora

- Czy dopuścić `src/controller/cityPanelK06bDelegates.ts` i wiring `ustawRegulyKontrolera` (kontroler) do zakresu tematu, albo przyjąć odstępstwo `owned` pkt 1 i 3 w `tools/dom-harness/i18n-web-divergence.json` (decyzja właściciela, nie agenta).
- Czy naprawić najpierw bazę `verify-k08b-copies`/`k08b-subs.mjs` (edb8fb56 vs 9b019a7d8 w nagłówkach), jako osobny temat lub pierwszy krok rundy 4.

## RUNDY

3/10 (ten raport). Runda 1 BLOCK (zakres allowlisty), runda 2 BLOCK (brak API/plików poza dopiskiem), runda 3 BLOCK (BLOKADY 1 i 2, powyżej). Powtórne rundy bez decyzji z DECYZJI nie zmienią wyniku: każda runda bez zmiany allowlisty lub wiringu kończy się tym samym BLOCK.

NASTĘPNY KROK: orkiestrator/właściciel rozstrzyga DECYZJĘ (allowlista `src/controller/**` albo odstępstwo; kolejność naprawy bramki). Dopiero po decyzji Operator runda 4 wykonuje: label + `sumOwnedBuildingsResourceUpkeep(built, data, city)` w k01b-r/k01b-reguly, regenerację owned z pinu 07d2fbd72, przeniesienie zakresów harnessu na 9711-9783 i pomiar PO. Evaluator/FC dopiero po rundzie 4.

DEPLOY/PUSH: NIE WYKONANO
