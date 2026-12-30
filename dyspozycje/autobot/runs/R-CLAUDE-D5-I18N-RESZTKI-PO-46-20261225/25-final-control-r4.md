> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 25-final-control-r4 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: gracz EN i PL widzi poprawne złożone teksty epok, liczby i odmiany w wymienionych miejscach (T1–T5); siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: e47bc1938c (claude-wip/d5-resztki-46), nie commitowano nic. Zakres liczony od wip e5fad4d3f: 38 plików. Wszystkie mieszczą się w allowliście, z wyjątkiem src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts, który dopuszcza dopisek działu z 2026-12-30 (pkt 1). Zmiany w gra/: 0. git diff --check e5fad4d3f: rc 0.
Uwaga o zapisie: nie zapisano pliku 25-final-control-r4.md, bo reguła agenta zabrania plików raportu .md. Treść jest w polu report.

TESTY (świeży worktree na e47bc1938c, odtworzony node_modules przez hardlinki, worktree usunięty; logi w /tmp/claude-0/s/978716030049/scratchpad/fc4-logs/):
- git diff --check e5fad4d3f: rc 0
- KOD-EN (tools/i18n/check-new-code-en.mjs --mode error, baza e5fad4d3f oraz bramkowa): rc 1, 8 błędów w tools/dom-harness/i18n-resztki-46.test.mjs:150,151,152,153,154,158,159,170
- typecheck, typecheck:harness, check (w tym verify-pin/ui2/ui3 copies, verify-repin-r4-exclusions, verify-port-completeness): rc 0 każdy
- test:i18n: rc 0
- node --test tools/dom-harness/i18n-resztki-46.test.mjs: 24 pass, 0 fail
- harness:i18n: rc 0; harness:i18n:mutate: rc 0
- testy node frontendu (85 plików, bramka testy-node): 809 testów, 808 pass, 0 fail, 1 skipped (measurement on demand)
- ci-paths test: rc 0
- newgame-rust-path (pin edb8fb56): rc 0
- repin: harness:repin-ui2c, ui3b, ui3c, ui3d z --web-dir git archive 9b019a7d8 gra/src gra/data: rc 0 każdy, różnic=0 każdy
- i18n-testy (cargo test --locked --all-targets, rust-port/i18n): rc 0, 6 passed; prywatny target usunięty
- bridge-contract-cjs: rc 1, pre-existing (patrz finding 4)

MUTACJE (każda cofnięta z kopii, worktree czysty po każdej):
- M1 bar-epoka EN „Era:” → „Era”: 2 testy czerwone
- M2 k05b-karty-epoka EN → „Era”: 2 testy czerwone (uwaga: 3 wg odpowiedzi 2 przy pełnym pliku; pomiar: not ok 20, 21, 23 → 3 czerwone)
- M3 tar-epoka-podtytul → tar-epoka w technologyAdapter.ts: 3 czerwone
- M4 tdne-epoka EN → „Era”: 2 czerwone
- M5 ttvw-epoka EN → „Era”: 2 czerwone
- M6 ng-sum-easy „Łatwy” → „Latwy”: 1 czerwony
- M7 hex w k05b-jednostki.ts przywrócone do `${n} hex`: 1 czerwony
- M8 cac-garrison przywrócone do split-keys: 1 czerwony
- M9 hex w empireOverlayHud.ts przywrócone do ' hex': 1 czerwony

WEB (pin 07d2fbd72): gra/src/ui/cityPanel.ts:7305 `Epoka ${epochLabelNum(...).toLowerCase()}` i CSS uppercase w cityPanel.ts:2891 — zgodne z zarzutem 2. gra/src/ui/cityAttackChoice.ts:180 `'Garnizon: ' + n + ' oddz.'` — zgodne z T3. gra/data/ui-params.json:88 „Łatwy” — zgodne z T4.

KRYTERIA KOŃCOWE (R1–R6 z dispatchu; dopiski rund nie dodają kryteriów):
| kryterium | pomiar | wynik |
|---|---|---|
| R1 tabela PRZED/PO dla T1–T5 (1, 2, 5, 22), pin weba plik:linia | tabela leży w raporcie operatora, którego nie czytam (dispatch). Zmierzone złożone wyniki: testy hex 1/2/5/22 EN i PL, garrison 1/2/5, era-kompozycje, 24/24 | NIE DA SIĘ ZMIERZYĆ (dokument); wyniki złożone: spełnione |
| R2 T1–T4 naprawione kluczami z odmianą, bez sklejania liczby poza kluczem, PL zgodne z webem poza odmianą i polskimi znakami | testy T1–T4 zielone; M5–M9 czerwone; grep `cac-garrison-count` = 0; wpis cac usunięty z i18n-nazwy-z-kodu.exceptions.json | SPEŁNIONE dla wymienionych miejsc (poza uwagą: finding 3) |
| R3 T5 każdy tekst oceniony osobno po złożonym wyniku | testy T5 zielone na złożonych wynikach; werdykty per tekst są w raporcie operatora | CZĘŚCIOWO: wynik złożony zmierzony, werdykty nie da się zmierzyć bez raportu |
| R4 spójna nazwa epoki EN; lista miejsc składania | grep `['"\`]Era [$']` w src/ui = 0; lista w teście: 10 pozycji nazwowych (+ hud.ts:1639 pominięte) | NIESPEŁNIONE dla „pełnej listy” (finding 2) |
| R5 test czerwieni się po przywróceniu każdego z błędów T1–T3 | M5 (T1), M7 i M9 (T2), M8 (T3): każdy czerwony | SPEŁNIONE |
| R6 bramki: --pelne części frontendu i i18n, repin, KOD-EN z --base e5fad4d3f, git diff --check | wszystkie zielone poza KOD-EN (rc 1) i bridge-contract-cjs (pre-existing) | NIESPEŁNIONE (KOD-EN, finding 1) |

ZARZUTY (numer = numer zarzutu z dispatchu):
1. NAPRAW. buildingAdapter.ts:336 składa „Era: Bronze”; bar-epoka EN = „Era:” (ui-cards2.ftl:4). Zweryfikowane: M1 czerwone. Fallback buildingAdapter.ts:91 daje „Era: 4”.
2. NAPRAW. k05b-karty.ts:176 składa „Era: bronze”; klucz EN „Era:” (ui-city2.ftl:91). toLowerCase zostaje zgodnie z dopiskiem działu i z webem; CSS uppercase potwierdzony testem. M2 czerwone.
3. NAPRAW. technologyAdapter.ts:369 używa tar-epoka-podtytul (EN „Era:”, PL „Epoka”); tar-epoka (etykieta siatki) = „Era” EN, „Epoka” PL. Allowlista rozszerzona dopiskiem. M3 czerwone.
4. NIE DA SIĘ ZWERYFIKOWAĆ w raporcie (katalog nie czytany), ale teza w odpowiedzi jest sprzeczna z kodem: „9 wywołań” przy 10 wymienionych, a pomiar daje 11 nazwowych miejsc (w tym hud.ts:1639) i 5 liczbowych (fallbacki i k07a-fundament.ts:254). NAPRAW (finding 2).
5. NAPRAW (częściowo). Test istnieje, 24/24, mutacje działają. Ale bramka KOD-EN jest czerwona na tym pliku (finding 1), a komentarz „pełna lista / strażnik wykrywa każdą kompozycję” jest fałszywy w tej postaci (finding 2c).

Ocena zmian działu (dopisek 2026-12-30, pkt 1–3) i decyzji z dopisku rundy 2 (dae-na-stole-przyjmij-w z odwołaniem do PW zgodne z dabe-exchange-tooltip; test to potwierdza) — zaakceptowane co do wykonania.

PODSUMOWANIE ZMIAN WYMAGANYCH PRZED INTEGRACJĄ:
1. Dopisać i18n-allow (lub wpis w kod-en-dopuszczenia.tsv) na liniach 150–154, 158, 159, 170 pliku i18n-resztki-46.test.mjs; potem KOD-EN --base e5fad4d3f rc 0.
2. Uzupełnić listę składania (hud.ts:1639; fallbacki i k07a-fundament.ts:254 — dwukropek albo jawne wyłączenie z uzasadnieniem), rozszerzyć COMP strażnika lub zawęzić komentarz, poprawić liczbę („9” → właściwa) w raporcie operatora.
Po naprawie: KOD-EN, node --test i18n-resztki-46, harness:i18n, testy node frontendu.

Poza tematem (nie blokują, zgłosić osobno): unitInfoCard.ts:299 `${unit.Ruch} hex` (ta sama klasa co T2); bridge_contract.cjs rc 1 (pre-existing, save_slots).

NASTĘPNY KROK: Obrona rundy 5/5 (ostatnia runda): naprawa findings 1 i 2, potem Final Control. Kolejny FAIL → LIMIT-5-EXCEEDED.
RUNDY: 4/5 (ta runda Final Control, werdykt FAIL, decyzja właściciela nie jest wymagana).
DEPLOY/PUSH: NIE WYKONANO.
