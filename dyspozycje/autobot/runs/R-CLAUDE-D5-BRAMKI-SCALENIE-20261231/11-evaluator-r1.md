STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SCALENIE-20261231
GOAL: Scalić claude-d5-kbp-fc (26d5e6ef31) i claude-d5-okol-fc (56d8fba45c) w claude-wip/d5-bsc; zachować bramkę repin-render3, strażnika harness i --wszystkie; K2 harness zielony; merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów (K1-K3).
ZMIANY/COMMIT: ocenione 53521c7e53 (claude-wip/d5-bsc), baza 02f7587644 jest przodkiem. Zakres względem bazy = allowlista: tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, src-tauri/frontend-v2/tools/dom-harness/{k-odstepstwa.mjs, mutate-k08c-literals.mjs, mutate-k08c-przezycia.json, prove-k08c-owned-39-rownowaznosc.mjs (nowy), run-k06b-units.mjs, run-k08c-owned-purchase-pin.mjs}, katalogi runów (dyspozycje/autobot/runs/…). Pliki z obu merge'y (także runy innych tematów wchodzące z kbp/okol) mieszczą się w klauzuli „pliki z merge". Brak zmian w gra/ i .github/ poza merge'ami. Struktura merge: 63d36f69d4 (parenty adc7b31252 + 26d5e6ef31 = kbp) i a38382b37e (parenty 63d36f69d4 + 56d8fba45c = okol), oba --no-ff, w tej kolejności. git diff --check na zmienionych plikach: czysto. Nie commitowano, nie pushowano, nie zmieniano kodu.
TESTY (własny świeży worktree --detach 53521c7e53, usunięty po ocenie):
- K1: git rev-parse potwierdza parenty merge'ów; map.json po merge'u jest poprawnym JSON. Rozwiązanie konfliktu: wyjatkiHarness zawiera wpis tile-yield (kbp), a lista lokalne zawiera frontend-v2-repin-render3 (ren3). Obie strony zachowane. Krok CI tile-yield (frontend-v2.yml:333) ma odpowiednik w wyjątkach.
- K3: git merge-tree --write-tree 53521c7e53 origin/rust-port-wip/civ3-claude-20261220 → exit 0, bez konfliktów.
- node --test tools/bramki-przed-push.test.mjs: 84/84 pass, w tym testy K2 harness (poz. „every CI dom-harness step…” i „K2 harness guard…").
- node --test tools/*.test.mjs: 780/780 pass, 0 fail.
- actionlint .github/workflows/*.yml: exit 0.
- node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs: ok, harness z CI: 59, run-*.mjs poza CI z wejściem: 22 (exit 0).
- npm ci w src-tauri/frontend-v2 (worktree własny): exit 0, 60 pakietów.
- npm run check (frontend-v2): exit 0.
- npm run verify:repin-render3 -- --require-web: OK (9 plików webu, 3 kotwice Rust), exit 0.
- npm run verify:repin-render3:mutate: self-test 30/30, negatywy 6/6, exit 0.
- frontend-v2-testy-node (polecenie z mapy, pin nie dotyczy): 1023 testów, 1016 pass, 0 fail, sonda 98436 wpisów, check-frontend-ci-paths ok, exit 0.
- run-k06b-units.mjs --pin-dir <git archive 9b019a7d8 gra/src gra/data>: exit 0, 20 jednostek.
- run-k08c-owned-purchase-pin.mjs --pin-dir <ten sam pin>: exit 0, 61/61 zgodnych.
- prove-k08c-owned-39-rownowaznosc.mjs: exit 0, jsIdentyczne=true (4073 B).
- k-odstepstwa.mjs: exit 0.
- mutate-k08c-literals.mjs --pin-dir <pin> --batch owned: mutacji 39, zabite 36, przeżyły 1 (owned:39, równoważny z dowodem), NIEZMIERZONE 2 (owned:78, owned:80, R4 nazwa znacznika). Exit 1 wynika z tych dwóch NIEZMIERZONYCH (skrypt zwraca 0 tylko gdy wszystkie są ZABITE lub udowodnione równoważne). Zgodne z dopiskiem Final Control K08C r2 (wariant a).
- Nie zweryfikowano lokalnie: zielone K-series w CI (agenci nie uruchamiają CI; brak dostępu z tej sesji do wyników CI), uruchomienia natywnej aplikacji Tauri (zakazane dispatchem), --wszystkie w pełnym zakresie cargo (poza zakresem tego tematu).
- Cargo: nie uruchamiano, CARGO_TARGET_DIR nie powstał.
- Pomiar czasów: nie dotyczy (brak kryterium czasowego w dispatchu).
BLOKADY: brak blokad technicznych dla tego tematu. Zewnętrznie: zielone CI K-series do potwierdzenia po pushu (poza tą oceną).
RUNDY: 1/10
NASTĘPNY KROK: Final Control R1 (ten sam TEMAT). Integracja i push wyłącznie przez orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. nit — dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-SCALENIE-20261231/10-operator-r1.md (linia „Commit z niniejszym raportem: SHA w polu commit”): pole SHA jest nieuzupełnione placeholderem; raport nie zawiera identyfikatora commita z tą treścią. Oczekiwana poprawka: wpisać SHA commita raportu albo „SHA nadaje orkiestrator”. Bez wpływu na kod.
2. nit — src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs:92: skrypt kończy EXIT 1 przy dwóch NIEZMIERZONYCH (owned:78, :80) mimo zaakceptowanego wariantu (a) z K08C r2. Mutate-k08c-literals nie jest wpięty w workflow ani w mapę bramek (brak odwołania w .github/workflows/*.yml i tools/bramki-przed-push.map.json), więc bramki nie blokuje. Oczekiwana poprawka (opcjonalna, wg sugestii Final Control K08C r2): licznik nieZmierzone / kod wyjścia traktujący NIEZMIERZONO z powodem jako dopuszczalny, albo odnotowanie w runie, że EXIT 1 to oczekiwany wynik.
3. nit (proces, bez wpływu na wynik) — 10-operator-r1.md, sekcja TESTY: pierwszy commit merge kbp (63d36f69d4) wykonano z --no-verify. Treść merge'a i wynik testów są zweryfikowane powyżej; warto odnotować w rejestrze, że hook nie został uruchomiony przy tym commicie.
