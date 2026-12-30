# 11-evaluator-r1 — R-CLAUDE-D5-I18N-EN-GB-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-GB-20261224
GOAL: każdy angielski tekst widoczny dla gracza ma pisownię brytyjską, a krótki test pilnuje tego w nowych tekstach.
OCENIANY COMMIT: 97e91b8b062ec6ae185d23fce98058e8fdf39147 (gałąź claude-wip/d5-en-gb; commit kodu 8a2b74baf; raport Operatora 10-operator-r1.md)
BAZA: 7ad1707bbed9eaf22910e412b9037ff3f5ac9bd5
WERYFIKACJA: własny świeży worktree na 97e91b8b0 (usunięty po ocenie); bramki uruchomione przeze mnie, nie z raportu Operatora.

## 1. Zakres diffu (allowlista)

- `git diff 7ad1707bb 97e91b8b0`: 20 plików, 304+/127-. Wszystkie w allowlist: 15 × `locales/en/*.ftl`, nowy `src-tauri/frontend-v2/src/i18n/i18n-en-gb.test.mjs`, dwa testy z oczekiwanym EN (`tools/i18n-plural-odmiana.test.mjs`, `tools/dom-harness/i18n-dto-marker.test.mjs`), dwa pliki `runs/<ID>/` (00-dispatch, 10-operator-r1).
- Brak zmian w `locales/pl`, `gra/`, Rust (`git diff --name-only | grep .rs` = 0), workflow.
- Zakres: OK.

## 2. Kryteria końca

### G1 — PASS
- Zbiór słów z wartości `locales/en` (bez komentarzy, kluczy i placeholderów `{ ... }`): 2820 unikalnych tokenów (w tym samym filtrze). Sprawdzone wzorce: `-ize/-ise`, `-yze`, `-our`, `-ogue`, `-tre`, `-ll-ed/-ing`, `gray`, `dialog`, `license`, `cheque`, `aluminum`, `mold`, `plow`, `skeptic`, `fulfill/enroll`, `-ence`, `program`.
- Pozostałe formy amerykańskie w `locales/en` są tylko w komentarzach lub kluczach (nie są tekstem gracza): `data.ftl:2` (komentarz „Rust catalog”), `newgame.ftl:165` (komentarz „civilizations”), `session.ftl:9` (klucz `start-catalog-read`).
- Lista z dispatchu jest pokryta. Brak dodatkowych trafień w wartościach.

### G2 — PASS
- Każda z 123 zmienionych linii `locales/en` jest wynikiem mapy US→UK (whole word, zachowana wielkość liter, z pominięciem `$zmiennych`) zastosowanej do linii przed zmianą: 119 linii zgodnych automatycznie. 4 pozostałe (`tile-yield-labor`, `hctp-atak-attack-obrona-defense`, `ahd-armor`, `uph-defense`) to artefakt mojego skryptu, który ruszał też klucz zawierający to słowo; po ręcznym sprawdzeniu: zmienia się wyłącznie wartość, klucz zostaje.
- Liczba linii i tokenów bez zmian; `$zmienne` i klucze bez zmian; `locales/pl` bez zmian (`git diff --quiet` rc 0).
- Zamiany: civilization→civilisation 59, Civilization→Civilisation 15, CIVILIZATION→CIVILISATION 5, civilizations→civilisations 19, Civilizations→Civilisations 2, Defense→Defence 6, defense→defence 2 (wartości), Labor→Labour 15, Armor→Armour 2, catalog→catalogue 2. Razem 127. Zgodne z tabelą Operatora.

### G3 — FAIL
Widoczny dla gracza angielski tekst poza `locales/en`, z pisownią amerykańską, nie został ujednolicony ani wypisany z powodem. Raport Operatora (G3 PASS-WITH-NOTES, „nie znaleziono zaszytych widocznych literałów”) jest w tym punkcie błędny. Szczegóły w ustaleniach 1 i 2.

Ścieżka widoczności: `src/controller/newGameQueries.ts` / `newGameCatalog.ts` rzucają `Error(...)` z angielskim tekstem → `src/ui/newGameFlow.ts:2591-2594` → `t('ng-load-error', { message })` → `locales/en/newgame.ftl:24`: „Could not read the start data from the engine: { $message }”. Gracz widzi ten tekst na ekranie błędu nowej gry.

### G4 — PASS
- `src-tauri/frontend-v2/src/i18n/i18n-en-gb.test.mjs`: 57 linii razem z listą (limit 80), bez słownika zewnętrznego, bez listy wyjątków.
- Dopasowanie po całych słowach, bez rozróżniania wielkości liter; placeholdery `{ ... }` i komentarze pomijane. Komunikat: plik:linia, klucz, słowo, poprawna forma.
- Testy: `node --test src/i18n/i18n-en-gb.test.mjs` → 2/2 pass. Drugi test sprawdza, że `laboratory size raise defensive` nie są trafieniami.
- Mutacja (moja): dopisanie do `locales/en/common.ftl` linii `mut-x = Labor and Defense and civilization` → test CZERWONY z trzema trafieniami (`common.ftl:82 key "mut-x" word "Labor" -> use "Labour"`, „Defense” → „Defence”, „civilization” → „civilisation”). Plik przywrócony, `cmp` zgodny z 97e91b8b0.

### G5 — PASS-WITH-NOTES (jedna pozycja do poprawy, ustalenie 3)
- `tools/i18n-plural-odmiana.test.mjs` (linie 60, 263) i `tools/dom-harness/i18n-dto-marker.test.mjs` (linie 40, 51): zmienione tylko oczekiwane teksty EN; porównania nie są poluzowane. Komunikat `assert` w linii 40 przetłumaczony z polskiego na angielski (zgodnie z regułą kodu EN).
- Pominięty manifest z oczekiwanym EN: ustalenie 3.

### G6 — NIE WYKONANO (CI po pushu, przez dział). Nie jest powodem DECISION_REQUIRED.

## 3. Bramki uruchomione przeze mnie (świeży worktree, `src-tauri/frontend-v2` po `npm ci`)

| Bramka | Wynik |
|---|---|
| `npm ci` | rc 0 |
| `npm run typecheck` | rc 0 |
| `npm run test:i18n` | 7/7 pass |
| `node --test src/i18n/i18n-en-gb.test.mjs` | 2/2 pass |
| `node --test tools/i18n-plural-odmiana.test.mjs tools/dom-harness/i18n-dto-marker.test.mjs` | 10/10 pass |
| `npm run harness:i18n` | WYNIK: PASS (wall 2506 ms, CPU 2733 ms) |
| `npm run harness:newgame` | `run-repin-ui2f-baza: oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0` |
| `npm run check` | rc 0 |
| `node --test` (i18n + newGameCatalog + newGameQueries) | 39/39 pass |
| `node tools/i18n/check-new-code-en.mjs --base 7ad1707bb --head HEAD --mode error` | 0 trafień, 61 linii w 3 plikach |
| `cargo +1.100.1 test --locked` w `rust-port/i18n` | 6 passed, rc 0 |
| `git diff --check` (7ad1707bb..HEAD, bez dyspozycji) | rc 0 |

Nie powtórzone przeze mnie: pełne 79 × `node --test`, `harness:i18n:mutate`, repin ui2c/ui3b/ui3c/ui3d (Operator podaje wyniki; zmiany w tych obszarach są tylko pisowniowe). Powtórzenie po poprawce ustalenia 1 jest konieczne.

Wszystkie worktree i `.target` zostały usunięte po bramkach (mój worktree usunięty; worktree Operatora `wt-en-gb` nietknięty, ten raport nie jest commitowany).

## 4. Ustalenia (do naprawy w rundzie 2, to samo ID i gałąź)

1. **G3, widoczne błędy ładowania nowej gry, pisownia US (important).** Plik `src-tauri/frontend-v2/src/controller/newGameCatalog.ts`: linie 176–180 (etykieta `civilization matrix cell`, używana w komunikatach `invalid ${label}`), 214, 217, 221, 224, 226, 310, 410, 420, 422, 428, 432, 546, 552. Plik `src-tauri/frontend-v2/src/controller/newGameQueries.ts`: linie 94, 124, 132, 135, 138, 142, 146, 150, 154, 158, 162, 166, 174, 181, 189, 194 (słowa „Rust catalog”, „civilization”). Poprawka: w prozie zamienić `civilization`→`civilisation`, `catalog`→`catalogue` (jak w locales), a identyfikatory kodu w komunikatach (`civilizationId`, `civilizationName`, `civKey`, nazwy zmiennych i pól) zostawić. Równolegle zsynchronizować asercje tekstowe, które dopasowują te komunikaty: `src-tauri/frontend-v2/src/controller/newGameCatalog.test.mjs` linie 602, 631, 666, 667, 668, 669, 673 (regexy `/…civilization…/`) oraz ewentualne asercje w `newGameQueries.test.mjs`. Potem powtórzyć `npm run test:i18n`, `node --test src/controller/newGameCatalog.test.mjs src/controller/newGameQueries.test.mjs`, `npm run harness:newgame`, `check-new-code-en`. Skorygować w raporcie zdanie G3 Operatora.

2. **G3, teksty Rust poza allowlistą nie są wypisane (important, raport).** Dispatch wymaga, by Rust niezmieniany (poza testami porównującymi EN) był wypisany. Brak wypisu w 10-operator-r1.md. Widoczne prawdopodobnie przez ten sam kanał błędów (do potwierdzenia przy poprawce): `rust-port/engine/src/bridge.rs` linie 643, 735, 757, 1060, 2313 (`…civilizations…`, `…civilization keys…`); `rust-port/engine/src/domain/types.rs` linie 77, 84, 90, 94, 97, 103, 107, 294 (`civilization … already exists` i pokrewne). Poprawka: w 11/12/13 lub w raporcie Operatora dodać jawną listę „Rust, nie zmieniono, poza allowlistą, powód: …” z tymi liniami, albo zgłosić osobny temat poza tym zakresem. Bez zmian w kodzie Rust w tym temacie.

3. **G5, przestarzały oczekiwany tekst EN w manifeście (medium).** `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json:104`, pole `dowod`: „EN baseline „Stone Age — civilizations available: 15”” — po zmianie test `tools/dom-harness/i18n-dto-marker.test.mjs:40` oczekuje „civilisations”. Poprawka: w tym polu zamienić `civilizations` na `civilisations`.

Brak innych ustaleń w zakresie tematu. Obserwacja niewymagająca zmiany: trailery commitów (`Co-Authored-By: Claude Haiku 5.5`, `Claude-Session`) zgodne z atrybucją sesji.

## 5. Blokady

Brak. Ustalenia 1–3 są do wykonania przez Operatora w tej samej gałęzi; nie wymagają decyzji właściciela (web nie jest potrzebny).

RUNDY: 1/5 (ostatni werdykt: FAIL; decyzja: brak)
NASTĘPNY KROK: Operator, runda 2 na claude-wip/d5-en-gb: poprawki 1–3 (ta sama gałąź, to samo ID), potem Evaluator r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
