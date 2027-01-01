STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGICZAS-WIP-20261231
GOAL: Scalić wip 7605f5f776 (partia 10) z gałęzią logiczasu claude-wip/d5-lcw (baza 240e474151) bez konfliktów, z zachowaniem obu stron, zielonymi bramkami CI/tools i czystym merge-tree z origin/rust-port-wip/civ3-claude-20261220.

ZMIANY/COMMIT: Final Control nic nie zmienia i nie commituje. Zbadany stan: 228728a2353848cca4089b9e30dc3ecf6c3d6875 (gałąź claude-wip/d5-lcw). Łańcuch: 240e474151 (baza) → 2583a1871c (dispatch) → 56c56f2d40 (merge --no-ff 7605f5f776, parenty 2583a1871c i 7605f5f776) → 96e9ae5ee9b91f79a7e469b65fd350ecc440060b (raport Operatora) → 228728a235 (obrona). Zakres: gra/ nietknięte (git diff --name-only 240e474151 HEAD -- gra → 0 plików). Pliki poza .github/tools/suite_guard.rs to pliki wchodzące z wip 7605f5f776 (src-tauri, rust-port/renderer, locales, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md), czyli dozwolone przez allowlistę „pliki wchodzące z merge". Brak zmian w WERSJE.md.

TESTY (pomiary na 228728a, worktree --detach w /tmp/claude-0/s/978716030049/scratchpad/fc-CI-LOGICZAS-WIP-20261231-r1, usunięty po pomiarach; CARGO_TARGET_DIR prywatny, usunięty):

Tabela K1–K4 (kryteria z 00-dispatch.md; plik dispatchu na gałęzi ma tylko RUNDA 1/10, bez dopisków kolejnych rund):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: merge --no-ff 7605f5f77 bez rebase | `git merge-base --is-ancestor 7605f5f776 HEAD` → tak; `git log -1 --format=%P 56c56f2d40` → 2583a1871c 7605f5f776 (merge dwurodzicowy); `git merge-base HEAD 240e474151` → 240e474151 | spełnione |
| K1: obie strony w całości, logi przy failure() | liczba `failure()` w .github: wip 40, lokalna 2583 56, HEAD 56; `run-logged.sh`: wip 0, 2583 63, HEAD 66; usunięte linie wip vs HEAD (`git diff -U0 7605f5f776 HEAD -- .github`) zastąpione opakowaniami `run-logged.sh <nazwa> ...` (przykład: frontend-v2.yml `dom-k03`, rust-engine.yml `engine-parity`, `engine-all-targets`, `engine-bench-release`), sam krok „Test logs (only on failure)" z `if: failure()` obecny | spełnione |
| K1: joby linux-slow/windows-slow | `linux-slow` HEAD 1 (2583: 1), `windows-slow` HEAD 2 (2583: 2); slow targets step „Slow engine targets" obecny w rust-engine.yml | spełnione |
| K1: concurrency z github.sha także na wip | `github.sha` wip 14, HEAD 14; `concurrency:` HEAD 14 | spełnione |
| K1: kroki i strażnik K2 pin z partii 10 | test „K2 pin: every CI harness step with --pin-dir..." obecny w HEAD (tools/bramki-przed-push.test.mjs) i w wip; `parity_suite` HEAD 2 = wip 2; `web-pins.tsv` HEAD 13 = wip 13 | spełnione |
| K1 wyjątek: test B1 z 2583 | zob. zarzut 1: B1 nieobecny w HEAD, sprzeczny z polityką D5-165 z wip | spełnione z wyjątkiem B1 (jawnie opisanym niżej) |
| K2: każde polecenie testowe partii 10 owinięte run-logged.sh tam, gdzie wymaga tego ci-logi-guard | `node tools/ci-logi-guard.mjs` → `ci-logi-guard: ok (14 workflows, 34 jobs)`, rc=0 | spełnione |
| K3: actionlint rc=0 | `actionlint .github/workflows/*.yml` → brak wyjścia, rc=0 | spełnione |
| K3: wszystkie tools/**/*.test.mjs zielone | `node --test tools/*.test.mjs` → tests 769, pass 769, fail 0, skipped 0, rc=0 | spełnione |
| K3: tools/**/*.test.mjs z src-tauri/frontend-v2/tools po npm ci | `npm ci` w src-tauri/frontend-v2 → added 60 packages, rc=0; `node --test tools/*.test.mjs tools/**/*.test.mjs src/*.test.mjs` → tests 544, pass 537, fail 0, skipped 7, rc=0; `node --test $(find tools -name '*.test.mjs')` → tests 339, pass 334, fail 0, skipped 5, rc=0 (pominięte testy mają warunkowe skip w kodzie, nie są błędem) | spełnione |
| K3: rust-testy-po-lint 0 | `node tools/rust-testy-po-lint.mjs` → `razem: jobs=34 test-steps-after-lint=10 violations=0`, rc=0 | spełnione |
| K3: ci-persist-credentials 0 | `node tools/ci-persist-credentials.mjs` → `0 violation(s)`, rc=0 | spełnione |
| K3: suite_guard zielony | `cargo test --locked --test suite_guard` (w rust-port/engine, CARGO_INCREMENTAL=0, prywatny target) → `test result: ok. 38 passed; 0 failed`, rc=0 | spełnione |
| K3: bramki-przed-push nie traci sprawdzeń względem sumy obu stron | bramki w map.json: wip 51, 2583 51, HEAD 51, różnica zbiorów pusta (`comm` w obie strony = 0); nazwy testów: unia(2583, wip) minus HEAD = tylko „B1: a change of frontend or locales..."; HEAD minus unia = pusty; liczba testów `^test(`: wip 71, 2583 71, HEAD 73 (+2 testy D5-165) | spełnione z wyjątkiem B1 (zob. zarzut 1) |
| K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktów | `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` → rc=0, drzewo 3a885f4de6ab3c9c008465f223aea73913e94bc9 | spełnione |

Kryteria niezmierzalne: brak. Pomiar „czasów" (CPU/real) nie jest kryterium końca tego tematu.

Dodatkowe sprawdzenie zarzutów (punkt po punkcie, na 228728a):
- B1 z 2583a1871c: tools/bramki-przed-push.test.mjs linie 821-829 (asercja `long.includes('frontend-v2-testy-node')` w linii 827). Ponowny run tego testu na HEAD: `not ok 1 - B1: a change of frontend or locales...`, `long gates gpu3d-lokalnie, bridge-contract-cjs`. Polityka: 2583a1871c:tools/bramki-przed-push.map.json:268 `"szybka": false`; 7605f5f776 i HEAD:tools/bramki-przed-push.map.json:268 `"szybka": true`; test D5-165 w HEAD:tools/bramki-przed-push.test.mjs:841-850 (i 852-...); 7605f5f776:tools/bramki-dlugie.test.mjs:133-139 (ten sam w HEAD).
- Trailery: 56c56f2d40 i 96e9ae5ee9 mają `Co-Authored-By: Claude <noreply@anthropic.com>`; 228728a235 ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`. Wszystkie trzy mają `Claude-Session`. Dispatch nie zawiera wiersza Co-Authored-By.
- --no-verify: `git config --get core.hooksPath` → puste (rc=1); `.githooks` nie istnieje; w $(git rev-parse --git-common-dir)/hooks są tylko próbki. Skutek zerowy potwierdzony. Samego użycia --no-verify w 96e9ae5ee9 nie da się odtworzyć z historii git; opiera się na raporcie Operatora (poza zakresem tego pomiaru).
- SHA w dispatchu: `git cat-file -t 96e9ae5ee9a0b4bb8ad4b4e4ed7d0b6d3d1f0c2e` → „could not get object info" (nie istnieje). Prawidłowy pełny SHA: 96e9ae5ee9b91f79a7e469b65fd350ecc440060b (commit; rodzic 228728a235). Odpowiedź obrony podaje tip 96e9ae5ee9b... — prawdziwe dla stanu sprzed commitu 228728a; obecny tip claude-wip/d5-lcw to 228728a.

Ocena zarzutów (numer = numer zarzutu):
1. NAPRAW (dokumentacja, kod bez zmian). Teza zarzutu potwierdzona. Odpowiedź obrony jest merytorycznie poprawna, ale raport (10-operator-r1.md, sekcja wyjątków K1) musi wprost nazwać supersesję: B1 z 2583a1871c:tools/bramki-przed-push.test.mjs:821-829 usunięty jako sprzeczny z D5-165 z wip (7605f5f776:tools/bramki-przed-push.map.json:268 szybka true; HEAD:tools/bramki-przed-push.test.mjs:841-850). Bez tego „obie strony w całości" z K1 nie jest spełnione literalnie.
2. NAPRAW (przy kolejnym commicie; historia nie przepisywana). Teza potwierdzona: 56c56f2d40 i 96e9ae5ee9 mają trailer `Claude <noreply@anthropic.com>`. Odpowiedź obrony „ten commit ma Haiku 5.5" odnosi się tylko do 228728a235 i nie rozstrzyga dwóch starszych commitów; raport ma to wprost odnotować. Wymóg atrybucji dotyczy commitów tworzonych od tej chwili.
3. NAPRAW (wpis w raporcie). Skutek zerowy potwierdzony (brak hooksPath i .githooks). Uzasadnienie użycia --no-verify w 96e9ae5ee9 ma być wpisane w raporcie; kolejne commity bez --no-verify.
4. NAPRAW (w kolejnym dispatchu; 00-dispatch.md tego etapu nie edytowany). Teza potwierdzona: podany SHA 96e9ae5ee9a0b4bb8ad4b4e4ed7d0b6d3d1f0c2e nie istnieje; właściwy pełny SHA to 96e9ae5ee9b91f79a7e469b65fd350ecc440060b.

Wniosek: merge jest poprawny technicznie, wszystkie bramki K2–K4 zielone na 228728a, gra/ nietknięte. Jedyna realna luka to brak jawnego opisu wyjątku B1 w raporcie (pkt 1) oraz nity procesowe (2–4). Kod nie wymaga zmian.

BLOKADY: brak blokad technicznych. Wyjątek K1 dla testu B1 (sprzeczność polityki bramek) wymaga zapisu w raporcie (pkt 1).

RUNDY: 1/10 (runda FC 1; obrona R1 objęta oceną)

NASTĘPNY KROK: Obrona R2 tylko w zakresie raportu: dopisać wyjątek B1 z plik:linia (pkt 1), poprawić opis trailerów (pkt 2) i wpis o --no-verify (pkt 3), bez zmian kodu. Dopiero potem integracja przez orkiestratora (poza Final Control). Pkt 4 — w kolejnym dispatchu.

DEPLOY/PUSH: NIE WYKONANO
