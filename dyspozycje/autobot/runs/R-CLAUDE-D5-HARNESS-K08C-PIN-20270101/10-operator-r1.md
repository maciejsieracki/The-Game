# 10-operator-r1 — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101
GOAL: Poz. 205: harness run-k08c nie uruchamia się na dostępnych pinach (uwaga FC kodh): przywrócić go na pin web 07d2fbd72.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8cp, gałąź claude-wip/d5-k8cp, baza 2e961d752e. Commit: SHA w polu `commit` wyniku (jeden commit tematu). Allowlista: src-tauri/frontend-v2/tools/dom-harness/ (pin-relocate.mjs nowy; run-k08c-wiring.mjs, run-k08c-praca-pin.mjs, run-k08c-podzial-pin.mjs, run-k08c-owned-purchase-pin.mjs zmienione). Bez zmian gra/, bez zmian CI (.github/), bez zmian src/, bez zmian i18n-web-divergence.json.

## K1 — odtworzenie błędu PRZED zmianą (pin 07d2fbd72, git archive gra/src gra/data)

Komenda: `node tools/dom-harness/<harness>.mjs --pin-dir <pin-07d2fbd72>` (z katalogu src-tauri/frontend-v2)

- run-k08c-wiring: `FAIL pin.bounds.cities | pin game/cities.ts:430-431 = MIN 50 / MAX 100` (rc=1). Przyczyna: stałe MIN/MAX są na liniach 432-433 w pinie 07d2fbd72; harness zakładał numery linii z pinu 9b019a7d8.
- run-k08c-praca-pin: `BLAD-HARNESU: zakres buildPracaDetailCard 5040-5112 nie pasuje do pinu` (rc=2). W 07d2fbd72 funkcja jest na 5129 (przesunięcie +89); zakres buildTopBarPracaDetailCard 5870 → 5959.
- run-k08c-podzial-pin: `BLAD-HARNESU: zakres renderPodzialPracy 5212-5288 nie pasuje do pinu` (rc=2). W 07d2fbd72 na 5301.
- run-k08c-owned-purchase-pin: `BLAD-HARNESU: zakres renderBuildingsOwned 9504-9575 nie pasuje do pinu` (rc=2). W 07d2fbd72 na 9711.

Pin 9b019a7d (pin CI repin-ui3-9b019a7d): wszystkie cztery zielone przed zmianą (28/28, 26/26, 20/20, 61/61).

## Zmiana

1. Nowy `tools/dom-harness/pin-relocate.mjs`: `relocateRange` szuka początku zakresu po literale (musi wystąpić dokładnie raz w pliku), zachowuje długość zakresu (linia końca przesunięta o tę samą deltę musi być `}`), `anchorLine` przesuwa kotwice o deltę ich zakresu. Zmieniona długość funkcji nie jest dopasowywana po cichu: kończy się czerwonym checkiem.
2. `run-k08c-wiring.mjs`: granice MIN/MAX szukane przez `indexOf` literału MIN, MAX musi być w następnej linii.
3. `run-k08c-praca-pin.mjs`, `run-k08c-podzial-pin.mjs`, `run-k08c-owned-purchase-pin.mjs`: zakresy przez `relocateRange`, kotwice przez `anchorLine`. Liczba i treść asercji bez zmian (te same literały, te same `check`).

Nie osłabiono asercji: żaden check nie został usunięty ani zluzowany; zmieniło się tylko to, skąd brana jest linia startu.

## TESTY — po zmianie

| Harness | pin 07d2fbd72 | pin 9b019a7d (CI) |
|---|---|---|
| run-k08c-wiring | rc=0, 28/28 zgodnych (przed: rc=1, 27/28) | rc=0, 28/28 |
| run-k08c-praca-pin | rc=0, 26/26 (przed: rc=2) | rc=0, 26/26 |
| run-k08c-podzial-pin | rc=0, 20/20 (przed: rc=2) | rc=0, 20/20 |
| run-k08c-owned-purchase-pin | **rc=2, BLAD-HARNESU zakres renderBuildingsOwned nie pasuje (przed: to samo)** | rc=0, 61/61 |

- `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs`: 339 testów, 334 pass, 0 fail, rc=0.
- `node tools/check-dom-harness-ci.mjs`: ok (62 pliki z CI, 20 run-*.mjs poza CI z wejściem).
- Mutacje (baza vs po zmianie, pin 9b019a7d): `mutate-k08c-podzial` 10/10 ZABITA (rc=0); `mutate-k08c-wiring` 13/14 ZABITA, 1 błąd `BLAD-MUTANTA order-stored-dropped | from wystąpień=0` — identycznie przed zmianą; `mutate-k08c-literals --batch owned` 36 zabitych, 1 przeżył (uzasadniony), rc=1 — identycznie przed zmianą. Brak regresji.
- `git diff --check`: czysto.
- Bramka języka (diakrytyki PL w dodanych liniach, `git diff -U0`): 0 trafień po przepisaniu komentarzy na angielski. Uwaga: uruchomiłem tylko sprawdzenie diakrytyków na diffie, nie pełny `tools/i18n/check-new-code-en.mjs` (wymaga zakresu commitów).
- Dyski: pinów tymczasowych (scratchpad/pin-*) nie usuwam w tym raporcie do czasu sprzątania po bramkach; worktree tematu zostaje.
- Cargo: nie uruchamiano (zmiany tylko w JS harnessu). Natywna aplikacja Tauri: nie uruchamiana.

## BLOKADY

1. **run-k08c-owned-purchase-pin na pinie 07d2fbd72 nadal czerwony (K2 niespełnione).** Web 07d2fbd72 zmienił funkcję `renderBuildingsOwned` (gra/src/ui/cityPanel.ts, pin 07d2fbd72:9711-9781, 73 linie vs 72 w 9b019a7d:9504-9575):
   - pin 07d2fbd72:9727 (wersja zapisu z 9b019a7d:9522): `summary.textContent = isEmpty ? \`${grupaLabel} —\` : \`${grupaLabel} (${ids.length})\`` z `const grupaLabel = buildingGroupDisplayLabel(grupa);` (linie 56-57 diffu) — zmiana tekstu dla gracza: w 9b019a7d etykieta to surowe `grupa`;
   - pin 07d2fbd72: `sumOwnedBuildingsResourceUpkeep(built, data, city)` (linie 22 i 38 diffu) — inna sygnatura wywołania niż w 9b019a7d.
   Port (src-tauri/frontend-v2/src/ui/cityPanel/k08b-owned.ts i pokrewne) odpowiada wersji 9b019a7d. Zgodność z webem wymaga zmiany kodu portu w `src-tauri/frontend-v2/src/`, a ten katalog NIE jest w allowliście tematu (tools/**, .github/** pin/krok, katalog runu). Nie zmieniałem go. Alternatywa (odstępstwo zatwierdzone w tools/i18n-web-divergence.json) wymaga decyzji właściciela, nie agenta.
   Odpowiedź na pytanie „czy jak w webie”: web rozstrzyga (pin 07d2fbd72:9727 i :9722-9724 są jednoznaczne), więc wg dispatchu port ma iść za webem. To jest zakres poza allowlistą tematu.
2. CI nie zmieniałem: run-k08c-wiring, run-k08c-podzial-pin, run-k08c-praca-pin, run-k08c-owned-purchase-pin w `.github/workflows/frontend-v2.yml` (job „K-series harnesses B”) nadal dostają pin repin-ui3-9b019a7d (web-pins.tsv). Dispatch K3 („krok i pin zgodne ze strażnikami”) jest spełniony przy obecnym pinie; przełączenie pinu CI na 07d2fbd72 to decyzja o konfiguracji CI (web-pins.tsv, strażniki), poza allowlistą.

## DECYZJA potrzebna od właściciela (nie rozstrzyga web)

Czy: (a) rozszerzyć allowlistę tematu o `src-tauri/frontend-v2/src/ui/cityPanel/` (k08b-owned) i dopasować port do 07d2fbd72 dla `renderBuildingsOwned` (etykieta `buildingGroupDisplayLabel`, sygnatura upkeepu), czy (b) zostawić owned-purchase na pinie 9b019a7d, a punkt K2 dla tego harnessu uznać za zrealizowany tylko na pinie CI. Uwaga: to, czy etykieta grupy ma być z `buildingGroupDisplayLabel`, rozstrzyga web, nie właściciel; właściciel decyduje tylko o zakresie allowlisty i o tym, czy zmiana portu wchodzi w ten temat.

## RUNDY

1/10 (ten raport). Status BLOCK ze względu na blokadę 1 (zakres allowlisty), nie ze względu na błąd harnessu: trzy z czterech harnessów przywrócone na 07d2fbd72, bez osłabienia asercji.

NASTĘPNY KROK: właściciel (lub orkiestrator) rozstrzyga zakres allowlisty dla k08b-owned (decyzja w sekcji DECYZJA). Po decyzji (a): Operator runda 2 zmienia port, a run-k08c-owned-purchase-pin wraca na zielono na 07d2fbd72. Po decyzji (b): zamknąć K2 dla owned-purchase na pinie CI i wznowić Evaluator/Final Control dla reszty.

DEPLOY/PUSH: NIE WYKONANO
