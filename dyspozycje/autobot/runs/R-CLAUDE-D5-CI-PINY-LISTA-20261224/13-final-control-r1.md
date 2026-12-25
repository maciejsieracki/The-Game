> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-CI-PINY-LISTA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PINY-LISTA-20261224
GOAL: Piny weba pobierane w CI mają jedno źródło (lista + skrypt), a użycie pinu spoza listy zadania czerwieni się lokalnie i w CI z czytelnym komunikatem.
ZMIANY/COMMIT: Final Control nic nie zmienił i nie scommitował. Ocena stanu 6b5d17d8ab32f16995c9992fd090a1d01bc47d38 (gałąź claude-wip/d5-piny-lista). Baza a8924158bcede5d277e2f651522daba4de1399c3, merge-base = baza, zakres 10 plików: .github/scripts/web-pins.sh, .github/scripts/web-pins.test.sh, .github/scripts/web-pins.tsv, .github/workflows/frontend-v2.yml, .github/workflows/rust-engine.yml, tools/bramki-przed-push.map.json, tools/check-web-pins-ci.mjs, tools/check-web-pins-ci.probe.mjs, tools/check-web-pins-ci.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-CI-PINY-LISTA-20261224/00-dispatch.md. Wszystkie w allowliście. Brak zmian w gra/, WERSJE.md, Cargo, src-tauri/frontend-v2/src.
TESTY: patrz tabela K1 (pełne polecenia i wyniki).
BLOKADY: brak blokad procesu. Niemierzalne lokalnie (osobno w tabeli): punkt 6 (Windows) i punkt 11 (sposób podawania pinów w kodzie).
RUNDY: 1/5 (Final Control r1).
NASTĘPNY KROK: Orkiestrator decyduje o integracji według procesu. Final Control nie integruje. Brak ustaleń wymagających poprawki przed integracją (defenseNeeded=false).
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. NAPRAW. Przed poprawką odtworzone: z cwd src-tauri/frontend-v2 `node tools/check-web-pins-ci.mjs --job frontend-v2 --log …` kończy się `Cannot find module` (MODULE_NOT_FOUND), exit 1. Po poprawce krok .github/workflows/frontend-v2.yml:252-257 ma `working-directory: .`. Guard uruchomiony z korzenia repo na logu z odtworzonych kroków node: exit 0.
2. NAPRAW. Przed (cwd src-tauri/frontend-v2, flagi CI `bash --noprofile --norc -eo pipefail`, względna ścieżka `.github/scripts/web-pins.sh`): `No such file or directory`, exit 127. Po: .github/workflows/frontend-v2.yml:192 używa `"$GITHUB_WORKSPACE/.github/scripts/web-pins.sh"`. Z tego samego cwd: sha = edb8fb56115e9dec0a58614dfb23ca6173d60c9a, `git cat-file -t` = commit, exit 0.
3. NAPRAW. Końcowy tabulator usunięty z .github/scripts/web-pins.tsv:6 i :7. `grep -nP '\t$| $'` na pliku: 0 trafień. `git diff --check a8924158… HEAD`: exit 0. Parser czyta 4 kolumny (awk NF=4), zachowanie bez zmian: web-pins.test.sh 9/9.
4. NAPRAW (z odstępstwem od sugerowanej opcji, zaakceptowanym). Wpis `web-pins-testy` usunięto z lokalnych bramek rust-engine.yml (tools/bramki-przed-push.map.json). Ścieżki `.github/scripts/web-pins.sh` i `.github/scripts/web-pins.tsv` dodano do istniejących wyjątków rust-engine.yml z uzasadnieniem. Zgodne z faktami: rust-engine tylko pobiera pin skryptem, a testy skryptu i straznika uruchamia frontend-v2, który ma wpis `web-pins-testy` w lokalnych bramkach. Weryfikacja: bramki-przed-push.test.mjs 49/49 (w tym K2), tools/*.test.mjs 146/146, JSON poprawny.
5. NAPRAW. Test w .github/scripts/web-pins.test.sh:58 nazywa się „fetch: a job with no pin of its own is an error”, a asercja w :61-66 sprawdza brak linii `web pin tip-pin` w wyjściu. Skrypt wypisuje tę linię tuż przed `git fetch` i tylko dla wpisów zadania, więc brak linii oznacza brak wywołania fetch. Test 9/9. Uwaga (nie blokuje): tytuł „is not fetched” w :65 opisuje wynik pośrednio; komentarz w :60 i odpowiedź autora to mówią.

## Tabela K1 (kryteria z dispatchu i dopisków rund, pomiar na 6b5d17d8)

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | P1: jedna lista pinów, pełne SHA, cel, zadanie | `awk -F'\t' '!/^#/ && NF>=4{print $2}' .github/scripts/web-pins.tsv \| grep -cE '^[0-9a-f]{40}$'` → 5 (5 wierszy danych) | spełnione |
| 2 | P1: skrypt w .github/scripts pobiera `--depth=1` i sprawdza obecność | web-pins.sh:51 `git fetch --no-tags --depth=1 origin "$sha"`; :52 `git cat-file -e "$sha^{commit}"`; :54 ścieżka kontrolna | spełnione |
| 3 | P1: oba workflow używają skryptu | `grep -n web-pins.sh` → frontend-v2.yml:126, :192; rust-engine.yml:65, :167 | spełnione |
| 4 | P1: brak ręcznych pętli SHA w .github/workflows | `grep -nE 'git (fetch\|cat-file\|archive)' .github/workflows/*.yml` → tylko komentarze (frontend-v2.yml:13, :183, :228); brak literałów SHA w liniach niekomentarzowych | spełnione |
| 5 | P1: zestawy pinów na zadanie bez zmian | baza: frontend-v2 = 86d510c, 9b019a7d, dde5e903, edb8fb56, 07d2fbd7 (pętla a8924158:frontend-v2.yml:112-116); rust-engine = 07d2fbd7 (a8924158:rust-engine.yml:62, :166). Head: `web-pins.sh fetch frontend-v2` → „5 pin(s) … fetched and present”; `fetch rust-engine` → „1 pin(s)”, exit 0 | spełnione |
| 6 | P1: skrypt działa w bash na Windows (CRLF) | Nie zmierzono lokalnie (brak runnera Windows). Przesłanki: lista z CRLF pokryta testem (web-pins.test.sh:48); `git ls-files --eol` → i/lf w/lf; job Windows wyłącza autocrlf przed checkoutem (rust-engine.yml, krok „Disable autocrlf”); precedens bash na Windows: fmt-check-batches.sh | NIEMIERZALNE LOKALNIE (osobno) |
| 7 | P2: strażnik w Node, bez nowych zależności | importy w check-web-pins-ci.mjs i .probe.mjs: wyłącznie node:fs, node:path, node:url, node:module; brak zmian package.json w zakresie | spełnione |
| 8 | P2: wykrywa pin spoza listy zadania | mutacja M2: log z `git show deadbeef1:gra/x.ts` → `… with pin deadbeef1, which is not listed for job frontend-v2`, exit 1 | spełnione |
| 9 | P2: lista wyjątków najwyżej kilka wpisów | `grep -niE 'wyjatk\|exception\|allow' tools/check-web-pins-ci.mjs` → 0 trafień (brak listy wyjątków) | spełnione |
| 10 | P2: subkomendy show, cat-file, archive, ls-tree, rev-parse | check-web-pins-ci.mjs:15 `PIN_SUBCOMMANDS`; testy 'pins: …' w check-web-pins-ci.test.mjs | spełnione |
| 11 | P2: najpierw zmierzyć, jak kod podaje piny (literał, stała, JSON) | Proces pracy operatora, nie wynik w kodzie; FC nie odtwarzał tego pomiaru. Zamiast tego zmierzono wynik straznika na realnych logach (wiersz 20) | NIEMIERZALNE (osobno) |
| 12 | P3: strażnik i test podpięte w CI | test: frontend-v2.yml:147-154; strażnik: :252-257 (`if: always()`) | spełnione |
| 13 | P3: wpis w tools/bramki-przed-push.map.json | `web-pins-testy` (map:11); grupa wzorców `.github/scripts/web-pins*` (map ~335); lokalna bramka frontend-v2.yml; `python3 -m json.tool` OK; `node --test tools/bramki-przed-push.test.mjs` → 49 pass, 0 fail | spełnione |
| 14 | P3: paths obu workflow obejmują listę i skrypt | frontend-v2.yml:37-42 i :62-67; rust-engine.yml:9-10 i :16-17 | spełnione |
| 15 | P4: usunięcie pinu z listy czerwieni | mutacja M1: lista bez linii `pin-manifest` + log z head → 2 naruszenia (edb8fb56), exit 1 | spełnione |
| 16 | P4: dodanie użycia nieznanego pinu czerwieni | mutacja M2 (wiersz 8): exit 1 | spełnione |
| 17 | P4: komentarz z obcym SHA nie czerwieni | test 'violations: a foreign SHA in a comment is not a call and is not a violation' (check-web-pins-ci.test.mjs), 9/9; probe loguje tylko wywołania (nagłówek probe'a). Sama mutacja M3 (log bez wywołania) → exit 0, ale dowodem jest test | spełnione |
| 18 | P4: skrypt sprawdzony na płytkim klonie w katalogu tymczasowym | web-pins.test.sh: `mktemp -d`, `git clone -q --depth=1 file://…`; `bash .github/scripts/web-pins.test.sh` → 9/9, exit 0 | spełnione |
| 19 | P4: brak pinu na serwerze = błąd, nie pominięcie | web-pins.test.sh: „fetch: a pin the origin does not have is an error, not a skip” → ok | spełnione |
| 20 | P5: 0 fałszywych trafień na bazie | Testy frontendu w bazie są identyczne z head (`git diff --name-only a8924158… HEAD -- src-tauri/frontend-v2` → puste). Pomiar na head (kroki node jak w CI, probe CI, guard z listą head): testy frontendu: 133 procesy node, 2059 wywołań git, 2059 z pinem, 0 naruszeń, exit 0; `npm run check`: 30 procesów, 147 wywołań git, 145 z pinem, 0 naruszeń, exit 0. Bazy nie uruchamiano osobno | spełnione (pośrednio dla bazy) |
| 21 | P5: 0 fałszywych trafień na aktualnym wip | rust-port-wip/civ3-claude-20261220 = b433567d7 (worktree, npm ci); testy frontendu wip (80 plików) z probe'ami head, guard z listą head: 130 procesów node, 2131 wywołań git, 2131 z pinem, 0 naruszeń, exit 0 | spełnione |
| 22 | P5: pomiar w raporcie | wiersze 20-21 | spełnione |
| 23 | P6: actionlint | `actionlint` (cały repo) → exit 0 | spełnione |
| 24 | P6: `bash .github/scripts/apt-install.test.sh` | exit 0 | spełnione |
| 25 | P6: `node --test tools/*.test.mjs` | tests 146, pass 146, fail 0 | spełnione |
| 26 | P6: test frontend-ci-paths | `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs` → pass 11, fail 0 | spełnione |
| 27 | P6: `node tools/i18n/check-new-code-en.mjs --mode error` | Polecenie bez argumentu bazy kończy się błędem użycia („--base jest wymagany”). Z `--base a8924158…`: 0 trafień, 580 dodanych linii w 7 plikach, mode=error | spełnione (z --base; uwaga poniżej) |
| 28 | P6: `git diff --check` | `git diff --check a8924158… HEAD` → exit 0 | spełnione |
| 29 | Allowlista | 10 zmienionych plików (lista w ZMIANY/COMMIT), wszystkie w allowliście dispatchu | spełnione |
| 30 | Granice: gra/, WERSJE.md, Cargo, src frontend-v2 | `git diff --name-only a8924158… HEAD -- gra WERSJE.md '*Cargo.toml' '*Cargo.lock' src-tauri/frontend-v2/src` → puste | spełnione |
| 31 | Nowe komentarze i nazwy testów po angielsku (KOD-EN) | check-new-code-en z --base: 0 trafień (wiersz 27) | spełnione |
| 32 | Cargo / .target | Nie uruchamiano, zgodnie z dispatchem | nie dotyczy |
| 33 | Bez push, PR, merge, deployu | Nie wykonano | spełnione |
| 34 | Reguła przeciw samooszukiwaniu („działa w płytkim klonie”) | web-pins.test.sh działa na prawdziwym klonie `--depth=1` (wiersz 18) | spełnione |

Kryteria niemierzalne lokalnie, osobno: punkt 6 (skrypt na Windows, brak runnera) i punkt 11 (sposób podawania pinów w kodzie, proces operatora).

## Pozostałe obserwacje (nie blokują integracji)

- Pomiar z dopisków zarzutów (213 procesów node, 2208 wywołań git, log piny-pomiar-po/po.jsonl) nie dał się odtworzyć: plik nie istnieje w worktree tematu. Final Control zmierzył własny zakres (wiersze 20-21), wynik ten sam: 0 naruszeń.
- Test src/main.newgame-error.test.mjs padł w pomiarze krokami testów frontendu, zarówno na head, jak i na wip (bez tej zmiany). Przyczyna: `JavaScript heap out of memory` (SIGABRT po ~145 s) przy load ~9 na 4 rdzeniach. Ten sam plik bez probe'ów przeszedł 21/21 w 77 s; z samym probe'em odczytu (konfiguracja bazowa CI) też dał OOM. Plik nie jest zmieniany w tym zakresie. Nie przypisuję tego do zmiany; to pre-istniejące ryzyko niestabilności tego testu w CI, poza zakresem tematu.
- Probe nie widzi git wywoływanego przez kroki bash ani przez Chromium (udokumentowane w nagłówku probe'a). Kroki bash, które pobierają piny, używają wartości z listy, a w workflow nie ma literałów SHA w liniach wykonywalnych, więc nie ma tu luki dla tego zakresu. Kroki Playwright (`harness:mapa-duza`, `harness:newgame`) mają NODE_OPTIONS z probe'ami.
- Polecenie z punktu 27 w dispatchu wymaga `--base`. Nie jest to wada zmiany, tylko argument do poprawienia w następnym dispatchu.

## Podsumowanie

Pięć zarzutów: wszystkie NAPRAW, z odtworzeniem stanu przed poprawką i weryfikacją po niej. Dla punktu 4 wybrano wyjątek w mapie zamiast usunięcia całego wpisu, z uzasadnieniem zgodnym z faktami. Wszystkie kryteria mierzalne lokalnie są spełnione. Werdykt: PASS-WITH-NOTES, defenseNeeded=false.
