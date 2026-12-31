# 10-operator-r1 — R-CLAUDE-D5-I18N-EN-GB-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-GB-20261224
GOAL: każdy angielski tekst widoczny dla gracza ma pisownię brytyjską, a krótki test pilnuje tego w nowych tekstach.
BAZA: 7ad1707bbed9eaf22910e412b9037ff3f5ac9bd5 (gałąź poz. 62, te same pliki)
GAŁĄŹ / WORKTREE: claude-wip/d5-en-gb, /tmp/claude-0/s/978716030049/scratchpad/wt-en-gb (nie usuwany)
ZMIANY/COMMIT: commit kodu `8a2b74baf` (po poprawce `--amend`, patrz niżej); ten raport w osobnym commicie na tej samej gałęzi.

## 1. Zakres i wynik (G1–G6)

- G1 — PASS. Przejrzana cała lista unikalnych słów z wartości `locales/en` (2037 słów małymi literami; lista w `scratchpad/en-gb/PRZED-words.tsv`, po zmianie `POST-words.tsv`). Znalezione formy amerykańskie w wartościach: `Labor/labor`, `Defense/defense`, `Armor`, `civilization(s)/CIVILIZATION(S)`, `catalog`. Pozostałe kandydaty z listy dyspozycji (`favour`, `colour`, `honour`, `centre`, `neighbour`, `grey`, `travelled`, `realised`, `Armour`, `Labour`, `Defence`, `favourable`) są już w pisowni brytyjskiej. Nie występują w wartościach: `vassalization` (przykład z dyspozycji), `program`, `colour`, `analyze`, `organize`, `realized`. Zmiany tylko w wartościach, klucze, zmienne `{ $... }`, komentarze `#` i `locales/pl` bez zmian.
- G2 — PASS. Program porównujący przed/po (`scratchpad/en-gb/verify-g2.mjs`): 123 zmienione linie, 127 różnic słów, 0 różnic spoza listy par, liczba linii i tokenów bez zmian. `locales/pl` nie zmieniony (`git status`).
- G3 — PASS-WITH-NOTES. Widoczne teksty EN w `src-tauri/frontend-v2/src` idą przez `t()` z locales; nie znaleziono zaszytych widocznych literałów z formami amerykańskimi. Zmieniona zostaje tylko oczekiwana treść EN w testach i harnessie (pkt 3). Nie zmieniono: identyfikatorów (np. pola Rust `civilization`, klucze `armor`/`labor` w danych), komentarzy, komunikatów `assert` i nazw testów (np. `civilization is valid`), bo nie są widoczne dla gracza. Zostawione świadomie: komentarz `EN: "LABOR SPLIT"` w `src-tauri/frontend-v2/src/ui/empireDetailPanel.ts:696` (etykieta nie istnieje w locales); tytuł testu `i18n-dto-marker.test.mjs:45` z „civilizations”.
- G4 — PASS. Nowy test `src-tauri/frontend-v2/src/i18n/i18n-en-gb.test.mjs` (57 linii razem z listą, 69 par, bez słownika zewnętrznego, bez wyjątków). Sprawdza całe słowa we wszystkich wartościach `locales/en/*.ftl`; komunikat: plik:linia, klucz, słowo, poprawna forma. Drugi test: `laboratory`, `size`, `raise`, `defensive` nie są trafieniami; `Labor`, `LABOR`, `civilizations`, `Defense` dają poprawną formę z zachowaniem wielkości liter. Mutacja: w `locales/en/common.ftl:15` wstawiono `Labor and Defense` → test CZERWONY (`common.ftl:15 key "tile-yield-food" word "Labor" -> use "Labour"`, `... "Defense" -> use "Defence"`); plik przywrócony z kopii, `cmp` zgodny, test zielony.
- G5 — PASS. Zaktualizowane oczekiwane teksty EN: `tools/i18n-plural-odmiana.test.mjs` (linie 60, 263: `civilisations`, `civilisation`) oraz `tools/dom-harness/i18n-dto-marker.test.mjs` (linie 40, 51: `civilisations available`, `Normal civilisation parameters`; linia 40 też: komunikat `assert` przetłumaczony z polskiego na angielski, bo nowy kod musi być po angielsku i to ta sama linia). Porównania nie są poluzowane.
- G6 — NIE WYKONANO (CI po pushu, przez dział; nie jest to powód DECISION_REQUIRED).

## 2. Pomiar PRZED / PO (wartości `locales/en`, bez placeholderów)

| Para (US → UK) | Zamian w wartościach |
|---|---|
| armor → armour | 2 |
| defense → defence | 8 (2 wystąpienia zmiennej `{ $defense }` zostają nietknięte) |
| labor → labour | 15 |
| civilization → civilisation (w tym CIVILIZATION) | 79 |
| civilizations → civilisations | 21 |
| catalog → catalogue | 2 |
| **razem** | **127 w 123 liniach, 15 plikach** |

- Przed: 127 form amerykańskich w wartościach (wg licznika z listą), po: 0 (wymusza test G4).
- Unikalne tokeny słów w wartościach: 2826 → 2821. Usunięte formy: Armor, Defense, Labor, catalog, civilization(s), CIVILIZATION(S), Civilization(s), civilization's, defense, labor. Dodane: Armour (już był), Defence (już był), Labour (już był), catalogue, civilisation(s), CIVILISATION, Civilisation(s), civilisation's.
- Pozostałe tokeny „-or/-er/-ize”, np. `counter`, `error`, `filter`, `parameter`, `size`, `raise`, to poprawny angielski w obu odmianach i nie są zmieniane.

## 3. Zmienione pliki (commit `8a2b74baf`)

- `locales/en/`: `common.ftl`, `data.ftl`, `newgame.ftl`, `session.ftl`, `ui-cards.ftl`, `ui-cards2.ftl`, `ui-city.ftl`, `ui-city2.ftl`, `ui-city3.ftl`, `ui-diplomacy.ftl`, `ui-empire.ftl`, `ui-hud.ftl`, `ui-notices.ftl`, `ui-panels.ftl`, `ui-panels2.ftl`.
- `src-tauri/frontend-v2/src/i18n/i18n-en-gb.test.mjs` (nowy).
- `src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs` (oczekiwane EN, 2 linie).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker.test.mjs` (oczekiwane EN, 2 linie + komunikat `assert` linia 40).
- Nie zmieniano: `gra/`, `locales/pl`, Rust (w `rust-port/i18n` nie ma tekstów EN z tymi formami; testy Rust nie porównują tekstu EN tej gałęzi), workflow, manifesty pinów (żaden manifest nie zawiera tekstu EN z tymi formami).

Historia commita: pierwszy commit kodu dał 1 trafienie `check-new-code-en` (polski komunikat w zmienionej linii `i18n-dto-marker.test.mjs:40`); poprawiono treść komunikatu na angielską, `git commit --amend` (przed raportem, bez push). Po poprawce ponownie zielone: `i18n-dto-marker.test.mjs` (5/5) i `check-new-code-en` (0 trafień).

## 4. Bramki (wszystkie w `src-tauri/frontend-v2`, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`)

| Bramka | Wynik | Czas real / user |
|---|---|---|
| `npm ci` | rc 0 | — |
| `npm run typecheck` | rc 0 | 4.6 s / 6.1 s |
| `npm run typecheck:harness` | rc 0 | 3.4 s / 4.1 s |
| `npm run check` | rc 0 | 17.0 s / 15.3 s |
| `npm run test:i18n` | 7/7 pass | 0.6 s / 0.3 s |
| `npm run harness:i18n` | WYNIK: PASS (wall 2705 ms, CPU 2738 ms) | 3.3 s / 3.0 s |
| `npm run harness:i18n:mutate` | rc 0; M31, M32 CZERWONE (oczekiwane) | 1m46s / 1m34s |
| `npm run harness:newgame` | rc 0; `run-repin-ui2f-baza: oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0` | 1m17s / 19.6 s |
| `node --test` wszystkich 79 `*.test.mjs` | 79/79 rc 0 | (suma ok. 4 min, pojedyncze pliki w logu `scratchpad/en-gb/all-tests.tsv`) |
| repin `ui2c` (`--web-dir` = `git archive 9b019a7d8 gra/src gra/data`, poza repo) | rc 0, różnic=0, 752 wektory | 33 s / 4.0 s |
| repin `ui3b` | rc 0, różnic=0, BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 | 2m26s / 20.0 s |
| repin `ui3c` | rc 0, różnic=0, 696 przypadków | 39 s / 5.2 s |
| repin `ui3d` | rc 0, różnic=0, 282 kroki | 1m11s / 6.5 s |
| `cargo +1.100.1 test --locked` w `rust-port/i18n` | 6 passed, rc 0 (`CARGO_TARGET_DIR` w worktree, usunięty po bramce) | 5.9 s / 5.3 s |
| `git diff --check` (przed commitem i `--cached`) | rc 0 | — |
| `tools/i18n/check-new-code-en.mjs --base 7ad1707bb --head HEAD --mode error` | 0 trafień, 61 linii dodanych w 3 plikach | — |

Uwagi do czasów: pomiary w tych samych warunkach, na 4 rdzeniach współdzielonych z innymi tematami; porównywalne są czasy user.

## 5. Odstępstwa i ryzyka

- Trailery commita: wiadomość kończy się `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, zgodnie z nagłówkiem atrybucji sesji, a nie z dosłownym wierszem `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Do rozstrzygnięcia przez orkiestratora, jeśli trailer ma być z dispatchu.
- Repin harnessy uruchomione na kopii web `9b019a7d8` wyciągniętej do `scratchpad/en-gb/web-9b019a7d8` (poza repo); `gra/` nie zmieniane.
- Commit kodu nie jest pushowany; CI po pushu (G6) NIE WYKONANO.

## 6. Blokady

Brak. Żadnego punktu nie przekazano jako DECISION_REQUIRED: web nie był potrzebny do rozstrzygnięć, wszystkie decyzje wynikały z rejestru (pisownia brytyjska, poz. 26).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (runda 1, plik `11-evaluator-r1.md`) na commicie kodu `8a2b74baf` i tym raporcie; następnie Obrona i Final Control.
DEPLOY/PUSH: NIE WYKONANO
