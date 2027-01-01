# 13-final-control-r1 — R-CLAUDE-D5-WEB-COMPARE-SCALENIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-SCALENIE-20270101
GOAL: scalenie bieżącego wip (bb3a62e584) do gałęzi web-compare; konflikt w .github/workflows/rust-renderer.yml rozwiązany jako suma obu stron; K1–K3 ze 00-dispatch.
ZMIANY/COMMIT: 4d59ad45560d0608fa7e0e95aeff3082e891d8e7 (gałąź claude-wip/d5-wcms). Merge 378ff31ca2 (dwa rodzice: bba6468d56 = dispatch, bb3a62e584 = wip; merge bez rebase). Commit 4d59ad4556 dodaje tylko raport Operatora. Allowlista: hand-zmiany merge'a w .github/workflows/rust-renderer.yml, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/check-web-compare-high.mjs, tools/check-web-compare-high.test.mjs, tools/ci-persist-credentials.mjs oraz katalog runu. Baza merge-base(4d59ad45, 50724eca) = 50724eca (zgodnie z dispatchem). Wip tip (origin/rust-port-wip/civ3-claude-20261220) = bb3a62e584, nowszych commitów wip nie ma.
TESTY: patrz tabela K1–K3 niżej. Wszystkie bramki zielone na 4d59ad45. Cargo nie uruchamiany (brak kryterium cargo w dispatchu); CARGO_TARGET_DIR nie tworzony, nic do usunięcia. Worktree FC (fc-OMPARE-SCALENIE-20270101-r1) usunięty.
BLOKADY: brak blokad technicznych. Uwagi poniżej (nie blokują integracji).
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora po FC (bez push/deploy bez osobnej autoryzacji); przed integracją rozstrzygnąć uwagę 2 (gałąź docelowa claude-d5-wcmp-fc nie istnieje w tym klonie).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi

Lista zarzutów w dispatchu: brak. Lista odpowiedzi: brak (nie była potrzebna). Nie ma czego rozstrzygać numerem NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## K1 — scalenie i rozwiązanie konfliktu

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Merge bez rebase, dwóch rodzicow | `git log --format='%H %P' -1 378ff31ca2`: rodzice bba6468d56 i bb3a62e584 | spełnione |
| Brak znaczników konfliktu | `grep -nE '^(<<<<<<<\|=======\|>>>>>>>)' .github/workflows/rust-renderer.yml`: brak trafień | spełnione |
| Sceny high: suma obu stron, bez duplikatów | high-1: 62 scen, high-2: 67 scen, razem 129 unikalnych, `sort \| uniq -d`: pusto; zbiór identyczny z jednym krokiem high z wip (129 scen, `diff` bez różnic) | spełnione |
| Nowe sceny z wip w dokładnie jednym shardzie high | Nowe względem ours (124 sceny): battle_deploy, battle_deploy_hover, battle_deploy_blocked, battle_deploy_drag, battle_deploy_def. Każda wystąpiła dokładnie raz w high-1 ∪ high-2 (`uniq -d` pusto) | spełnione |
| Medium i low bez zmian względem wip | Lista medium `all` (jak wip); lista low 16 scen: `diff` z wip bez różnic | spełnione |
| Kroki i env wip w shardach high | Step high wip (WEB_COMPARE_QUALITY=high, WEB_COMPARE_OUT=high, sprawdzenie SKIPPED, sprawdzenie msaa samples=4) powtórzony w high-1 i high-2 (odczyt linii 560–577 i 686–701). Negatywny test llvmpipe w high-1 (linia 578) | spełnione |
| Straznik pokrycia i podsumowanie w summary | Krok `Web compare high list covers every scene` i `Web compare summary` w web-compare-summary, `if: always()` zachowane; needs na 4 jobach | spełnione |
| Wszystkie nie-komentarzowe linie dodane przez wip zachowane | Porównanie zbiorów linii (przycięte): brak w wyniku wyłącznie linii celowo przeniesionych: nazwa kroku high (shard 1/2, 2/2), artefakty `web-compare-high-1/2`, `web-compare-metrics-*`, warunki baseline rozszerzone o `needs.*.result` (linie 953, 980), nazwa joba (wariant z `: medium` itp.), ścieżki artefaktów `web-compare-*` wymienione wyżej | spełnione (adaptacja do podziału) |
| Linie hand-written w merge | `git show --cc 378ff31ca2`: 1 linia `++` (lista WEB_COMPARE_SCENES high-2 z pięcioma nowymi scenami), po angielsku | spełnione |
| Numery linii w mapie bramek | `tools/bramki-przed-push.map.json` cytuje „linie 943-946” dla kroku Web compare summary; w wyniku linie 943–946 to dokładnie ten krok | spełnione |

## K2 — bramki

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| actionlint 0 | `actionlint .github/workflows/rust-renderer.yml`: rc 0, bez wyjścia | spełnione |
| check-web-compare-high zielony | `node tools/check-web-compare-high.mjs`: „129 scenes in SCENES, 129 in the high step, 0 excepted”, rc 0 | spełnione |
| Test check-web-compare-high | `node --test tools/check-web-compare-high.test.mjs`: 24/24 pass | spełnione |
| Wszystkie tools/*.test.mjs zielone | `node --test tools/*.test.mjs` (27 plików): tests 822, pass 822, fail 0, rc 0 | spełnione |
| tools/i18n zielone osobno | `node --test tools/i18n/*.test.mjs`: pass 136, fail 0 | spełnione |

## K3 — diff i bramka języka

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| git diff --check | `git diff --check 50724eca92 4d59ad4556`: rc 0, bez wyjścia (także `bb3a62e584..4d59ad4556`) | spełnione |
| Bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 50724eca9222d1da42d4d8aab44b6163c7822ee0 --head 4d59ad45560d0608fa7e0e95aeff3082e891d8e7`: „new-code-en: 0 hit(s); 0 warning(s); 849 in-scope added line(s) in 10 file(s)”, rc 0 | spełnione |

Kryteria nieweryfikowalne: brak w K1–K3.

## Uwagi (nie wymagają poprawki przed integracją; defenseNeeded=false)

1. Allowlista a treść wip. Merge wnosi 29 plików spoza literalnej allowlisty (rust-port/renderer/**, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md, runy innych tematów). To treść wip, którą dispatch wprost każe scalić („treść z wip wchodzi scaleniem”). Ręcznie zmienione przez ten merge są wyłącznie w allowliście (lista w ZMIANY/COMMIT). Uwaga dla orkiestratora: przy ocenie zakresu tematu trzeba liczyć zakres od bb3a62e584, nie od bazy.
2. Gałąź docelowa z GOAL. GOAL mówi o scaleniu do `claude-d5-wcmp-fc` i o jednym SHA po FC. W tym klonie `claude-d5-wcmp-fc` nie istnieje (`git rev-parse` zwraca błąd). Nie jest to kryterium K1–K3, więc nie blokuje FC, ale orkiestrator musi ustalić, gdzie powstaje finalne SHA przed integracją.
3. Przeredagowane komentarze. Część komentarzy z wip (linie „Coverage of the high step below”, „Trend baseline … runs even after a failed medium step”) została przepisana pod podział na shardy. Znaczenie zachowane: summary jest `if: always()`, a baseline działa po porażce shardu. Bez wpływu na wykonanie.

## Zakres raportu

Dowody z K1–K3 zebrane na świeżym worktree z 4d59ad45560d0608fa7e0e95aeff3082e891d8e7, worktree usunięty po pomiarach. Katalogu raportów innych etapów nie czytano.
