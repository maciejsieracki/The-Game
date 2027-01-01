STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101
GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie bramki CI (tools/bramki-przed-push.mjs + map + bramki-dlugie.mjs), z tabelą job CI -> bramka lokalna i opisem w tools/README.md.
ZMIANY/COMMIT: Stan oceniany 8db2baa2280d9e2a9751ecfae34fc3dcdf2ebda9 (gałąź claude-wip/d5-bsr). Baza 06de08b323c26c2fd6643027e11b2d6b63054866, merge-base = baza. Zakres względem bazy: tools/README.md, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, katalog runu (00-dispatch.md). Poza allowlistą: brak. Kod skryptu nie zmieniony względem bazy w tej rundzie. Nie commitowałem, nie pushowałem, nie zmieniałem gra/.

ZARZUTY (rozstrzygnięcie):
1. tools/README.md (zarzut: komenda `node --test tools/*.test.mjs` pomija tools/i18n/, 806 zamiast 932) -> NAPRAW (naprawione już w 8db2baa2280d; zweryfikowane na 8db2baa).
   - Pomiar: tools/README.md:67 to `find tools -name '*.test.mjs' -print0 | xargs -0 -n1 node --test` (27 plików, 932 testy). Wzmianka o glob `tools/*.test.mjs` w tej samej linii jest już ostrzeżeniem ("pomija tools/i18n/"), a nie zaleceniem.
   - Pomiar recursive: 27 plików znalezionych, 932 tests / 932 pass / 0 fail, rc=0.
   - Pomiar glob (literalna komenda z zarzutu): `node --test tools/*.test.mjs` = 26 plików, 806 tests / 806 pass / 0 fail. Zgodnie z zarzutem; tekst README już nie podaje tej komendy jako pełnego zestawu.
   - Linia 68 w 8db2baa to `node --test tools/bramki-przed-push.test.mjs` (88 testów, zmierzone: 88 pass). Zarzut wskazywał stan sprzed poprawki.
   - Wniosek: teza zarzutu była prawdziwa dla wcześniejszej wersji README, w 8db2baa jest już nieaktualna.

Odpowiedzi autorów: brak (każdy zarzut liczony jako PRZYJMUJĘ, §3c pkt 2). Ocena powyżej nie zależy od tego: zbadałem tezę samodzielnie.

TABELA K1 (kryteria z dispatchu i dopisków rund, zmierzone na 8db2baa):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: inwentarz bramki-przed-push.mjs / bramki-dlugie.mjs przed dublowaniem | `ls tools \| grep ^bramki` -> bramki-dlugie.mjs, bramki-przed-push.mjs, map.json; map zawiera 55 bramek, 14 wpisów workflowy (test "map: every workflow in .github/workflows has a map entry and vice versa" zielony) | spełnione |
| K1: tabela job CI -> bramka lokalna -> pokryte/brak z powodem w README | README.md wiersze 46-59: 14 workflowów (actionlint, bridge-contract, cargo-locked, code-language, dependency-audit, frontend-v2, rust-engine, rust-lint, rust-renderer, tools-testy, tauri-gpu3d, tauri-windows, msrv, tauri-windows-check); brak = tylko tauri-windows z powodem "budowa MSI/NSIS na Windows" | spełnione |

TABELA K2:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K2: każdy job CI ma bramkę lokalną albo jawny powód braku | tabela K1 wyżej; test "map: each workflow has local gates that exist, or a reason for CI-only work" w zestawie 932/0 | spełnione |
| K2: test czerwienieje, gdy w CI dojdzie krok testowy bez odpowiednika (kontrola negatywna) | Mutacja w worktree (kopia pliku, przywrócona przez cp, git status czysty): dopisany krok `node --test tools/zz-probe.test.mjs` w .github/workflows/tools-testy.yml i plik tools/zz-probe.test.mjs. `node --test tools/bramki-przed-push.test.mjs` -> 85 pass, 3 fail (testy 44, 46, 51: "K2: every single-file node --test step...", "K2: every cargo, node and actionlint check...", "K2 tools-testy (negative control)..."), rc=1. Bez mutacji: 88/88 pass | spełnione |

TABELA K3:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K3: `node --test tools/*.test.mjs` zielone | 26 plików, 806 tests / 806 pass / 0 fail, rc=0 (literalna komenda z dispatchu) | spełnione |
| K3: pełny zestaw narzędzi zielony (poprawna komenda z README) | `find tools -name '*.test.mjs' -print0 \| xargs -0 -n1 node --test`: 27 plików, 932 tests / 932 pass / 0 fail, rc=0 | spełnione |
| K3: `git diff --check` czysto | `git diff --check 06de08b..8db2baa`, brak wyjścia, rc=0 | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 06de08b323c26c2fd6643027e11b2d6b63054866` -> "new-code-en: 0 hit(s); 0 warning(s); 50 in-scope added line(s) in 1 file(s) checked; mode=error" | spełnione |
| K3 (dispatch, dopisek): długich buildów nie uruchamiać, jeśli wolnego < 8 GB | Nie da się zmierzyć w tej rundzie: FC nie uruchamiał buildów ani cargo; pomiar wolnego dysku nie był częścią bramek FC | nie da się zmierzyć (powód podany) |

Dodatkowo zmierzone: tools/bramki-dlugie.test.mjs 11 tests / 0 fail; `git diff --check` dla zakresu runu czyste.

NIE DA SIĘ ZMIERZYĆ: 1 kryterium (limit wolnego dysku przed długim buildem) - patrz tabela K3.

WYNIK: PASS-WITH-NOTES. Uwagi nie wymagają poprawki przed integracją. defenseNeeded=false.
Uwagi (nieblokujące):
- tools/README.md:67 nadal wymienia glob `tools/*.test.mjs` jako ostrzeżenie; to poprawne opisanie pułapki, nie wada.
- Literalna komenda K3 z dispatchu (glob) jest zielona, ale pełny zestaw to 932 testy; README i bramka tools-testy-wszystkie wskazują właściwy zestaw.

BLOKADY: brak (poza pozycją "nie da się zmierzyć" powyżej).
RUNDY: 2/10
NASTĘPNY KROK: integracja orkiestratora po decyzji o pozostałych tematach; FC nie integruje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
