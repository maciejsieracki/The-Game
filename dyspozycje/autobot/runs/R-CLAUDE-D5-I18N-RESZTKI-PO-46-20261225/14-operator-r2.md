STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: gałąź claude-wip/d5-resztki-46, baza 099b82819. Commity rundy 2: e2096c17a (poprawki 1 i 2 z dopisku, testy) oraz f73068c8c (poprawka testu kopii UI-3: 17 → 18 plików overlayDomPorts). Pliki: src-tauri/frontend-v2/src/ui/empireOverlayHud.ts (linia 98); locales/en/ui-diplomacy.ftl (dae-na-stole-przyjmij-w); src-tauri/frontend-v2/tools/pin-manifest.json (usunięty wpis empireOverlayHud.ts); src-tauri/frontend-v2/tools/repin-ui3-manifest.json (overlayDomPorts: nowy wpis empireOverlayHud.ts); src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs (+2 testy, zmieniony test T5); src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs (17 → 18). gra/ nietknięte. Raport rundy 1 (10-operator-r1.md) i dispatch bez zmian poza dopiskiem rundy 2 już w gałęzi. Commit tego raportu: patrz pole commit.

## 1. Realizacja poprawek z Final Control (runda 2)

Poprawka 1 (T2, empireOverlayHud.ts:98), wariant A z dopisku:
- Kod: `c.borderRadius + ' hex</td></tr>'` → `t('hex-liczba', { count: String(c.borderRadius), countNum: c.borderRadius }) + '</td></tr>'` (ten sam klucz co w k05b-jednostki.ts).
- Plik przeniesiony z tools/pin-manifest.json do overlayDomPorts w tools/repin-ui3-manifest.json, z klasą odmiana_liczby_klucz (onlyPortCount 2, klasy suma 2, uzasadnienie ≥ 40 znaków, webRev 9b019a7d8, webSha256 c5fd7d46…, sha256 2595ad0e…/6338 bajtów).
- Nakładka i18n (pinnedBytes) zapisuje wywołanie jako szablon `${c.borderRadius} hex`; web składa konkatenacją. Różnica jest jawna w onlyPort (2 linie), zgodnie z zasadą bramki DIFF.

Poprawka 2 (T5, dae-na-stole-przyjmij-w EN):
- Wartość: `on the table — Accept at the PW panel`. Termin PW jest wyjaśniony w grze (locales/en/ui-diplomacy.ftl:457, dabe-exchange-tooltip: „Exchange points (PW)”) i jest zgodny z sąsiednim kluczem dae-ta-umowa-juz-lezy („use Accept at the PW panel”). Wybrałem wariant bez „use” (krótszy znacznik na ekranie audiencji). Ocena wariantu należy do Evaluatora.
- PL bez zmian (`na stole — Przyjmij w PN`, web-pin diplomacy-audience-actions.ts:101).

Reszta wyniku rundy 1 nie była zmieniana.

## 2. Tabela PRZED / PO (pełne złożone teksty, real i18n core na locales)

PRZED = baza 099b82819; PO = gałąź po rundzie 2 (e2096c17a). Miejsca: empireOverlayHud.ts:98 (kolumna „Zasięg” w tabeli miast, overlay Kultura imperium) i diplomacyAudience.ts:68 (tekst znacznika akcji dae-na-stole-przyjmij-w).

| Język | Miejsce (kod) | n | PRZED | PO (runda 2) | Zmiana |
|---|---|---|---|---|---|
| PL | Zasięg miasta (empireOverlayHud.ts:98) | 1 | 1 hex | 1 heks | tak |
| PL | Zasięg miasta | 2 | 2 hex | 2 heksy | tak |
| PL | Zasięg miasta | 5 | 5 hex | 5 heksów | tak |
| PL | Zasięg miasta | 22 | 22 hex | 22 heksy | tak |
| EN | Zasięg miasta (empireOverlayHud.ts:98) | 1 | 1 hex | 1 hex | nie |
| EN | Zasięg miasta | 2 | 2 hex | 2 hexes | tak |
| EN | Zasięg miasta | 5 | 5 hex | 5 hexes | tak |
| EN | Zasięg miasta | 22 | 22 hex | 22 hexes | tak |
| EN | T5 dae na stole (diplomacyAudience.ts:68) | - | on the table — use Accept at the PW panel | on the table — Accept at the PW panel | tak (wcześniej po rundzie 1: on the table — Accept in PN) |
| PL | T5 dae na stole (diplomacyAudience.ts:68) | - | na stole — Przyjmij w PN | na stole — Przyjmij w PN | nie |

Pozostałe wiersze tabeli rundy 1 (T1, T2 ruch mapa, T3, T4, T5 pozostałe) bez zmian.

## 3. Testy i bramki

Testy tematu (tools/dom-harness/i18n-resztki-46.test.mjs): 16/16 zielonych (14 z rundy 1 + 2 nowe: T2 empireOverlayHud oraz złożenie wiersza zasięgu PL/EN dla 1, 2). Test T5 dae zaktualizowany do PW.

Mutacje (kopia pliku, bez git checkout):
- M-R2a: przywrócenie `c.borderRadius + ' hex</td></tr>'` w empireOverlayHud.ts → 1 czerwony (T2 empireOverlayHud). Plik przywrócony, cmp bez różnic.
- M-R2b: przywrócenie EN „on the table — Accept in PN” w ui-diplomacy.ftl → 1 czerwony (T5 dae). Plik przywrócony, cmp bez różnic.

Weryfikatory ręcznie:
- verify-pin-copies: plików=423 niezgodnych=0.
- verify-repin-ui3-copies: overlayDomPorts plików=18 web_sprawdzone=18 wyłączeń=316; pin=9b019a7d8 niezgodnych=0.
- verify-repin-r4-exclusions: plików=33 wyłączeń=2296 niezgodnych=0.
- verify-repin-ui2-copies: niezgodnych=0.
- node --test verify-repin-ui3-copies.test.mjs + verify-repin-r4-exclusions.test.mjs: 79/79.
- git diff --check: czysty.

Bramka pełna: `node tools/bramki-przed-push.mjs --pelne --base 099b82819a9565c69edb308763b65a0bf3064ea7` (CARGO_TARGET_DIR prywatny w worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0; katalog .target nie istnieje po bramkach).
- Pierwszy przebieg na e2096c17a: CZERWONA frontend-v2-testy-node, 1 test: „kopia bez zmian przechodzi bramkę” (verify-repin-ui3-copies.test.mjs:103, zaszyta liczba 17 plików overlayDomPorts). Naprawione w f73068c8c (18). Pozostałe zielone.
- Drugi przebieg na f73068c8c (wynik finalny): ZIELONE git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, frontend-v2-testy-node (769 pass, 0 fail, 1 skipped; 135 s real / 249 s user), bridge-contract-cjs (808 s real / 985 s user), i18n-testy. BRAMKI_EXIT 0.
- NIE URUCHOMIONO (tylko CI, wg bramki): frontend-v2.yml (Playwright), tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Bramka sama oznacza zestaw jako niepełny; to ten sam stan co w rundzie 1.

Harness poza bramką: `npm run harness:l1a` (run-level1a.mjs) wymaga --pin-dir; uruchomiony z pinem edb8fb56 (git archive gra/src gra/data): exit 1. Dla empireOverlayHud.ts: 5 przypadków, 1 różnica, culture#1 (`3 hex`/`2 hex` w pinie vs `3 heksy`/`2 heksy` w porcie) — to zamierzona zmiana. Pozostałe różnice raportu (armyMergePanel, powerOverlayHud i inne) dotyczą adaptacji portu niezwiązanych z tą rundą; nie porównywałem ich z bazą. Harness nie jest w bramce ani w CI.

## 4. Blokady i uwagi

BLOKADY: brak twardych blokad.

UWAGA 1 (trailer commitów): dispatch podaje dosłownie „Co-Authored-By: Claude <noreply@anthropic.com>”. Commity mają trailer zgodny z atrybucją sesji z system-reminder: „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” oraz „Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS”. Jeśli orkiestrator wymaga wersji literalnej, do zmiany przy integracji.

UWAGA 2 (konflikt z innym commitem): w /home/user/The-Game (commit 5aa0efdb9) klucz dae-na-stole-przyjmij-w ma „on the table — Accept in PN” (uwaga 3 z rundy 1). Po rundzie 2 wartości różnią się („Accept at the PW panel”), więc konflikt przy integracji nie jest już trywialny; wymaga decyzji, którą wartość zostawić.

UWAGA 3 (PN/PW w danych działu): PL klucz pozostaje na webowym „Przyjmij w PN” (pin), a EN używa PW zgodnie z dopiskiem. Rozjazd PL/EN w nazwie panelu jest świadomy. Ta sama notatka pokazuje, że w przeglądzie EN-PRZEGLAD-2 skrót PN oznaczał Punkty Nauki. Nie rozstrzygam, czy PL „PN” w tym znaczniku jest poprawnym skrótem panelu wymiany; to pytanie do działu, nie do tej rundy.

UWAGA 4 (dae-ta-umowa-juz-lezy, pozostaje bez zmian): EN „use Accept at the PW panel” i PL „panelu PW” są spójne z nową wartością dae-na-stole EN. Sprawa PL dae-na-stole (PN) pozostaje jak w UWADZE 3.

## 5. Stan i kolejny krok

STATUS: PASS-WITH-NOTES (wykonanie rundy 2 zgodne z dopiskiem; ocena wariantu EN i przeniesienia pliku należy do Evaluatora).
RUNDY: 2/5.
NASTĘPNY KROK: Evaluator rundy 2 na f73068c8c (plus commit tego raportu): ocena EN „on the table — Accept at the PW panel” na złożonym ekranie audiencji; sprawdzenie wpisu overlayDomPorts dla empireOverlayHud.ts i tabeli PRZED/PO; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.
