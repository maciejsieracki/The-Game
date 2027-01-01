STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-P5-CI-20270101
GOAL: Poz. 126: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire, run-cityux poza CI. Wpiąć w CI zielone (na przypiętym pinie), czerwone zostawić z dokładnym powodem; bramki zielone.
ZMIANY/COMMIT: b202191d405030e866744ee8eb7dbebcc49a4fd1 (branch claude-wip/d5-p5ci, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-p5ci), parent 67bfb2e18d (dispatch).
  Allowlista (3 pliki, zgodne z INFRA):
  - .github/workflows/frontend-v2.yml (+2): krok "K-series harnesses (jsdom, pin-manifest)", run-cityux z --pin-dir "$pin_dir" (pin-manifest edb8fb56).
  - src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: usunięty wpis run-cityux; 5 wpisów czerwonych z konkretnym powodem (EXIT, liczby różnic, moduły).
  - tools/bramki-przed-push.map.json: run-cityux dopisany do bramki frontend-v2-harnesy-k (ten sam pin edb8fb56) + wiersz wyjatkiHarness dla argv kroku CI; opis bramki zaktualizowany.
  Bez zmian w gra/, src/controller, Rust. Nie zmieniano WERSJE.md. Brak push, merge, PR.
  Raport (ten plik) nie jest w commicie (zapis untracked, żeby nie było cyklu SHA).
TESTY:
  K1 — stan PRZED (pin edb8fb56, `node tools/dom-harness/run-X.mjs --pin-dir <git archive edb8fb56 gra/src gra/data>`, jsdom, bez przeglądarki):
  | harness | EXIT | wynik | czas real/user |
  | run-level1a | 1 | 3618 przyp., 496 różnic (unitCardStatus 282, unitRecruitCard 79, siegeMapPanel 114, diplomacyDealDisplay 4) | 6,9 s / 8,9 s |
  | run-level2 | 1 | 1784 przyp., 485 różnic, jsdomErrors 354 (armyStackHud 237, buildModeHud 138, diploListHud 49, armySplitPanel 23, armyMergePickPanel 20, unitPanelHud 12, unitActionBarHtml 4, techTreeView 2) | 68 s / 61 s |
  | run-c4 | 1 | 1649 przyp., 22 różnice (entityCards/renderer 12, entityCards/buildingAdapter 10), jsdomErrors 75 | 16 s / 19 s |
  | run-cycles | 1 | 6394 przyp., 2735 różnic (diplomacyTradeBasket 1592, hexContextTooltip 920, diplomacyAudience 162, sidePanelHud 56, preBattle 4, sidePanelEventFilter 1) | 179 s / 171 s |
  | run-hud-empire | 1 | 927 przyp., 842 różnice (empireDetailPanel 720, hud 112, empireDetailTypes 10) | 142 s / 73 s |
  | run-cityux | 0 | 164 przyp., 0 różnic, jsdomErrors 0 | 4,0 s / 4,9 s |
  Pomiary równoległe z innymi tematami na 4 rdzeniach; czasy real są zawyżone, user podawany jako miara CPU.
  Wynik K1: tylko run-cityux był zielony i już nie był w CI (wpis w wyjątkach bez powodu pinowego). Pozostałe pięć: czerwone, nie są w CI.

  K2 — zmiany: run-cityux wpięty do kroku pin-manifest (po run-k04b-units) i do lokalnej bramki. Wpisy wyjątków czerwonych zaktualizowane (konkretne liczby i moduły; wcześniej tekst "not wired ... separate topic").
  Ponowny pomiar PO: run-cityux EXIT 0, 164 przyp., 0 różnic, real 5,1 s / user 5,3 s.
  Dodany czas kroku CI: ok. 4-5 s real (jeden harness jsdom, bez przeglądarki).

  K3 — bramki (po commicie):
  - node tools/check-dom-harness-ci.mjs: ok; harness files reached from CI 65 -> 67; run-*.mjs poza CI z wpisem: 17 -> 16.
  - node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs tools/check-web-pins-ci.test.mjs: 33 pass, 0 fail.
  - node --test tools/bramki-przed-push.test.mjs (repo root tools/): 87 pass, 0 fail.
  - actionlint .github/workflows/frontend-v2.yml: rc 0 (actionlint 1.7.12).
  - git diff --check: czysto.
  - tools/i18n/check-new-code-en.mjs --base 4263d599: 0 trafień; 2 linie dodane w 1 pliku sprawdzone.
  - JSON wszystkich trzech plików: parsuje się.
  - git status po commicie: czysto (node_modules frontend-v2 w worktree, ignorowane).
  Nie uruchamiano: cargo (brak zmian w Rust), Playwright/przeglądarki (brak zmian w kroku tile-yield), pełnych mutacji (nie dotyczą dodanego harnessu; brak mutate-cityux w tym zakresie nie był wymagany).
BLOKADY:
  - Pięć czerwonych harnessów (level1a, level2, c4, cycles, hud-empire) nie zostało naprawionych w tej rundzie. Różnic jest od 22 do 2735 na harness, w wielu modułach. Naprawa bez osłabiania asercji i bez zmian src/controller wymaga analizy każdego modułu i jest poza zakresem rundy 1. Zostają wyjątki z konkretnym powodem (K2 to dopuszcza).
  - Nie sprawdzono w webie (pin 07d2fbd72), czy różnice są odchyleniem portu, czy błędem harnessu. To jest pierwsza rzecz do zrobienia w kolejnej rundzie przed ewentualną naprawą. Nie zgłaszam DECISION_REQUIRED, bo to nie jest pytanie do człowieka, tylko analiza do wykonania.
  - Odchylenie od dispatchu: stopka commita. Dispatch prosił o Co-Authored-By: Claude <noreply@anthropic.com>. Zgodnie z instrukcją systemową o atrybucji użyto Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session (ta sama sesja).
  - Sprzeczność w dispatchu: GOAL mówi o pinie web-pins.tsv, a nagłówki harnessów i instrukcja CI (pin-manifest) wskazują edb8fb56. Użyto edb8fb56, zgodnie z krokiem CI.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator R1 — zweryfikować commit b202191d40 (allowlista, 3 pliki, bramki z sekcji K3), zweryfikować pomiary K1 (powtórzyć run-cityux i jeden czerwony harness), ocenić, czy powody wyjątków są konkretne. Potem Final Control. Osobny temat na naprawę czerwonych harnessów (najpierw analiza względem web 07d2fbd72).
DEPLOY/PUSH: NIE WYKONANO
