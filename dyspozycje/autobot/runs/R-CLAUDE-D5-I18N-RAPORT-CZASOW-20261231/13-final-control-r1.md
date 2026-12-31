STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231
GOAL: Poz. 132: src-tauri/frontend-v2/src/ui/perfReport.ts bez polskich napisów na stałe (klucze Fluent PL i EN), tekst PL bez zmian znak w znak, testy i18n i przełączanie języka zielone, typecheck, check, node --test, harness:i18n, check-new-code-en 0 blokad.

ZMIANY/COMMIT: Mierzone na gałęzi claude-wip/d5-raport-czasow, HEAD e9efcf77501b63a8903bf1b39a193764a6bc5614 (skrót e9efcf7750). Diff względem bazy 042e469dbd: 6 plików (main.ts, perfReport.ts, mutate.mjs, locales/pl/ui-misc3.ftl, locales/en/ui-misc3.ftl, 00-dispatch.md). Brak zmian w gra/. git diff --check czysty. FC nie zmieniał kodu i niczego nie commitował.
UWAGA: SHA podany w zleceniu (e9efcf77503b0c2b1b5a0a9a3b1d7c1f0a8e1a2b) nie istnieje w repo. Najbliższy istniejący commit to e9efcf77501b63a8903bf1b39a193764a6bc5614, będący HEAD brancha. Pomiary wykonano na HEAD. Orkiestrator powinien poprawić SHA w zleceniu.

ODPOWIEDZI NA ZARZUTY: brak (każdy zarzut liczony jako PRZYJMUJĘ, §3c pkt 2).

ORZECZENIA PER ZARZUT:
1. src-tauri/frontend-v2/tools/dom-harness/mutate.mjs:28 (SyntaxError) — NAPRAW (naprawa obecna w e9efcf7750, zweryfikowana). Wpis M6 ma teraz cudzysłowy podwójne, plik parsuje się (node --check exit 0). Wzorzec M6 trafia 1× w widoku pinned (pinnedBytes, odwrócone t()), 0× w surowym pliku, co jest zgodne z konstrukcją harnessu. npm run harness:mutate: mutacji=14 niewykrytych=0, M6 WYKRYTA (EXIT=1), pliki przywrócone bajtowo, EXIT 0.
2. src-tauri/frontend-v2/src/ui/perfReport.ts:310-320 + main.ts:216-224 (chip nieodświeżany) — NAPRAW (naprawa obecna, zweryfikowana statycznie). main.ts dodaje refreshPerfReportChip (id 'civ-perf-chip' = CHIP_ID z perfReport.ts:22), wywoływany z refreshTranslatedViews, które jest podpięte pod onLanguageChange (main.ts:232). Chip odświeża textContent i title. Nie sprawdzono w przeglądarce (nie jest to kryterium zlecenia).
3. (nit) perfReport.ts:194-204 (zapisany tekst w localStorage w języku z chwili generowania) — ODDAL. Teza prawdziwa (persistPerfReport zapisuje text z buildPerfReportText, modal czyta zapisany tekst w linii 268). Poza zakresem tematu zgodnie z zarzutem; do osobnego tematu.

NOWA WADA ZNALEZIONA PRZEZ FC (blokuje K3): src-tauri/frontend-v2/src/main.ts:216 — komentarz po polsku („Chip raportu czasów …”, dodany w e9efcf7750). check-new-code-en --mode error zwraca 1 blokadę (new-code-en: 1 hit(s)). Wymagana poprawka: przepisać ten komentarz na angielski (jedna linia, bez zmiany kodu). Kod poza komentarzem jest poprawny.

TESTY (K1 — tabela):
| kryterium | pomiar (polecenie i wynik) | wynik |
| K1a: brak polskich napisów na stałe w perfReport.ts | grep UI-literałów bez t(): brak (jedyne polskie znaki to komentarze i regex /ł/g w slugLabel, nie tekst UI); 41 kluczy t('prr-…') użytych | spełnione |
| K1b: tekst PL bez zmian znak w znak | pinnedBytes(perfReport.ts e9efcf7750) porównany cmp z git show 042e469dbd:…/perfReport.ts → IDENTICAL; check (verify-repin-r4-exclusions niezgodnych=0, verify-repin-ui3-copies niezgodnych=0) exit 0 | spełnione |

TESTY (K2 — tabela):
| K2a: EN dodany (klucze PL = EN) | diff kluczy prr-* pl/ui-misc3.ftl vs en/ui-misc3.ftl: 41 = 41, parity-ok; brak kluczy użytych w kodzie w PL/EN | spełnione |
| K2b: testy i18n zielone | npm run test:i18n: pass 7, fail 0, exit 0 | spełnione |
| K2c: harness:i18n | npm run harness:i18n: WYNIK PASS, brak w en: 0, brak w pl: 0, exit 0 | spełnione |
| K2d: przełączanie języka zielone | pokryte pośrednio przez harness:i18n (PASS); osobnego testu przełączania w przeglądarce nie uruchomiono | niezmierzone osobno (patrz BLOKADY) |

TESTY (K3 — tabela):
| K3a: typecheck | npm run typecheck (tsc --noEmit): exit 0 | spełnione |
| K3b: check | npm run check: exit 0 (verify-* niezgodnych=0, verify-port-completeness bez_wpisu=0) | spełnione |
| K3c: node --test | node --test tools/i18n/check-new-code-en.test.mjs: exit 0 (pass). Nie uruchomiono innych plików node --test (zlecenie nie wskazuje pliku) | spełnione częściowo |
| K3d: harness:i18n | exit 0, WYNIK PASS | spełnione |
| K3e: check-new-code-en 0 blokad | node tools/i18n/check-new-code-en.mjs --mode error --base 042e469dbd --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch claude-wip/d5-raport-czasow → exit 1, 1 blokada: src-tauri/frontend-v2/src/main.ts:216 (polski komentarz) | NIESPEŁNIONE |
| K3f: brak npm run build/dev w gra/ | nie uruchamiano; zmian w gra/ brak (git diff --name-only | grep gra/ pusty) | spełnione |

Kryteria niemierzalne: przełączanie języka w przeglądarce (K2d, brak wymogu uruchomienia natywnej aplikacji w zleceniu); cargo nie było wymagane (zmiana tylko frontendowa).

Dodatkowe pomiary: npm run harness:mutate z pin-dir z git archive edb8fb56 (gra/src, gra/data; tylko odczyt) — 14/14 wykryte, 50 s wall, user 1m8s.

BLOKADY: (1) check-new-code-en: polski komentarz main.ts:216 (K3e). (2) SHA w zleceniu nie istnieje w repo. (3) Przełączanie języka w przeglądarce nie zmierzone osobno. (4) Pozostałe pliki node --test poza check-new-code-en.test.mjs nie uruchomione.

RUNDY: 1/10 (rozstrzygnięcie FC r1; wynik FAIL, poprawka wymagana w rundzie 2).
NASTĘPNY KROK: Operator r2 (ta sama gałąź, to samo ID): przepisać komentarz main.ts:216 na angielski; następnie Evaluator i Final Control ponownie uruchamiają check-new-code-en (0 blokad), typecheck, check, test:i18n, harness:i18n i harness:mutate. Nie zmieniać niczego poza tym komentarzem i poza zarzutami ODDAL.
DEPLOY/PUSH: NIE WYKONANO

DEFENSE NEEDED: tak. Ustalenia do naprawy: 1) main.ts:216 — komentarz po polsku, przepisać po angielsku (check-new-code-en, K3e). 2) W zleceniu poprawić SHA końcowy na e9efcf77501b63a8903bf1b39a193764a6bc5614.
