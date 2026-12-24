# 10-operator-r1 — R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224
GOAL: zdanie z cudzysłowem jest w całości w locales; kod nie dopisuje cudzysłowu ani pytajnika do t()/tx(); PL bez zmian znak w znak; EN z cudzysłowami angielskimi; strażnik w teście czerwieni się na bazie.
BAZA: 8db48a40c5a2de63f953cc5d46dc8e952f5bee38 (poz. 44, I18N-NAZWY-Z-KODU)
GAŁĄŹ / WORKTREE: claude-wip/d5-cudzyslowy, /tmp/claude-0/s/978716030049/scratchpad/wt-cudzyslowy (nie usuwany)

## 1. Zakres i wynik (K1–K6)

- K1 — PASS. `sld-overwrite-1` (PL: `Nadpisać istniejący zapis «{ $label }»?`) i `bmhd-technologia` (PL: `Technologia: «{ $techLabel }»`) mają zmienną w środku zdania. Kod nie dopisuje `»`, `?` ani cudzysłowu. Dodatkowe pary z kodu przeniesione do locales: patrz sekcja 2 (21 kluczy + nowy `mlo-save-label`).
- K2 — PASS. PL znak w znak jak przed zmianą: test `sld-overwrite-1` z nazwą `Zapis Łódź "1" {x}` daje `Nadpisać istniejący zapis «Zapis Łódź "1" {x}»?`; test wykazuje brak U+2068/U+2069 (`useIsolating: false` w `src/i18n/core.ts`). Nazwa nie jest escapowana przez `t()` (jak przed zmianą w `confirm()`); w `mapLoadingOverlay` escapeHtml stosowany raz, jak przed zmianą.
- K3 — PASS-WITH-NOTES (odstępstwo, patrz sekcja 4, pkt A). EN używa cudzysłowów typograficznych `“…”`, nie prostych `"…"`.
- K4 — PASS. Strażnik: `src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs`, test „every quote pair opened in a message is closed in the same message”. Na bazie: czerwony (41 naruszeń pl+en; 6 z 7 testów czerwonych). Mutacja (przywrócenie starej linii PL `sld-overwrite-1`): czerwony z `pl/ui-panels.ftl:sld-overwrite-1: "«" is never closed`, po przywróceniu z kopii zielony. Lista wyjątków `EXCEPTIONS` jest pusta.
- K5 — PASS (tabela w sekcji 3). Jedyna czerwień w bramkach to `harness-repin-ui3b`, identyczna na bazie (37 różnic, exit 1) — nie wynika z tematu.
- K6 — nie dotyczy; nie pushowano, CI nie uruchamiano.

## 2. Lista z NAJPIERW (pliki:linie w `src-tauri/frontend-v2/src/ui/`)

### 2a. Naprawione (pary cudzysłowów, klucz w locales, zmienna dla nazwy)

Każdy wiersz: klucz; miejsce w kodzie (przed zmianą kod dopisywał zamykający znak); PL przed → po; EN przed → po.

| # | Klucz | Kod (plik:linia) | PL przed (zamykający z kodu) | EN przed (zamykający z kodu) |
|---|---|---|---|---|
| 1 | sld-overwrite-1 | saveLoadDialog.ts:330 | `Nadpisać istniejący zapis «` + `»?` | `Overwrite the existing save «` + `»?` |
| 2 | bmhd-technologia | buildModeHud.ts:710 | `Technologia: «` + `»` | `Technology: «` + `»` |
| 3 | mlo-save-label (NOWY) | mapLoadingOverlay.ts:174 | kod: `«label»` (oba języki) | kod: `«label»` |
| 4 | dnml-zamknij-to-okno-i | diplomacyNegotiationModal.ts:323 (case '5') | `zamknij to okno i użyj przycisku „` + LABEL + `"` | `close this window and use the button “` + LABEL + `"` |
| 5 | dnml-umowa-wymiany-pw-zamknij | diplomacyNegotiationModal.ts:325 | `… wybierz „Umowa wymiany` + `"` | `… choose “Trade agreement` + `"` |
| 6 | dnml-dar-pw-otwiera-sie | diplomacyNegotiationModal.ts:327 | `… wybierz „Przekaż dar` + `"` | `… choose “Give a gift` + `"` |
| 7 | dtbt-tryb-co-ture | diplomacyTradeBasket.ts:2414 | `Tryb „Co turę` + `"` | `The “Every turn` + `"` |
| 8 | shhd-klik-odblokowanej-technologii | scienceHubHud.ts:624 | `… Przycisk „Karta` + `"` | `… The “Card` + `"` |
| 9 | hd-uchwala-solanka-zapasowa | hud.ts:1126 | `Uchwała „Solanka zapasowa` + `"` | `Decree “Reserve salt works` + `"` |
| 10 | kcs-regen-max-parametr-balansu | cityPanel/k03-cards.ts:316 | `… patrz "Odnowa` + `"` | `… see "Replenishment` + `"` |
| 11 | k08e-karty-a-regen-max-parametr-balansu | cityPanel/k08e-karty-a.ts:128 | `… patrz "Odnowa` + `"` | `… see "Replenishment` + `"` |
| 12 | k06b-kolejki-ustaw-jako-aktualnie-budowane | cityPanel/k06b-kolejki.ts:249, :257 | `… z „` + `${front.nazwa}"` | `… with “` + `${front.nazwa}"` |
| 13 | k08c-podzial-ustawienie-inne-niz-globalne | cityPanel/k08c-podzial.ts:47 | `włącza „Indywidualne` + `"` | `turns on “Individual` + `"` |
| 14 | edpl-do-skarbca-2 | empireDetailPanel.ts:1071, :1236 | `„Do skarbca` + `"` | `“To treasury` + `"` |
| 15 | edpl-do-puli-2 | empireDetailPanel.ts:1333, :1485 | `„Do puli` + `"` | `“To pool` + `"` |
| 16 | edpl-trafia-do-globalnej-puli | empireDetailPanel.ts:1333, :1485 | `… (górny pasek). „Do budynków` + `"` | `… (top bar). “To buildings` + `"` |
| 17 | edpl-efekty-2 | empireDetailPanel.ts:1833 | `„Efekty` + `"` | `“Effects` + `"` |
| 18 | edpl-bez-klamrowania-do-zapasu | empireDetailPanel.ts:1994 | `… patrz „Zobacz szczegóły zużycia` + `"` | `… see “See consumption details` + `"` |
| 19 | edpl-zgromadzony-na-tym-budynku | empireDetailPanel.ts:2366 | `… „W kolejce` + `"` | `… “In queue` + `"` |
| 20 | edpl-patrz-budynki | empireDetailPanel.ts:2614 | `(patrz „Budynki` + `"` | `(see “Buildings` + `"` |
| 21 | edpl-chip-hud-spichlerz | empireDetailPanel.ts:3536 | `chip HUD „Spichlerz` + `"` | `HUD chip “Granary` + `"` |
| 22 | edpl-wiersz-suma-srednia | empireDetailPanel.ts:1999 | `Wiersz „SUMA / ŚREDNIA` + `"` | `The “TOTAL / AVERAGE” row` (było już domknięte) + `"` — **błąd**: EN wyświetlał dodatkowy `"` po `row` |

Po zmianie: zamykający znak siedzi w locales (PL: ten sam bajt co wcześniej dopisywał kod, czyli `"` przy otwarciu `„`; EN: `”` przy otwarciu `“`, `"` przy `"`). Kod nie dopisuje już żadnego znaku językowego w tych miejscach.

### 2b. Nie naprawione (lista do decyzji, poza zakresem „tylko pary cudzysłowów”)

Nawiasy (para `(` w locales, `)` w kodzie lub w innym kluczu):
- saveLoadDialog.ts:310 — `sld-existing` — PL `Istniejące sejwy (` + kod `): …`; EN `Existing saves (` + kod `)`.
- cityPanel/k07b-p1.ts:507 — `k07b-p1-za-malo-zlota` — PL `Za malo zlota (` + kod `+ ')'`; EN `Not enough gold (`.
- diplomacyAcceptanceBalance.ts:426 — `dabe-ponizej-progu-fair-min` — PL `Poniżej progu fair min (` + klucz `dabe-pw-ryzyko-odrzucenia` = `PW) — ryzyko odrzucenia` (składane w kodzie); EN `Below the fair minimum (` + `PW) — risk of refusal`.
- diplomacyPanel.ts:234 — `dpl-agresor` — PL `Agresor (` + kod `+ n + ')</span>'`; EN `Aggressor (`.
- cityPanel/k07a-fundament.ts:455 — `k07a-fundament-wplyw-do-puli` — PL `(wpływ do puli` + klucz `…utrzymanie-ulepszen-surowcowyc = … pkt Pracy/turę)`; EN `(contribution to pool` + `… Labour pts/turn)`.
- unitCardStatus.ts:265 — `ucss-parametr` — PL `(parametr` + `ucss-ulamek-maxhp = , ułamek maks. HP)`; EN `(parameter` + `, fraction of max HP)`.

Dwukropek dopisywany w kodzie po `t()` (nie para):
- hexTileYieldSection.ts:96 — `tile-improvement-none-label` + `: ` — PL `Ulepszenie`; EN `Improvement`.
- hexTileYieldSection.ts:98 — `tile-improvements-built` + `:` — PL `Ulepszenia postawione`; EN `Built improvements`.

Tekst nie przez `t()`:
- diplomacyAcceptanceBalance.ts:28-30 — stała `PW_EXCHANGE_TOOLTIP` z twardym tekstem PL `„My oddajemy” vs „Oni oddają”` (pre-existing, bez klucza).

Nie znaleziono: pytajnika dopisywanego w kodzie poza `sld-overwrite-1` (naprawione); żadnego `«`/`»` w kodzie poza pozycjami 1–3.

Zakres przeglądu: wzorce grep (Grep/ripgrep) na `src-tauri/frontend-v2/src` bez plików testowych: znaki `«»“”„` w kodzie niekomentarzowym; `${t|tx|i18nT('klucz')}` + znak; `t(...) + '<znak>'`; `"` i `&quot;` przy wywołaniach `t`; wszystkie wartości locales z niedomkniętym cudzysłowem (guard, 41 naruszeń na bazie). Nie jest to ręczne przeczytanie wszystkich 140 plików z `t(`; wynik jest wynikiem wzorców.

## 3. Bramki (przed → po)

Bramki uruchomione w `src-tauri/frontend-v2` (`npm run …`) i w worktree; logi w scratchpadzie `cudzyslowy-gates/{base,after2}/`.

| Bramka | Baza | Po zmianie |
|---|---|---|
| `npm run check` | exit 0 | exit 0 |
| `npm run test:i18n` | exit 0 | exit 0 |
| `node --test` (14 plików tools/i18n-*, verify-*) | 154 pass / 0 fail | 154 pass / 0 fail |
| `node --test src/i18n/i18n-cudzyslowy.test.mjs` (nowy) | 1 pass / 6 fail (strażnik czerwony) | 7 pass / 0 fail |
| `npm run typecheck` | exit 0 | exit 0 |
| `npm run typecheck:harness` | exit 0 | exit 0 |
| `npm run harness:i18n` | exit 0 | exit 0 |
| `npm run harness:newgame` | exit 0 | exit 0 |
| `npm run harness:mapa-duza` | exit 0 | exit 0 |
| `harness:repin-ui2c` (`--web-dir` = `git archive 9b019a7d8 gra/src gra/data`) | różnic=0 | różnic=0 |
| `harness:repin-ui3b` (ten sam web) | różnic=37, PIX_różnych=6, exit 1 | różnic=37, PIX_różnych=6, exit 1 (bez zmiany) |
| `harness:repin-ui3c` | różnic=0, exit 0 | różnic=0, exit 0 |
| `harness:repin-ui3d` | różnic=0, exit 0 | różnic=0, exit 0 |
| `tools/i18n/check-new-code-en.mjs --base 8db48a40c` | exit 0 | exit 0 |
| `git diff --check` | exit 0 | exit 0 |

Uwagi do tabeli:
- Skrypty `harness:repin-ui2c/ui3b/ui3c/ui3d` bez argumentów kończą się kodem 2 (usage) także na bazie; uruchomiono je z `--web-dir` = `git archive 9b019a7d8 gra/src gra/data` rozpakowane do scratchpadu (`gra/` w repo nie zmieniany).
- `harness-repin-ui3b` czerwony na bazie (37 różnic) — poza zakresem tematu; liczby identyczne przed i po.
- Po ostatniej zmianie testu (oczekiwanie dla `dnml-zamknij-to-okno-i`) uruchomiono ponownie: strażnik 7/7, `test:i18n` 0, `tools/i18n-overlay.test.mjs` 10/10. Pozostałe bramki nie zależą od tego testu.
- Cargo nie uruchamiano: `rust-port/i18n/src/lib.rs` ładuje tylko `common.ftl` i `menu.ftl`; zmienione klucze są w `ui-*.ftl`. Nie tworzono `CARGO_TARGET_DIR`.
- Aplikacja Tauri nie była uruchamiana.

## 4. Odstępstwa i decyzje (do potwierdzenia przez właściciela)

A. K3 — cudzysłowy EN. Dispatch wymaga prostych `"…"` w EN. Istniejący test `tools/i18n-overlay.test.mjs` („English UI texts: same variables as Polish and no new markup or attribute delimiters”) zabrania `"` w EN, gdy PL tego znaku w kluczu nie ma. Zmiana reguły testu to zmiana progu, więc jej nie robiono. EN używa `“…”` (jak reszta EN w ui-panels2.ftl). Konflikt wymaga decyzji: (a) zostawić `“”` (stan obecny, testy zielone), albo (b) proste `"` i zmiana reguły w `i18n-overlay.test.mjs`. Przy (b) trzeba zmienić też asercje w `i18n-cudzyslowy.test.mjs`.

B. Styl PL: 19 kluczy PL kończy się zamknięciem ASCII `"` (w 17 z nich otwarcie to `„`, w 2 — `kcs-regen…` i `k08e-…regen…` — ASCII; dokładnie tak jak wcześniej, bo zamknięcie dopisywał kod). Zachowano bajty, żeby PL był znak w znak jak przed zmianą (K2). Typograficznie poprawne byłoby `”`; to zmiana PL i wymaga decyzji właściciela.

C. Klucz `dnml-zamknij-to-okno-i` ma teraz wiodący `{ $label } — `: w kodzie dawało to stałą `LABEL + ' — '`. Wynik PL/EN identyczny; pinowany widok (reversal) też ten sam tekst w formie szablonu.

D. Kod w `diplomacyNegotiationModal.ts:323` i `buildModeHud.ts:710` zapisano jako szablony, nie łączenie ciągów. Dzięki temu odwrócenie pinów (`i18n-overlay`) daje poprawny JS (sprawdzone); pierwsza wersja z `/*q'*/` dawała błędny pinowany tekst `'…${…}…'` i została odrzucona.

E. Piny i listy odstępstw (dozwolone przez dispatch, „manifesty, jeśli zmienia je ten tekst”):
- `tools/repin-ui3-manifest.json`, portDomUI3C, `buildModeHud.ts`: sha256 `ae99dbde…/51483` → `5e7d04ad…/51478`. Różnica w pinowanym widoku to tylko forma jednej linii (łączenie → szablon, ten sam tekst). Zweryfikowane diffem widoków odwróconych base vs. po.
- `tools/repin-r4-exclusions.json`: `buildModeHud.ts` +2 linie (klasa `tekst_i18n`, onlyPortCount 31→33), `diplomacyNegotiationModal.ts` +2 (onlyPortCount 25→27); ledger `portSha256/portBytes` zaktualizowane do widoków po zmianie; uzasadnienie klasy `tekst_i18n` dopisane.
- `tools/verify-repin-r4-exclusions.test.mjs`: asercja łącznej liczby wyłączeń 2211 → 2215 (z komentarzem).
- Pozostałe pliki zmienione w `src/ui` (empireDetailPanel, hud, mapLoadingOverlay, saveLoadDialog, k03/k06b/k08c/k08e, dtbt, scienceHub) mają widok odwrócony identyczny z bazą — piny bez zmian.

F. Niezależny błąd znaleziony przy okazji: `edpl-wiersz-suma-srednia` EN (empireDetailPanel.ts:1999) wyświetlał dodatkowy `"` po `row`. Naprawione.

G. Trailer commita: sesja wymaga atrybucji `Claude Haiku 5.5` (system-reminder), dispatch podaje `Claude <noreply@anthropic.com>`. Zastosowano atrybucję sesji; `Claude-Session` jak w dispatchu.

## 5. Zmienione pliki (allowlista)

- `locales/{pl,en}/ui-city.ftl`, `ui-city2.ftl`, `ui-city3.ftl`, `ui-diplomacy.ftl`, `ui-empire.ftl`, `ui-hud.ftl`, `ui-panels.ftl` (w tym nowy `mlo-save-label`), `ui-panels2.ftl` — tylko klucze z sekcji 2a.
- `src-tauri/frontend-v2/src/ui/`: `buildModeHud.ts`, `saveLoadDialog.ts`, `mapLoadingOverlay.ts`, `diplomacyNegotiationModal.ts`, `diplomacyTradeBasket.ts`, `empireDetailPanel.ts`, `hud.ts`, `scienceHubHud.ts`, `cityPanel/k03-cards.ts`, `cityPanel/k06b-kolejki.ts`, `cityPanel/k08c-podzial.ts`, `cityPanel/k08e-karty-a.ts`.
- `src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs` (nowy, strażnik + testy kluczy).
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`, `tools/repin-r4-exclusions.json`, `tools/verify-repin-r4-exclusions.test.mjs` (sekcja E).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224/10-operator-r1.md` (ten raport).

`gra/`, `WERSJE.md`, Rust nie zmieniane. Nie użyto `git add -A`.

## 6. Ryzyka

- Pinowany widok zmienionych plików różni się tylko formą (sekcja E); decyzja właściciela (A, B) może wymagać kolejnej rundy.
- Brak uruchomienia w przeglądarce/Tauri (nie wymagane przez dispatch).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (11-evaluator-r1.md) — w tym decyzja właściciela w sprawie A (EN cudzysłowy) i B (PL zamknięcie `"` zamiast `”`).
DEPLOY/PUSH: NIE WYKONANO
