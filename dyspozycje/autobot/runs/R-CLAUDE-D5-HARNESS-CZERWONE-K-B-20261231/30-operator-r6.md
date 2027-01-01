# 30-operator-r6 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) wpięte w CI po EXIT 0 z jawną tabelą odstępstw z rejestru (także szablony Fluent), mutacje czerwieni, wskazanie plik:linia. Dispatch r6: wariant (a) — różnice karty wealth wynikające z poz. 44 dostają wpisy w `tools/i18n-web-divergence.json` z decyzją w polu `reason`; tekstów portu nie zmieniać; bramek KBLOK nie przepinać.
ZMIANY/COMMIT: Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-hkb`, gałąź `claude-wip/d5-hkb`, baza HEAD `98f8328fc2` (dopisek r6). Commit r6: nowy commit na tej gałęzi, bez przepisywania historii; SHA w polu `commit` StructuredOutput. Allowlista (dispatch r6 = r2 + r5): `src-tauri/frontend-v2/{tools/**,package.json}`, `.github/workflows/frontend-v2.yml`, katalog runu. Zmieniono (7 plików, +12 −9):
- `.github/workflows/frontend-v2.yml` — krok „K-series harnesses B”: dopisany `run-k08d-wealth-pin.mjs` po `run-k08e-pin` (actionlint EXIT 0).
- `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json` — usunięty wpis `run-k08d-wealth-pin.mjs` (harness wpięty w CI, bez wyjątku).
- `src-tauri/frontend-v2/tools/i18n-web-divergence.json` — 3 nowe wpisy `kind: "nazwa-z-kodu"`, `lang: pl`, z `reason` odsyłającym do decyzji właściciela 2026-12-23, poz. 44 (wariant B) i do dopisku r6:
  - `k08d-wealth-rownowaga-w`: webValue „Równowaga W” (pin `gra/src/ui/cityPanel.ts:5013`) → value „Procent równowagi” (port `locales/pl/ui-city3.ftl:308`, używany w `src-tauri/frontend-v2/src/ui/cityPanel/k08d-wealth.ts:176`).
  - `k08d-wealth-pula-wplyw-z-daninalblgen`: webValue „Pula += wpływ z { $daninaLblGen } − utrzymanie. Gdy pula” (pin `:5019`) → value „Pula rośnie o wpływ z … Gdy pula” (port `ui-city3.ftl:315`, krok „Kolejność ticku”, `k08d-wealth.ts:182`).
  - `k08d-wealth-cap-w-1-pula`: webValue „cap: W+1, pula −= próg, pula ×= zachowanie po awansie.” (pin `:5020`) → value „limit: W+1, pula maleje o próg, pula mnoży się przez zachowanie po awansie.” (port `ui-city3.ftl:318`, `k08d-wealth.ts:183`).
- `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` — tabela `ODSTEPSTWA['run-k08d-wealth-pin']`: +3 wpisy (te same klucze, plik:linia w `loc`).
- `src-tauri/frontend-v2/tools/dom-harness/k08d-subs.mjs` — usunięte 3 podstawienia pin→port (pin :5013, :5019, :5020), które dublowały odstępstwa z rejestru (patrz BLOKADY 2 i NASTĘPNY KROK).
- `src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu-lib.mjs` — wzorzec `word` rozszerzony o „Równowaga W” (nazwa z kodu bez nawiasów, ta sama rodzina co „Równowaga(W)” z poz. 44); `i18n-nazwy-z-kodu.test.mjs`: +1 asercja `codeNamesIn('Równowaga W') → ['word']`.
- Katalog runu: ten plik.
- Brak zmian w `gra/`, `src/`, `locales/`, `package.json`. Tekstów portu nie zmieniano. Bramki KBLOK (manifest, rewizje, pin) nie przepinane.

KLASYFIKACJA RÓŻNIC KARTY WEALTH (pin 9b019a7d8 vs port; każda osobno):
1. `gra/src/ui/cityPanel.ts:5013` „Równowaga W” vs `ui-city3.ftl:308` „Procent równowagi” — nazwa z kodu (`rownowaga(W)`), poz. 44. Wpis: `k08d-wealth-rownowaga-w`.
2. `gra/src/ui/cityPanel.ts:5019` „Pula += wpływ z …” vs `ui-city3.ftl:315` „Pula rośnie o wpływ z …” — zapis z kodu `+=`, poz. 44. Wpis: `k08d-wealth-pula-wplyw-z-daninalblgen`.
3. `gra/src/ui/cityPanel.ts:5020` „W < cap: W+1, pula −= próg, pula ×= zachowanie po awansie.” vs `ui-city3.ftl:318` „W < limit: W+1, pula maleje o próg, pula mnoży się przez zachowanie po awansie.” (port składa `dopoki-pula-prog-awansu` + ` < ` + `cap-w-1-pula`) — `cap`, `−=`, `×=`, poz. 44. Wpis: `k08d-wealth-cap-w-1-pula`.
Różnic spoza poz. 44 i spoza wcześniej zarejestrowanych odstępstw: brak. Żadnej różnicy nie wpisano „bo się różni”.

PRZED / PO (pin 9b019a7d8 z `git archive gra/src gra/data`, `--pin-dir`; PRZED = stan na początku r6, commit `98f8328fc2`; PO = po zmianach tej rundy; czas real / user):
- run-k08d-wealth-pin: PRZED EXIT 1 (46/54; 8 czerwonych: 5× `closure`, 3× `card`); PO EXIT 0 (54/54). Czas PRZED 1,25 s / 0,96 s user; PO 0,80 s / 0,94 s user.
- run-k07b-units: PRZED EXIT 0 (stan r5 już zielony; w r5 raport PRZED EXIT 1 dotyczył stanu sprzed r5); PO EXIT 0. Czas PRZED 1,98 s / 1,38 s user; PO 1,09 s / 1,22 s user.
- run-k08d-handel-pin: PRZED EXIT 0 (37/37); PO EXIT 0 (37/37). Czas PRZED 1,21 s / 0,92 s user; PO 0,72 s / 0,81 s user.
- run-k08e-pin: PRZED EXIT 0 (55/55); PO EXIT 0 (55/55). Czas PRZED 1,79 s / 1,04 s user; PO 1,32 s / 0,99 s user.
- Pozostałe K-series wpięte w CI, po zmianach: run-k06b-units EXIT 0, run-k09a-pin EXIT 0 (73/73), run-k08c-praca-pin EXIT 0 (26/26).
- Uwaga do czasów: pomiary na współdzielonych 4 rdzeniach, inne tematy działały równolegle; różnice w real są w granicach szumu, user jest stabilny.

MUTACJE (wariant zweryfikowany po ostatniej zmianie; przywracanie kopią pliku, `git status` locales czysty):
- Tekst objęty tabelą (`locales/pl/ui-city3.ftl`: `k08d-wealth-rownowaga-w` + kropka): `run-k08d-wealth-pin` EXIT 1, FAIL `exec.wealth.*.closure` i `exec.card.*`. Przywrócono, `cmp` OK.
- Tekst spoza rejestru (`k08d-wealth-spadek`: „Spadek” → „Spadki”): EXIT 1, te same FAIL. Przywrócono, `cmp` OK.
- Liczba/zmienna/odmiana poza rejestrem: pokryte testami `k-odstepstwa.test.mjs` z r5 (nie zmieniano w r6).

TESTY:
- `npm run check`: EXIT 0 (verify-pin-copies niezgodnych=0; verify-repin-ui2-copies niezgodnych=0 (KBLOK CONTENT k08d/wealth zielony po zmianie subs); verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0).
- `npm run test:i18n`: EXIT 0.
- `node tools/check-dom-harness-ci.mjs`: ok; harness files reached from CI: 55; run-*.mjs outside CI with an entry: 26.
- `node --test tools/*.test.mjs`: EXIT 0; tests 227, pass 222, fail 0, skipped 5. (Przed poprawką: 1 fail, K4 „webValue nie zawiera nazwy z kodu” dla `k08d-wealth-rownowaga-w` — naprawione przez wzorzec `word`.)
- `node --test tools/i18n-nazwy-z-kodu.test.mjs`: 3/3 pass; `tools/i18n-ticket-number.test.mjs`: 8/8 pass.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- `git diff --check`: EXIT 0.
- Cargo: nie używany (brak `.target` do usunięcia). Tauri nie uruchamiano. `npm run build/dev` w `gra/`: nie uruchamiano. `gra/`: bez zmian.

BLOKADY:
1. Brak twardych blokad. Poz. 145 domknięta: cztery harnessy K-series czerwone na liście wyjątków są zielone i wpięte w CI bez wyjątku (k07b-units, k08d-handel-pin, k08e-pin wpięte w r5; k08d-wealth-pin wpięty w r6).
2. DO WERYFIKACJI PRZEZ FINAL CONTROL (nie przepinanie, ale zmiana zachowania bramki): bramka `verify-repin-ui2-copies` → `KBLOK CONTENT k08d/wealth` (`tools/dom-harness/verify-k08d-copies.mjs`) porównuje `pinnedBytes(port)` (overlay rozwija `t(klucz)` do `webValue` rejestru) z linią pinu po podstawieniach `k08d-subs.mjs`. Po wpisach rejestru stare podstawienia pin→port dla trzech linii (:5013, :5019, :5020) zaczęłyby podwójnie deklarować tę samą różnicę i bramka czerwieniła się („Równowaga W” vs „Procent równowagi”), więc usunięto te trzy podstawienia. Manifest KBLOK, rewizje (`9b019a7d8`, `86d510c66`) i treść bloków nie zmienione. Ryzyko: `gen-k08d-port.mjs --batch wealth` (generator, nie używany w CI) odtworzyłby z pinu surowe „Równowaga W” w tych trzech miejscach zamiast kluczy `t()`. Do potwierdzenia przez Final Control.
3. Commit trailery: dispatch r6 wskazuje `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja sesji systemu (obowiązująca w tej sesji) to `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano atrybucję sesji (jak w r4 i r5), linia `Claude-Session:` bez zmian. Do potwierdzenia przez orkiestratora.
4. Klasyfikacja etykiety „Równowaga W” jako nazwy z kodu (poz. 44) jest interpretacją: w pinie to skrót od `rownowaga(W)` bez nawiasów; wpis w rejestrze jest ograniczony do tej jednej etykiety i odsyła do poz. 44. Wzorzec `word` w `i18n-nazwy-z-kodu-lib.mjs` obejmuje wyłącznie literalne „Równowaga W”.

RUNDY: 6/10 (pozostało 4; limit nieosiągnięty)
NASTĘPNY KROK: Evaluator (r6) sprawdza: 1) wpisy rejestru (`reason` z decyzją właściciela poz. 44, webValue = tekst pinu, value = tekst portu); 2) usunięcie 3 podstawień z `k08d-subs.mjs` i zgodność KBLOK CONTENT k08d/wealth; 3) mutacje z sekcji MUTACJE; 4) klasyfikację z sekcji KLASYFIKACJA. Potem Final Control, następnie integracja przez orkiestrator. READY_FOR_DEPLOY nie wystawiony przez operatora.
DEPLOY/PUSH: NIE WYKONANO
