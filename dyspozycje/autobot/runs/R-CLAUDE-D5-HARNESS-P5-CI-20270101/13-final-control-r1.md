STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-P5-CI-20270101
GOAL: Poz. 126: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire, run-cityux poza CI. Wpiąć w CI te zielone na pinie edb8fb56, czerwone zostawić z dokładnym powodem w dom-harness-ci-exceptions.json.
ZMIANY/COMMIT: Przegląd stanu f98b48c440ec0bbbdc16b9e0355d6a35ff47dfd8 (gałąź claude-wip/d5-p5ci), baza merge-base = 4263d5993111bc7b6c06805b9360738dc47e4486 (zgodna z dispatchem). Zakres vs baza, allowlista (.github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu): .github/workflows/frontend-v2.yml (+2), tools/bramki-przed-push.map.json (+/-), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (+/-), dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-P5-CI-20270101/00-dispatch.md. Poza allowlistą: brak. gra/: brak zmian. Commity: b202191d40 (CI run-cityux + opisy odstępstw), f98b48c440 (obrona r1). Nie commitowano niczego w ramach FC; worktree FC usunięty po pracy.
TESTY:
Tabela K1 (kryteria z dispatchu; dispatch zawiera wyłącznie K1–K3 i procedurę, bez dopisków rund; weryfikacja na świeżym worktree f98b48c):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: dla każdego z 6 harnessów obecny stan i powód z pliku wyjątków | `node tools/dom-harness/<h>.mjs --pin-dir <git archive edb8fb56 gra/src gra/data>` (cwd src-tauri/frontend-v2): run-cityux EXIT 0, 164 przypadków, różnic=0; run-c4 EXIT 1, 1649 przyp., różnic=22, jsdomErrors=75; run-cycles EXIT 1, 6394 przyp., różnic=2735; run-hud-empire EXIT 1, 927 przyp., różnic=842; run-level1a EXIT 1, 3618 przyp., różnic=496, jsdomErrors=0; run-level2 EXIT 1, 1784 przyp., różnic=485, jsdomErrors=354, consoleErrors=150 | spełnione (stan zmierzony, powody w pliku wyjątków zgodne z pomiarem) |
| K1: rozkład różnic na moduły zgodny z opisami wyjątków | per-moduł z logów: c4 renderer 12 + buildingAdapter 10 = 22; cycles diplomacyAudience 162 + diplomacyTradeBasket 1592 + hexContextTooltip 920 + sidePanelHud 56 + sidePanelEventFilter 1 + preBattle 4 = 2735; hud-empire empireDetailPanel 720 + hud 112 + empireDetailTypes 10 = 842; level1a unitCardStatus 282 + unitRecruitCard 79 + siegeMapPanel 114 + diplomacyDealDisplay 4 + armyMergePanel 12 + powerOverlayHud 4 + empireOverlayHud 1 = 496; level2 armyStackHud 237 + buildModeHud 138 + armySplitPanel 23 + armyMergePickPanel 20 + diploListHud 49 + unitPanelHud 12 + unitActionBarHtml 4 + techTreeView 2 = 485 | spełnione |
| K2: zielone na pinie dodane do kroku CI | `.github/workflows/frontend-v2.yml`: krok `run-logged.sh dom-cityux node tools/dom-harness/run-cityux.mjs --pin-dir "$pin_dir"` w bloku K-series, pin_dir = pin-manifest (edb8fb56, web-pins.tsv) | spełnione |
| K2: zielone dodane do lokalnej bramki | `tools/bramki-przed-push.map.json` frontend-v2-harnesy-k: run-cityux w `polecenia` z tym samym pinem; wzorzec w liście odstępstw CI (linia ~748) | spełnione |
| K2: czerwone nie dodane do CI bez naprawy | run-c4, run-cycles, run-hud-empire, run-level1a, run-level2 nie występują w workflow ani w bramce (`check-dom-harness-ci.mjs --list`) | spełnione |
| K2: przestarzałe wyjątki usunięte | wpis "not wired into CI by this topic" zastąpiony konkretnym powodem (EXIT, liczba różnic, moduły); wpis run-cityux usunięty z pliku wyjątków | spełnione |
| K2: zielony harness nie jest w wyjątkach (spójność) | `node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs` → exit 0, "harness files reached from CI: 67; run-*.mjs outside CI with an entry: 16" | spełnione |
| K3: strażniki zielone | check-dom-harness-ci.mjs exit 0; `node --test` src-tauri/frontend-v2/tools/*.test.mjs: 238 testów, 233 pass, 0 fail, 5 skipped; `node --test tools/*.test.mjs` (root): 805 pass, 0 fail; bramki-przed-push/ci-wyzwalacze/ci-logi testy: 125 pass, 0 fail | spełnione |
| K3: node --test zielone | jw. (0 fail) | spełnione |
| K3: actionlint 0 | `actionlint .github/workflows/*.yml` → exit 0 | spełnione |
| K3: git diff --check czysto | `git diff --check 4263d599..HEAD` → exit 0, brak wyjścia | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 4263d599 --head HEAD` → exit 0, "new-code-en: 0 hit(s); 0 warning(s); 2 in-scope added line(s) in 1 file(s)"; dodatkowo grep polskich diakrytyków w dodanych liniach .github/tools/src-tauri/frontend-v2/tools: brak | spełnione |
| K3: JSON poprawny | JSON.parse na tools/bramki-przed-push.map.json i dom-harness-ci-exceptions.json: ok | spełnione |
| K3: czas dodanych kroków (real, user) | run-cityux pin edb8fb56, 3 pomiary: 3,99 s real / 5,01 s user; 5,21 s / 4,74 s; 5,14 s / 4,50 s (load avg ~7,9 na 4 rdzeniach, równoległe tematy) | spełnione (zmierzone, zakres real 4,0–5,2 s, user 4,5–5,0 s) |
| K3: pełny łańcuch K-series z run-cityux (gate frontend-v2-harnesy-k) | polecenie z map.json, cały łańcuch: exit 0, real 15,0 s, user 12,3 s (pod obciążeniem) | spełnione (exit 0) |

Kryteriów niemierzalnych: brak.

Uwaga do pomiaru czasu: zapisany w mapie "3,7 s wall" (pomiar sprzed dodania run-cityux) nie został odtworzony przy obecnym obciążeniu; pełny łańcuch K-series z run-cityux zmierzono na 15,0 s real, czyli bez run-cityux około 10 s. Figura jest oznaczona jako sprzed dodania i pochodzi z innych warunków, więc nie jest to blokada; patrz nit 2.

BLOKADY: brak blokad formalnych. Wszystkie bramki K1–K3 spełnione. Nie uruchamiano natywnej aplikacji Tauri, nie zmieniano gra/, nie pushowano, nie mergowano.
RUNDY: 1/10
ZARZUTY (rozstrzygnięcie):
1. dom-harness-ci-exceptions.json, run-level1a: NAPRAW (już wykonane w f98b48c440). Na HEAD opis wymienia wszystkie 7 modułów: unitCardStatus 282, unitRecruitCard 79, siegeMapPanel 114, diplomacyDealDisplay 4, armyMergePanel 12, powerOverlayHud 4, empireOverlayHud 1; suma 282+79+114+4+12+4+1 = 496, zgodnie z pomiarem (run-level1a różnic=496). Zarzut "suma 479" odnosi się do stanu sprzed r1 (4263d599), nie do f98b48c. Brak dalszej poprawki.
2. tools/bramki-przed-push.map.json, opis frontend-v2-harnesy-k: NAPRAW (już wykonane w f98b48c440: podany zakres 4,0–5,1 s real i 4,8–5,3 s user oraz rozdzielenie pomiaru sprzed dodania run-cityux). Nit nieblokujący: własne pomiary dają real 4,0–5,2 s i user 4,5–5,0 s, więc zakres user w opisie (4,8–5,3) nie obejmuje jednego z trzech pomiarów (4,50 s). Sugerowana korekta: "4,0–5,2 s real, 4,5–5,3 s user" albo podanie dodatkowo zakresu z trzech pomiarów FC. Oraz "3,7 s wall" dopisać jako pomiar z innych warunków obciążenia. Nie blokuje integracji.
3. Proces (raport Operatora 10-operator-r1.md jako untracked w wt-p5ci, nie w commicie): ODDAL. Zgodnie z dispatchem katalogu raportów FC nie czyta; nie jest to wada kodu ani tezy technicznej. Obecność i zawartość raportów Operatora poza zakresem tego przeglądu.

TEZY Z ZARZUTÓW I ODPOWIEDZI: odpowiedzi nie przyszły (zgodnie z dispatchem każdy zarzut liczony jak PRZYJMUJĘ). Zarzuty 1–2 zweryfikowano na faktycznym stanie i są już naprawione w HEAD; zarzut 3 oddalony jako proces.

NASTĘPNY KROK: Integracja orkiestratora po decyzji o deployu/pushu. Brak wymaganych poprawek przed integracją. Nit 2 (zakres czasu w mapie) może być zrobiony przy najbliższym dotknięciu pliku.
DEPLOY/PUSH: NIE WYKONANO

NITY (nieblokujące):
1. tools/bramki-przed-push.map.json (frontend-v2-harnesy-k): zakres czasu run-cityux w opisie nie obejmuje pomiaru 4,50 s user; "3,7 s wall" niepowtarzalne przy obecnym obciążeniu (łańcuch z run-cityux 15,0 s real pod load avg ~7,9). Uzupełnić zakres i oznaczyć warunki pomiaru.
2. Dispatch (00-dispatch.md) nie zawiera dopisków rund poza K1–K3 i procedurą; przyjęto, że lista kryteriów jest kompletna.

ŚRODOWISKO: worktree FC /tmp/claude-0/s/978716030049/scratchpad/fc-5-HARNESS-P5-CI-20270101-r1 usunięty (worktree remove --force, prune); katalog pinu tymczasowy usunięty; npm ci wykonane tylko w tym worktree (usunięte razem z nim).
