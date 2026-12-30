# 33-final-control-r6 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: gracz EN i PL widzi w wymienionych miejscach poprawne zdanie po złożeniu tekstu z danymi; siedem zmian EN ma niezależną ocenę.
ZMIANY/COMMIT: stan 1f2cac69720ba391c557a02efb93409a461ffd2a. Final Control nie zmieniał kodu i nie commitował (jedyny zapis: ten raport).
RUNDY: 6/6 (jedna ponad limit, za zgodą właściciela z dopisku; rundy 7 nie ma)

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA).

## Stan i zakres
- `git merge-base HEAD origin/rust-port-wip/civ3-claude-20261220` = 3f310b473 (ostatnio dołączony wip); baza 099b82819 jest przodkiem.
- `git diff --stat 3f310b473 1f2cac697`: 50 plików (raporty runu, locales pl/en, pięć plików src/ui z allowlisty wraz z technologyAdapter.ts z dopisku, tools/). Zgodne z allowlistą.
- Zakres rundy 6 (`734153cc29..1f2cac697`): 00-dispatch.md, 30-operator-r6.md, expected-newgame-diffs.json (+17). Kod gry i teksty bez zmian.
- Próbne scalenie z bieżącym wip a4d16473a (`git merge-tree --write-tree`): bez konfliktów. Bramek na wyniku tego scalenia nie uruchamiałem.

## Kryteria końca
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R2 T1: era złożona poprawnie | createI18n na prawdziwych locales: EN „Era: Bronze”, „★ advances to Bronze Age”, „★ ends Bronze Age”; PL „Epoka Brązu” (web techTreeView.ts:599 @07d2fbd72) | spełnione |
| R2 T2: hex z odmianą | n=1,2,5,22: PL „1 heks / 2 heksy / 5 heksów / 22 heksy”, EN „1 hex / 2 hexes / 5 hexes / 22 hexes”; diff k05b-jednostki.ts i empireOverlayHud.ts: liczba w kluczu hex-liczba | spełnione |
| R2 T3: garnizon w jednym kluczu, wyjątek usunięty | EN „Garrison: 1 unit / 2 / 5 / 22 units”, PL „Garnizon: N oddz.” (web cityAttackChoice.ts:180); wpis en:cac-garrison-units usunięty z exceptions.json | spełnione |
| R2 T4: polskie znaki | PL „Łatwy” i „Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.”; web ma wersje bez znaków (newGameFlow.ts:2250, sciencePicker.ts:1452 @07d2fbd72) | spełnione |
| R3: siedem EN na złożonym wyniku, termin zgodny | „Advance to era: Bronze”; „Milestone — advance to era: Bronze”; „Advance to era: Bronze — locked”; „Technologies of the era, Bronze: missing 3”; „on the table — Accept at the PW panel”; „Militia if stormed: 3”; „Storming through the breach ignores the wall bonus.” | spełnione (uwaga 4) |
| R4: forma ery w EN, lista miejsc | „Era: X” w etykietach, „Bronze Age” / „Stone Age” samodzielnie; lista SITES, NAME_SITES, NUMERIC_SITES w i18n-resztki-46.test.mjs; testy R4 zielone (28/28) | spełnione (uwaga 2) |
| R5: test czerwieni się po przywróceniu T1–T3 | `node --test tools/dom-harness/i18n-resztki-46.test.mjs`: baza 28/0; „Era” bez dwukropka 2 fail; „Bronze” bez Age 2 fail; `${n} hex` 1 fail; `+ ' hex'` 1 fail; stara konkatenacja garnizonu 1 fail | spełnione (uwaga 1) |
| R6: bramki frontendu i i18n | `node tools/bramki-przed-push.mjs --pelne --base 3f310b473`: EXIT 0, czerwone „-”, nie sprawdzono „-”. Zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, frontend-v2-testy-node, bridge-contract-cjs, i18n-testy. wall 1668 s, user 1860 s | spełnione |
| R6: repin ui2c/3b/3c/3d bez nowych różnic | `run-repin-ui*.mjs --web-dir <git archive 9b019a7d8>` (Playwright 1.63.0): ui2c 0, ui3b 0 (39/39 odstępstw, 0 nieoczekiwanych), ui3c 0, ui3d 0; dodatkowo ui2e 0 | spełnione |
| R6: manifesty i wyjątki r4 | `npm run check` w bramce zielone (verify-pin-copies, repin-ui2, repin-ui3, r4-exclusions) | spełnione |
| Dopisek r2 pkt 1: empireOverlayHud do ledgera ui3 | diff: usunięty z pin-manifest.json, dodany do repin-ui3-manifest.json z opisem | spełnione (uwaga 3) |
| Dopisek r2 pkt 2: termin wyjaśniony w EN | „PW”, zgodne z dabe-exchange-tooltip „Exchange points (PW)” | spełnione |
| Dopisek 12-30: technologyAdapter, k05b-karty, bar-epoka | tar-epoka „Era”, tar-epoka-podtytul „Era:”; `.toLowerCase()` zostaje (web cityPanel.ts:7305); k05b-karty-epoka i bar-epoka „Era:” | spełnione |
| Runda 6: wpis „Latwy” → „Łatwy” z polami | kategoria (desc, ref, bug) i wpis (scenario, kind, part, id, viewports, category, note); web `'Latwy'` potwierdzony w 86d510c66 newGameFlow.ts:2236 | spełnione |
| Runda 6: harness:newgame | `npm run harness:newgame`: exit 0, oczekiwane=140, known_bug=6, nieoczekiwane=0, nieaktualne=0, POPRAWKA_DIAKRYTYKI=1; wall 113 s, user 35 s | spełnione |
| Runda 6: kontrprzykład | po usunięciu wpisu: exit 1, nieoczekiwane=1, k4-siatka-dodatkowe #d376d23c8211b307 | spełnione (wpis potrzebny i wystarczający) |
| Runda 6: kod i teksty bez zmian | diff rundy (wyżej) | spełnione |

## Czego nie zmierzyłem
- R1 (tabela PRZED/PO w raportach): nie czytam katalogu raportów, więc istnienia i treści tabeli nie potwierdzam. Napisy PO zmierzyłem sam (wyżej); PRZED wynika z diffu względem 3f310b473.
- Czerwony przebieg CI 52713346354: nie odczytywałem logu CI; odtworzyłem lokalnie ten sam scenariusz i odcisk.
- Workflow „tylko CI” (mapa-duza, gpu3d, windows, msrv) nie były uruchamiane.

## Uwagi (bez poprawki przed integracją)
1. Testy T1–T3 sprawdzają złożenie kluczy i wzorce w źródle modułu; nie renderują modułu w jsdom. Czerwienią się po przywróceniu błędów, ale są wrażliwe na przepisanie kodu.
2. `ttvw-zelazo` = „Iron” (obok „Stone Age”, „Bronze Age”): w src nie znalazłem odwołania do tego klucza, więc gracz go nie widzi.
3. Opis w repin-ui3-manifest.json dla empireOverlayHud mówi „wariant A, decyzja właściciela z dopisku rundy 2”; dopisek to decyzja działu (właściciel rozstrzygnął samą odmianę, poz. 25). Do sprostowania przy okazji.
4. „Technologies of the era, Stone: all discovered” jest poprawne, lecz sztywne.
5. Poza zakresem tematu zostają literały „hex” widoczne dla gracza: ui/entityCards/unitAdapter.ts:186-199, ui/unitInfoCard.ts:299, ui/empireDetailPanel.ts:4235. Kandydat na osobny temat.

TESTY: jak w tabeli. Tymczasowe worktree i katalog .target usunięte.
BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
