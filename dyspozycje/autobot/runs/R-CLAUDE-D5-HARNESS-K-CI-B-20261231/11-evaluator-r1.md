STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K-CI-B-20261231
GOAL: Harnessy run-k06a…run-k09b i run-tile-yield biegną w CI, a ich wyjątki są usunięte. Czerwone zostają w wyjątkach z powodem i linią błędu.
ZMIANY/COMMIT: oceniany commit da4aa2a88ed173cecc3756b2dd2b99b6436c5050 (gałąź claude-wip/d5-harness-kb, baza ab1d44961d). Diff vs baza = 4 pliki, wszystkie w allowliście: .github/workflows/frontend-v2.yml (+34), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (9 wpisów usuniętych, 15 przepisanych powodów), tools/bramki-przed-push.map.json (+21 i rozbieżności), katalog runu (10-operator-r1.md). package.json, gra/, web-pins.tsv, harnessy nie zmienione. Nic nie commitowano w tej rundzie.
TESTY (świeży worktree --detach da4aa2a88e, usunięty po pracy; npm ci w src-tauri/frontend-v2; bez cargo i bez Tauri):
  - Krok CI-B odtworzony (pin z web-pins.sh sha repin-ui3-9b019a7d = 9b019a7d89090c7491a4c2ad75278a7a60d42a90, git archive gra/src gra/data): run-k08a-units rc=0; run-k08c-wiring --pin-dir rc=0; run-k08c-podzial-pin --pin-dir rc=0; run-k08d-wiring rc=0; run-k08e-wiring rc=0; run-k09a-deps rc=0; run-k09a-wiring rc=0; run-k09b-wiring rc=0. Krok B rc=0, real 6,93 s, user 4,91 s, sys 0,47 s.
  - run-tile-yield rc=0 (real 2,03 s, user 1,19 s), Chromium z /usr/bin/google-chrome, Playwright z /opt/node-tools (nie z PLAYWRIGHT_BROWSERS_PATH z CI).
  - Czerwone spot-check bez argumentów pin-dir: run-k07a-units rc=2, run-k08b-rail rc=2, run-k09a-pin rc=2 (operator mierzył rc=1 dla dwóch z nich, z innymi argumentami; nie odtworzyłem ich pomiaru PRZED, potwierdzam tylko rc≠0 i brak w CI).
  - node tools/check-dom-harness-ci.mjs: ok, 27 plików z CI, 44 run-*.mjs poza CI z wpisem. node --test tools/check-dom-harness-ci.test.mjs: pass 15 fail 0.
  - actionlint .github/workflows/frontend-v2.yml: rc 0.
  - node --test tools/bramki-przed-push.test.mjs: pass 66 fail 0.
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs (src-tauri/frontend-v2): tests 207, pass 202, fail 0, skipped 5.
  - node tools/i18n/check-new-code-en.mjs --base ab1d44961d (z korzenia repo): 0 trafień, 34 linie w 1 pliku, mode=error, rc 0. Uruchomione z katalogu src-tauri/frontend-v2 daje błąd ścieżki, to tylko zła ścieżka wywołania.
  - git diff --check ab1d44961d HEAD: rc 0.
  - JSON map i exceptions parsują się poprawnie. Bramki-przed-push testy zielone.
  - Trailery commita: Co-Authored-By: Claude Haiku 5.5 i Claude-Session zgodne z instrukcją sesji (rozbieżność z dispatchem opisana przez operatora w NOTES 1 - przyjmuję wersję sesji).
  - Nie uruchamiano: web-pins check z --log (wymaga logu probe z CI), oraz realnego runu CI.
BLOKADY:
  - Brak realnego runu CI: czas joba (K3 zmierzony lokalnie, 7 s względem limitu 3 min) i działanie kroku tile-yield na runnerze (PLAYWRIGHT_DIR, wykrycie chromium) niezweryfikowane.
  - 15 harnessów czerwonych poza CI, zgodnie z dispatchem.
RUNDY: 1/10
NASTĘPNY KROK: Obrona na ustalenie 1 (pin nagłówka podzial), potem Final Control. Bez integracji, pusha i PR przed READY_FOR_DEPLOY i osobną autoryzacją.
DEPLOY/PUSH: NIE WYKONANO

ZARZUTY (ustalenia do naprawy lub decyzji orkiestratora):
1. run-k08c-podzial-pin.mjs:2 (nagłówek) deklaruje pin edb8fb56, a krok CI (frontend-v2.yml, krok "K-series harnesses B", linia ok. 234) i gałąź bramki (map, frontend-v2-harnesy-kb) uruchamiają go przy repin-ui3-9b019a7d (9b019a7d8). Zielony wynik jest więc przy pinie innym niż w nagłówku, co sprzeciwia się K1 (pomiar "z pinem z nagłówka harnessu"). Sam harness (linia 5 i zakresy 5212-5288) jest pinu 9b019a7d8, więc nagłówek jest nieaktualny. Oczekiwana poprawka: zdecydować i zapisać w raporcie. (a) Wariant zalecany: poprawić nagłówek harnessu na 9b019a7d8 (plik poza allowlistą tematu, więc wymaga zgody/osobnego tematu), albo (b) usunąć krok i wpis podzial z CI i wrócić go do wyjątków z powodem pinu edb8fb56. Bez tej decyzji wpis zielony jest formalnie niezgodny z nagłówkiem.
2. Nota (nie wada kodu): run-tile-yield zmierzony lokalnie na systemowym Chrome, nie na Chromium z PLAYWRIGHT_BROWSERS_PATH jak w CI. Ścieżka CI nieprzetestowana, do potwierdzenia pierwszym runem CI.
