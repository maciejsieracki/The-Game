STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K-CI-B-20261231
GOAL: Harnessy run-k06a…run-k09b i run-tile-yield (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI, a ich wyjątki są usunięte. Czerwone zostają w wyjątkach z powodem i linią błędu.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-kb, gałąź claude-wip/d5-harness-kb, baza ab1d44961d (zawiera 0e048d337e, CI-A). SHA końcowego commita: pole commit wyniku.
  Allowlista (tylko te pliki, git add konkretnych plików):
  - .github/workflows/frontend-v2.yml: +34 linie. Nowy krok "K-series harnesses B (jsdom, pin repin-ui3-9b019a7d)" po kroku K-A (timeout-minutes 3, pin z web-pins.sh sha repin-ui3-9b019a7d, git archive gra/src gra/data) z 8 poleceniami node; nowy krok "Harness tile-yield (Chromium)" po instalacji Playwright (PLAYWRIGHT_DIR, PLAYWRIGHT_BROWSERS_PATH z jobu, bez --chromium).
  - src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: usunięte 9 wpisów zielonych; 15 czerwonych ma przepisane powody z pomiaru PRZED (kod wyjścia, linia błędu).
  - tools/bramki-przed-push.map.json: nowa bramka frontend-v2-harnesy-kb (bash -c z &&, pin 9b019a7d8 z git archive), dopisana do lokalne frontend-v2.yml; 9 rozbieżności (wzorce node kroku CI, powód) i 1 dla run-tile-yield (tylko CI: Chromium/Playwright).
  - katalog runu: ten raport.
  Nie zmieniano: package.json, gra/, pinów (web-pins.tsv poza allowlistą), progów, oczekiwań, harnessów. Bez git add -A, bez push, PR, merge, deployu, bez npm run build/dev w gra/. Nie uruchamiano natywnej aplikacji Tauri, cargo nie użyto (CARGO_TARGET_DIR nie powstał).

K1 PRZED (lokalnie, Node 22.24.0, 4 rdzenie współdzielone; pin z nagłówka harnessu; czas = real, user):
  run-k06a-units      rc=2  0,13 s  CZERWONY: esbuild bez loadera .svg?raw (src/ui/icons/brand/tier1/res-science-24.svg?raw, menu-emblem.svg?raw)
  run-k06a-wiring     rc=2  0,10 s  CZERWONY: ten sam błąd esbuild .svg?raw
  run-k06b-units      rc=2  0,60 s  CZERWONY: esbuild .svg?raw (edb8fb56 i 86d510c66)
  run-k07a-units      rc=1  0,31 s  CZERWONY: 192 rozbieżności z 5296 porównań (edb8fb56); 86d510c66 też rc=1
  run-k07b-units      rc=2  0,61 s  CZERWONY: esbuild Unexpected "}" pin.ts:104:6 (edb8fb56); 86d510c66 też rc=2
  run-k08a-units      rc=0  0,17 s  ZIELONY (wektorów 48, różnic 0), bez pinu
  run-k08b-rail       rc=1  1,23 s  CZERWONY: 30 różnic z 87 (np. cityPanel.ts:11996 "if (id) card.id = id;")
  run-k08b-title-pin  rc=2  0,45 s  CZERWONY: zakres el 922-929 nie pasuje do pinu (edb8fb56; 86d510c66: 0/1 zgodnych)
  run-k08b-title      rc=1  0,61 s  CZERWONY: 12 z 34 porównań (np. cityPanel.ts:11849 ".closest('.civ-ux-left')")
  run-k08c-owned-purchase-pin rc=2 0,44 s CZERWONY: zakres renderBuildingsOwned 9504-9575 nie pasuje (edb8fb56, 86d510c66)
  run-k08c-podzial-pin rc=0 0,71 s ZIELONY przy pin-dir 9b019a7d8 (20/20); przy edb8fb56 i 86d510c66 rc=2 (zakres). Patrz NOTES 2.
  run-k08c-praca-pin  rc=2  0,44 s CZERWONY: zakres buildPracaDetailCard 5040-5112 nie pasuje (edb8fb56, 86d510c66)
  run-k08c-wiring     rc=0  0,64 s ZIELONY przy 9b019a7d8 (28/28); przy edb8fb56 i 86d510c66 rc=1 (27/28)
  run-k08d-handel-pin rc=2  0,45 s CZERWONY: zakres ownerHasMennica 1401-1409 nie pasuje (edb8fb56, 86d510c66)
  run-k08d-religia-pin rc=2 0,46 s CZERWONY: zakres appendCompositionBlock 3907-3927 nie pasuje (edb8fb56, 86d510c66)
  run-k08d-wealth-pin rc=2  0,49 s CZERWONY: zakres appendWealthCompactStrip 4340-4397 nie pasuje (edb8fb56, 86d510c66)
  run-k08d-wiring     rc=0  0,10 s  ZIELONY (35/35), bez pinu
  run-k08e-pin        rc=2  0,68 s  CZERWONY: esbuild Unexpected "}" pin-k08e-karty-a.ts:17:0 (edb8fb56, 86d510c66)
  run-k08e-wiring     rc=0  0,12 s  ZIELONY (50/50), bez pinu
  run-k09a-deps       rc=0  0,13 s  ZIELONY (5/5), bez pinu
  run-k09a-pin        rc=2  1,33 s  CZERWONY: esbuild Unexpected ")" pin-k09a.ts:106:4 (edb8fb56)
  run-k09a-wiring     rc=0  1,20 s  ZIELONY (10/10), bez pinu
  run-k09b-wiring     rc=0  2,20 s  ZIELONY (36/36), bez pinu
  run-tile-yield      rc=0  1,50 s  ZIELONY ("OK: panel rows 6, icons 13 x 16px, errors 0"); lokalnie: system Chrome (/usr/bin/google-chrome) i Playwright z /opt/node-tools. Kontrola --mutate: rc=1 (czerwień wykryta).
  Logi PRZED: /tmp/claude-0/s/978716030049/scratchpad/k-b-pre/ (summary-pre.txt, <harness>.log, alt-*.log).

K2 PO:
  Zielone (9) biegną w jobie frontend-v2: 8 jawnych poleceń node w kroku "K-series harnesses B" (run-k08a-units bez pinu; run-k08c-wiring i run-k08c-podzial-pin z --pin-dir z repin-ui3-9b019a7d; run-k08d-wiring, run-k08e-wiring, run-k09a-deps, run-k09a-wiring, run-k09b-wiring bez pinu) oraz run-tile-yield w kroku "Harness tile-yield (Chromium)" po instalacji Playwright. Wpisy tych 9 usunięte z listy wyjątków.
  Czerwone (15) zostają w wyjątkach z powodem, kodem wyjścia i linią błędu z pomiaru PRZED. Progi, pin i oczekiwania nie zmienione.
  Lokalny replika kroku CI B (ci-like-b.sh, ta sama kolejność, ten sam git archive 9b019a7d8): 8/8 zielonych, rc=0 (2 przebiegi).
  Guard: node tools/check-dom-harness-ci.mjs: ok; harness files reached from CI: 27; run-*.mjs poza CI z wpisem: 44. Test guardu: pass 15, fail 0.

K3 czas:
  Krok B (replika CI-like, wall/user): 6,76 s / 5,02 s i 6,94 s / 5,20 s (sys 0,5-0,6 s, w tym git archive). Limit kroku: timeout-minutes 3 (zapas ok. 170 s).
  Krok tile-yield: 1,50 s wall lokalnie (system Chrome). Czas na runnerze ubuntu-latest nieznany do pierwszego runu CI.
  Limit joba bez zmian (25 min).

K4 bramki (po commitcie):
  node tools/check-dom-harness-ci.mjs: rc 0. node --test tools/check-dom-harness-ci.test.mjs: pass 15 fail 0.
  actionlint .github/workflows/frontend-v2.yml: rc 0.
  node --test tools/bramki-przed-push.test.mjs: pass 66 fail 0 (przed dopisaniem bramki: 1 czerwona, K2 - rozbieżności).
  node --test tools/*.test.mjs tools/i18n/*.test.mjs (src-tauri/frontend-v2): tests 207, pass 202, fail 0, skipped 5 (jak w CI-A).
  node tools/i18n/check-new-code-en.mjs --base ab1d44961d0fa2599990249740d0b0a2d7e39340 (z korzenia repo): 0 trafień, 34 linie dodane w 1 pliku (frontend-v2.yml), own commits 2, mode=error.
  git diff --check: rc 0.
  Lokalna bramka frontend-v2-harnesy-kb (bash -c z &&, pin 9b019a7d8): rc 0.

TESTY: patrz K1-K4. Wszystkie wyniki z tego worktree, Node 22.24.0.
BLOKADY:
  - Brak realnego runu CI: czas joba i działanie kroku tile-yield na runnerze (Playwright z PLAYWRIGHT_BROWSERS_PATH, wykrycie chromium) są niezweryfikowane.
  - 15 harnessów czerwonych (lista w K1) poza CI: błędy loadera .svg?raw (tools/dom-harness/build.mjs, poza allowlistą), zakresy pinów i błędy esbuild wyciętych zakresów, rozbieżności wartości (k07a, k08b-rail, k08b-title). Naprawa wymaga zmian poza allowlistą lub zmiany oczekiwań - nie wykonano.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator (weryfikacja K1-K4 na commicie i tym raporcie), potem Final Control. Integracja, push i PR tylko po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

NOTES dla Evaluatora:
  1. Trailery commita: dispatch podaje Co-Authored-By: Claude <noreply@anthropic.com>; obowiązująca w sesji instrukcja atrybucji podaje Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>. Użyto wersji z instrukcji sesji (drugi wiersz i Claude-Session bez zmian). Do potwierdzenia przez orkiestratora.
  2. run-k08c-podzial-pin: nagłówek pliku (wiersz 3) mówi pin edb8fb56, ale zakresy i kotwice w pliku (5212-5288, komentarz "UI-3-E: web 9b019a7d8") są pinu 9b019a7d8 i tylko przy nim przechodzą (20/20). Wpis zielony przy repin-ui3-9b019a7d, nagłówek NIE poprawiony (poza allowlistą). Jeśli Evaluator uzna, że liczy się wyłącznie pin z pierwszego zdania nagłówka, należy usunąć krok/wpis podzial z CI. To jest decyzja do potwierdzenia, nie zmieniono oczekiwań.
  3. Pin "6d510c66" w nagłówkach (k06b, k08b-title-pin, k08c-owned-purchase, k08c-praca, k08d-*) nie jest pełnym SHA w repo. Najbliższy pełny pin w repo: 86d510c667268880414d693532ca012c9310589e (newgame, rev 86d510c66, w web-pins.tsv). Harnessy zbadano przy 86d510c66 i przy edb8fb56; czerwone w obu. Zapisane jako wynik pomiaru, nie jako założenie naprawy.
  4. Wiring-harnessy bez --pin-dir (k08a, k08d, k08e, k09a-deps, k09a-wiring, k09b) nie czytają pinu; tak samo jak run-k03 w CI-A.
  5. Weryfikacja ci-like kroku B i bramki frontend-v2-harnesy-kb działa z worktree tematu; CI-A nie została zmieniona poza wspólnym plikiem workflow (nie dotknięto jej kroku).
