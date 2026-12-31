# 26-operator-r5 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) wpięte w CI po EXIT 0 z jawną tabelą odstępstw z rejestru (także szablony Fluent), mutacje czerwieni, wskazanie plik:linia.
ZMIANY/COMMIT: Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-hkb`, gałąź `claude-wip/d5-hkb`, baza HEAD r4 `dca34012af`. Commit r5: patrz pole `commit` w StructuredOutput (nowy commit, bez przepisywania historii). Allowlista (dispatch r5 + r2): 
- `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` — kontrakt szablonów: `wzorzecWebValue` (pola `{ $x }` wolne, powtórzenie = backreference, granice wyrazów), `renderFluent`/`renderSelect` (podzbiór Fluent, selektor liczebnika wg reguł pl: `kategoriaPl`), `applyOdstepstwa` podstawia `value` rejestru renderowane zmiennymi z wyjścia pinu. Tabela `ODSTEPSTWA` dla k07b/k08d-handel/k08d-wealth/k08e: wyłącznie klucze rejestru (`tools/i18n-web-divergence.json`), bez wpisów spoza rejestru; `ods.noDead` = martwy wpis → FAIL.
- `src-tauri/frontend-v2/tools/dom-harness/run-k07b-units.mjs`, `run-k08d-handel-pin.mjs`, `run-k08d-wealth-pin.mjs`, `run-k08e-pin.mjs` — pin → port przez `applyOdstepstwa` w każdym porównaniu, kontrola martwych wpisów. Oczekiwania harnessów bez zmian.
- `src-tauri/frontend-v2/tools/k-odstepstwa.test.mjs` — 7 nowych testów kontraktu (odmiana liczebnika, zmienna, liczba w porcie, tekst spoza rejestru, granice wyrazów, webValue kończący się zmienną, renderFluent).
- `.github/workflows/frontend-v2.yml` — krok „K-series harnesses B”: dopisane `run-k07b-units`, `run-k08d-handel-pin`, `run-k08e-pin` (actionlint EXIT 0).
- `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json` — usunięto wpisy k07b, handel, k08e (wpięte w CI); wealth pozostaje z opisem stanu i decyzji.
- Katalog runu: ten plik.
- Brak zmian w `gra/`, `src/`, `locales/` (port 1:1 wealth wycofany, patrz BLOKADY 2). Brak zmian w `src-tauri/frontend-v2/src/`.

PRZED / PO (pin 9b019a7d8 z `git archive gra/src gra/data`, `--pin-dir`):
- run-k07b-units: PRZED EXIT 1 (1 rozbieżność z 353; `k07b-p1-grozi-bunt`); PO EXIT 0.
- run-k08d-handel-pin: PRZED EXIT 1 (30/36); PO EXIT 0 (37/37).
- run-k08e-pin: PRZED EXIT 1 (41/54); PO EXIT 0 (55/55; w tym `ods.noDead`).
- run-k08d-wealth-pin: PRZED EXIT 1 (45/53); PO EXIT 1 (46/54). Patrz BLOKADY 2.
- Czas: nie mierzono (zadanie r5 wymagało pomiaru wyników PRZED/PO).

TESTY:
- Mutacja zmiennej (harness, zweryfikowana): `locales/pl/ui-city2.ftl` `k07b-p1-grozi-bunt-revoltgraceremai-tu` — dopisany znak po `{ $revoltGraceRemai }` → `run-k07b-units` EXIT 1 (DIFF renderSpoleczenstwo [bunt]); plik przywrócony, `git status` locales czysty.
- Mutacja tekstu spoza rejestru (harness, zweryfikowana przez wealth): etykieta „Równowaga W” (pin) vs „Procent równowagi” (port) — brak wpisu rejestru → harness czerwony, mimo że pozostałe szablony tej karty są podstawione.
- Mutacja liczby i odmiany (jednostkowa, `k-odstepstwa.test.mjs`): `≈ 24 osób` → `≈ 24 osoby` (few) przy `≈ 25 osoby` w porcie → różnica; `≈ 1 osób` → `≈ 1 osoba`; `≈ 5 osób` bez zmiany. Wynik: 12/12 testów pliku, EXIT 0.
- `node --test tools/*.test.mjs`: 227 testów, pass 222, fail 0, skipped 5 (EXIT 0).
- `npm run check`: EXIT 0. `npm run test:i18n`: EXIT 0 (przed ostatnią zmianą wealth; po wycofaniu zmiany locales: `npm run check` EXIT 0).
- `node tools/check-dom-harness-ci.mjs`: ok (wpięte w CI 54; poza CI z wpisem 27).
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0. `git diff --check`: EXIT 0.
- Harnessy wpięte w CI (K-series B) po r5, wszystkie EXIT 0: run-k06b-units, run-k09a-pin (73/73), run-k08c-praca-pin (26/26), run-k07b-units, run-k08d-handel-pin (37/37), run-k08e-pin (55/55).
- Cargo: nie używany (brak `.target` do usunięcia). Tauri nie uruchamiano. `npm run build/dev` w `gra/`: nie uruchamiano.

BLOKADY:
1. Poz. 145 NIEDOMKNIĘTA dla k08d-wealth-pin: 8 z 54 porównań czerwonych (karta „i szczegóły” i `buildWealthDetailCard`). Rozbieżności pin vs port (pin: gra/src/ui/cityPanel.ts, port: src-tauri/frontend-v2/src/ui/cityPanel/k08d-wealth.ts + locales/pl/ui-city3.ftl):
   - etykieta „Równowaga W” (cityPanel.ts:5013) vs „Procent równowagi” (ui-city3.ftl:308, `k08d-wealth-rownowaga-w`) — brak wpisu rejestru dla etykiety; termin „Procent równowagi” jest zatwierdzony w rejestrze tylko dla wzoru `k08d-wealth-rownowaga-w-utrzymaniebaza-w`, a `i18n-nazwy-z-kodu-tekst.test.mjs:97` pinuje port;
   - „Pula += wpływ z …” (pin) vs „Pula rośnie o wpływ z …” (ui-city3.ftl:315, `k08d-wealth-pula-wplyw-z-daninalblgen`) — brak wpisu rejestru. Poprawka 1:1 sprawdzona lokalnie, ale zmiana łamie bramkę `verify-repin-ui2-copies` (KBLOK CONTENT k08d/wealth) — wycofana;
   - kroki algorytmu w karcie „i szczegóły” (pin: „W < cap … pula −= próg, pula ×= zachowanie po awansie”; port: „W < limit … pula maleje o próg, pula mnoży się przez zachowanie po awansie”) — brak wpisów rejestru; po poprawce dwóch powyższych pierwsza rozbieżność nadal leży w tym kroku, liczba kolejnych nieustalona.
2. DECYZJA WŁAŚCICIELA (nie da się rozstrzygnąć z webu: web daje tekst pinu, ale port ma zatwierdzone odstępstwa terminologiczne i bramkę blokującą zmianę tego bloku): (a) dopisać do rejestru wpisy dla etykiety „Równowaga W”, kroku algorytmu i „Pula +=” (wtedy harness wymaga tylko zatwierdzonych odstępstw), albo (b) przepiąć blok KBLOK k08d/wealth w `verify-repin-ui2-copies` i wdrożyć port 1:1 (zmiana bramki — poza tym tematem), albo (c) zostawić wealth czerwone poza CI z opisem. Bez tego poz. 145 dla wealth nie zamknie się.
3. Commit trailery: dispatch wymagał `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja sesji systemu to `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano atrybucję sesji, zgodnie z r4 (do potwierdzenia przez orkiestratora).

RUNDY: 5/10 (limit 10 nieosiągnięty; pozostało 5)
NASTĘPNY KROK: Decyzja właściciela z BLOKADY 2 (a/b/c). Po (a): wpisy rejestru dla trzech pozycji wealth, potem ponowny pomiar `run-k08d-wealth-pin` i wpięcie w CI po EXIT 0 + usunięcie z `dom-harness-ci-exceptions.json`. Po (b) lub (c): odpowiednio. Orkiestrator integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO
