# 14-operator-r2 — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101
GOAL: Poz. 205: harness run-k08c nie uruchamia się na dostępnych pinach (uwaga FC kodh): przywrócić go na pin web 07d2fbd72.
ZMIANY/COMMIT: w tej rundzie brak zmian kodu. Commit tylko tego raportu w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8cp, gałąź claude-wip/d5-k8cp (SHA w polu `commit` wyniku). Allowlista dopisku (k08b-owned.ts, locales, testy) nie została użyta, bo port nie da się dokończyć bez plików i API poza dopiskiem (patrz BLOKADA 1). Bez zmian gra/, bez zmian CI, bez push/merge/PR.

## K1 — odtworzenie błędu PRZED zmianą (runda 2, stan gałęzi 52cf50b395)

Piny: web 07d2fbd72 (`git archive` gra/src gra/data do katalogu scratchpad/pin-07d2fbd72), CI 9b019a7d8 (scratchpad/pin-9b019a7d). Katalog roboczy: src-tauri/frontend-v2 worktree tematu.

| Harness | Komenda | Wynik PRZED (pin 07d2fbd72) |
|---|---|---|
| run-k08c-owned-purchase-pin | `node tools/dom-harness/run-k08c-owned-purchase-pin.mjs --pin-dir <pin-07d2fbd72> --tmp-dir <scratchpad>` | `BLAD-HARNESU: Error: zakres renderBuildingsOwned 9504-9575 nie pasuje do pinu`, rc=2 |
| run-k08c-wiring | j.w. | 28/28 zgodnych, rc=0 (naprawione w rundzie 1) |
| run-k08c-praca-pin | j.w. | 26/26 zgodnych, rc=0 (naprawione w rundzie 1) |
| run-k08c-podzial-pin | j.w. | 20/20 zgodnych, rc=0 (naprawione w rundzie 1) |
| run-k08c-owned-purchase-pin (CI pin 9b019a7d) | `--pin-dir <pin-9b019a7d>` | 61/61 zgodnych, rc=0 |

Przyczyna niezmieniona: harness trzyma zakres `renderBuildingsOwned` na liniach pinu 9b019a7d (9504-9575). Na pinie 07d2fbd72 funkcja jest na **9711-9783** (73 linie, było 72), doc-komentarz od 9703.

## Różnice web 07d2fbd72 vs port (plik:linia)

Porównanie `git show 9b019a7d:gra/src/ui/cityPanel.ts` (9500-9578) z `git show 07d2fbd72:gra/src/ui/cityPanel.ts` (9700-9790) oraz port `src/ui/cityPanel/k08b-owned.ts`:

1. pin 07d2fbd72:9766-9767 — `const grupaLabel = buildingGroupDisplayLabel(grupa);` i `summary.textContent` z `grupaLabel` (zamiast surowego `grupa`). Definicja: pin 07d2fbd72:1088-1092, `BUILDING_GROUP_DISPLAY_LABEL = { 'Handel i pieniądz': 'Podatek i pieniądz' }`. Port nie ma tej funkcji ani mapy (grep po `buildingGroupDisplayLabel` i 'Podatek i pieniądz' w src/ i tools/: 0 trafień). Port k08b-owned.ts:67 wciąż używa `${grupa}`.
2. pin 07d2fbd72:9727 i 9749 — `sumOwnedBuildingsResourceUpkeep(built, data, city)` (3 argumenty). Port k08b-owned.ts:47 i :63 woła z 2 argumentami, a `k01b-r.ts:267` ma sygnaturę `(built, data)`.
3. Semantyka wewnątrz tej funkcji też się zmieniła (pin 07d2fbd72:6863-6875): `city?` steruje poziomem budynku (`buildingOwnedLevel(def, city)`) i współczynnikiem `buildingResourceUpkeepRatioForView()` (`readBuildingResourceUpkeepRatio(econParams, cfg.difficulty)`). Port (`k01b-r.ts:267-277`) używa `reguly().buildingResourceUpkeep(def)` bez poziomu i bez współczynnika.
4. `sumOwnedBuildingsUpkeep(built, data, city)` (pin 07d2fbd72:6757) — port wywołuje przez delegat `k08b-deps.ts:16` (`...args`), więc sam argument `city` przechodzi; to jest zgodne.
5. Teksty: web ma literały (`(brak)`, `Budynki w mieście`, `Spichlerz`...), port używa `t(...)`. To nie jest różnica treści przy pl/en (harness porównuje wyrenderowany DOM), więc nie jest blokadą.

## BLOKADA 1 — brak API i plików poza dopiskiem (K2 niespełnione)

Punkty 2 i 3 wymagają:
- rozszerzenia interfejsu reguł `k01b-reguly.ts:26` (`buildingResourceUpkeep(def)` -> `(def, level, ratio)`) oraz jego implementacji (most/silnik: `readBuildingResourceUpkeepRatio`, econParams, difficulty),
- zmiany `k01b-r.ts:267` (`sumOwnedBuildingsResourceUpkeep` z `city`),
- oba pliki są poza allowlistą dopisku (dopisek: tylko `k08b-owned.ts`, klucze locales, testy).

Zgodnie z dispatchem („Jeśli brakujące API (upkeep z city) wymaga zmian silnika lub mostu — zgłosić BLOCK, nie obchodzić”) nie obchodzę tego. Nie zrobiłem częściowego portu (samej etykiety albo samego argumentu `city` w `k08b-owned.ts`): taki port nie byłby 1:1, a harness z atrapami reguł (`buildingResourceUpkeep: () => ({drewno: 2})`, pin-exec używa portowego `sumOwnedBuildingsResourceUpkeep`) zaświecałby zielono mimo realnej różnicy dla poziomów ≠ 1 i innego współczynnika. To byłoby osłabienie K2.

## Co wymaga zmiany poza tą rundą (do decyzji właściciela/orkiestratora)

- Zgoda na rozszerzenie allowlisty o: `src/ui/cityPanel/k01b-r.ts`, `src/ui/cityPanel/k01b-reguly.ts`, oraz most/implementację reguł (miejsce do ustalenia przez FC; poza `src-tauri/frontend-v2/src/ui/cityPanel/` nie wiem gdzie leży implementacja `reguly()` bez dalszego grepa).
- Generator i bramka K08B mają twardo wpisany pin `edb8fb56` i tabelę zakresów dla partii `owned` (`tools/dom-harness/k08b-subs.mjs`); `verify-k08b-copies.mjs` akceptuje markery tylko `edb8fb56|86d510c66|9b019a7d8`, bez `07d2fbd72`. Port `owned` trzeba więc regenerować (`gen-k08b-port.mjs --batch owned`), nie edytować ręcznie (ręczna edycja bloku = FAIL bramki). Wymaga to zmiany `k08b-subs.mjs` (tools/** — dozwolone).
- Harness `run-k08c-owned-purchase-pin.mjs` ma zakresy 9504-9575 / 9661-9677 i kotwice z pinu 9b019a7d; na 07d2fbd72 trzeba przenieść na 9711-9783 i kotwice (allowlista tools/** — dozwolone), ale bez osłabiania asercji.
- Odstępstwo zamiast zgodności (opcja K2 „zatwierdzone odstępstwo z tools/i18n-web-divergence.json”) to decyzja właściciela, nie agenta; dotyczy pkt 1-3 powyżej, a nie tłumaczeń.
- CI: `.github/workflows/frontend-v2.yml` (job „K-series harnesses B”) nadal używa pinu repin-ui3-9b019a7d dla czterech harnessów K08C. Zmiana pinu w CI wymaga decyzji o konfiguracji (web-pins.tsv, strażniki), a owned-purchase na 07d2fbd72 nie przejdzie, dopóki BLOKADA 1 nie jest zdjęta.

## TESTY

- Po tej rundzie: kod nie zmieniony, więc wyniki z tabeli K1 są wynikami „PO” = „PRZED”. Dla 07d2fbd72: owned rc=2 (BLAD-HARNESU), wiring/praca/podzial rc=0. Dla 9b019a7d: owned 61/61 rc=0.
- Bramki node --test, verify-k08b-copies, check-new-code-en nie uruchamiane w tej rundzie (brak zmian kodu; nie ma czego sprawdzać).
- Cargo: nie uruchamiano, CARGO_TARGET_DIR nie tworzony, brak `.target` do usunięcia. Tauri: nie uruchamiano. npm ci: nie wykonywano (node_modules w worktree już istnieje, 49 wpisów).

## BLOKADY

1. Patrz BLOKADA 1 (API reguł upkeep z poziomem/współczynnikiem i pliki poza allowlistą dopisku).
2. Pin CI dla czterech harnessów K08C pozostaje 9b019a7d (poza allowlistą tematu bez decyzji o CI).

## DECYZJA potrzebna od właściciela

Czy rozszerzyć allowlistę o pliki reguł upkeep (k01b-r.ts, k01b-reguly.ts i implementację mostu) i przenieść port `owned` na 07d2fbd72 z regeneracją, czy zamknąć K2 dla owned-purchase odstępstwem zatwierdzonym przez właściciela. Pytanie „czy jak w webie” rozstrzyga web (pin 07d2fbd72:9766 i :6863-6875) i nie jest ono przedmiotem decyzji.

## RUNDY

2/10 (ten raport). Runda 1 BLOCK (zakres allowlisty). Runda 2 BLOCK (brak API/plików poza dopiskiem). Kolejne rundy bez decyzji właściciela nie zmienią wyniku.

NASTĘPNY KROK: orkiestrator/właściciel rozstrzyga zakres allowlisty dla reguł upkeep albo odstępstwo. Po decyzji: Operator runda 3 regeneruje `k08b-owned` z pinu 07d2fbd72, zmienia `k08b-subs.mjs`, przenosi zakresy harnessu i dopiero wtedy uruchamia bramki. Evaluator/FC dopiero po rundzie 3.

DEPLOY/PUSH: NIE WYKONANO
