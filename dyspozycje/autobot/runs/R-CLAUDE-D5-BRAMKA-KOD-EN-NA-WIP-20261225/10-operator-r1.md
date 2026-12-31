STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225
GOAL: Bramka języka kodu (`i18n-kod-en`) na tipie wip kończy się w kilka sekund i nie zgłasza linii, których uruchamiający nie dodał; na gałęzi z własnymi zmianami wykrywa to samo co dziś.
ZMIANY/COMMIT: commit 78b360569c52bb886273c88b9746cd9ba44f75c9 (gałąź claude-wip/d5-kod-en-wip, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-wip). Allowlista: tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs (plus katalog runu, ten plik). Nie zmieniono: tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs, workflow, progi, reguły językowe, gra/. Commit dodano wyłącznie przez `git add` plików.

## H2 — przyczyna (plik:linia, potwierdzona pomiarem)

`tools/i18n/check-new-code-en.mjs` (wersja z HEAD 03a20ce358):
- linia 618, `chooseZeroBase`: `if (sha === headSha || sha === fallbackSha) { continue; }` — kandydat bazy równy HEAD jest pomijany, więc przy zerowej bazie (`--base 000…`, jak w gate i CI dla nowej gałęzi) zostaje tylko `origin/main`,
- linia 663, `candidateTips` (używane przez `candidateExclusions`, linie 673–674): `if (sha !== headSha)` — ten sam skutek dla wykluczeń: commity wip nie są wykluczane.

Potwierdzenie: gdy HEAD ≠ tip wip (pomiary S3, S4, S5), kandydat wip pojawia się w „base options” z liczbą commitów 1–2 i jest wybierany. Gdy HEAD == tip wip (S1, S2), kandydat nie pojawia się w „base options”, baza = `origin/main`, liczone są 1205 własnych commitów (cała historia wip od rozgałęzienia), 634–636 scaleń, 17981 trafień.

## H1 — pomiar PRZED (kod z HEAD, uruchomiony `node tools/i18n/check-new-code-en.mjs --mode error --base 000… --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push --check-merged-side`)

Tip wip w chwili pomiaru: ce175a3bda0bcc786555d2a4d17a5252f8a37a36 (zob. uwagę R-b). Czasy: real / user (sekundy), obciążenie maszyny 2–5 rdzeni (inne tematy).

| Przypadek | HEAD | Baza wybrana | Commity własne | Trafienia | rc | real / user |
|---|---|---|---|---|---|---|
| S1 tip wip (detached) | ce175a3bda0b | origin/main | 1205 | 17981 | 1 | 118,0 / 99,0 |
| S2 świeża gałąź z wip bez commitów | ce175a3bda0b (gałąź inna niż wip) | origin/main | 1205 | 17981 | 1 | 121,4 / 99,1 |
| S3 wip scalony lokalnie z działem (merge ce175 + D) | 00d24e51e8f1 | ce175 (kandydat, 2 commity) | 1 | 0 | 0 | 0,37 / 0,29 |
| S4 gałąź działu z 1 własnym commitem (D = 03a20ce) | 03a20ce358 | ce175 (1 commit) | 1 | 0 | 0 | 0,32 / 0,25 |
| S5 gałąź działu po dołączeniu wip (merge D + ce175) | 2d16d56fa044 | ce175 | 1 | 0 | 0 | 0,39 / 0,27 |

Wcześniejszy pomiar tego samego kodu na tipie dba7a8f3db (ten sam wynik): real 114,9 s, user 97,5 s, 17981 trafień, rc 1.

Po zmianie (H3): S1 — 0,30 s / 0,22 s, S2 — 0,30 s / 0,26 s; obie 0 trafień, 0 commitów, rc 0. Cel „do 5 s” spełniony. Dla S3, S4, S5 wyniki PO: 0,35 s / 0,28 s, 0,30 s / 0,24 s, 0,34 s / 0,27 s — 0 trafień, 1 własny commit, rc 0 (jak przed zmianą).

## H3 — wynik po zmianie

Gdy HEAD nie ma własnych commitów względem wip, skrypt wybiera kandydata wip (zerowa liczba commitów do HEAD) i pisze wprost:
`note: HEAD ce175a3bda0b has no commits beyond refs/remotes/origin/rust-port-wip/civ3-claude-20261220 (ce175a3bda0b): no own lines to check against that SHA; they were linted on that branch`.
Dla niezerowej bazy, gdy HEAD nie wnosi nic: `no own commits in <baza>..<head>: no own lines to check against base <baza>`. Wynik nie wygląda już jak „sprawdzono i czysto”.

## H4 — scalenie na wip (--check-merged-side)

Bez zmian dla scaleń z refem wip (S3, S5, testy „merge head …” — wszystkie zielone jak przed zmianą). Nowe: scalenie HEAD bez żadnego refu wip nie liczy już linii z gałęzi domyślnej (wcześniej liczyło całą historię od main i dopiero potem zgłaszało NIE SPRAWDZONO). Teraz: `nie sprawdzono: nie ustalono strony wip scalenia …` z poleceniem `git fetch --no-tags origin …`, exit 3, nigdy zielone. Test „H4 merge head without any wip ref” to pokrywa; na skrypcie sprzed zmiany nie przechodzi.

## H5 — zgodność CI przed/po (13 zakresów: 8 CI-podobnych na prawdziwej historii, w tym push na wip, oraz 5 scenariuszy lokalnych ze scaleniami z prawdziwych commitów)

Wszystkie zakresy na tym samym tipie wip (ce175a3bda0b), CI-podobnie `--own-branch`, gdzie dotyczy. Wyniki S1–S5 (lokalny gate z flagami `--check-merged-side`) są w tabeli H1 i w sekcji H3; R1–R8 w tabeli poniżej.

| Przypadek | Zakres | PRZED (rc, real s, trafienia, own) | PO (rc, real s, trafienia, own) | Zmiana |
|---|---|---|---|---|
| R1 push na wip, 1 commit | e9f4bfda… → a1e5bf63… (own wip) | 0, 0,06, 0, 0 | 0, 0,07, 0, 0 | brak |
| R2 push na wip, 8 commitów | 8ec92f89…→ce175a3b (own wip) | 0, 0,08, 0, 6 (823 linie in-scope) | 0, 0,08, 0, 6 | brak |
| R3 PR z wip do main (own wip) | 0168941e…→ce175a3b | 1, 122,3, 17981, 1205 | 1, 118,3, 17981, 1205 | brak (guard zachowany) |
| R4 nowa gałąź działu, zerowa baza, bez scaleń | 0000… → 03a20ce3 (own claude-wip/d5) | 0, 0,31, 0, 1 | 0, 0,31, 0, 1 | brak |
| R5 nowa gałąź na tipie wip, zerowa baza | 0000…→ce175a3b (own claude/probe-h5) | 1, 119,0, 17981, 1205 | 0, 0,31, 0, 0 | ZAMIERZONA poprawka |
| R6 PR dział → wip | dba7a8f3…→947b6198 (ME) | 0, 0,07, 0, 1 | 0, 0,08, 0, 1 | brak |
| R7 PR dział → main | 0168941e…→947b6198 | 0, 115,4, 0, 1 (884105 linii in-scope) | 0, 116,0, 0, 1 | brak (wolno, patrz R-c) |
| R8 push dział po wip | 03a20ce3…→947b6198 (own d5) | 0, 0,06, 0, 0 | 0, 0,07, 0, 0 | brak |

Jedyna zmiana wyniku to R5 i S1/S2 (przypadek błędu): kandydat wip na HEAD, który nie jest własną gałęzią, nie wnosi już linii. R3 (push/PR własnej gałęzi wip, guard) daje ten sam wynik przed i po.

## H6 — mutacje (zmiany w commitach syntetycznych, bez zmian refów)

| Mutacja | Tryb | PRZED | PO |
|---|---|---|---|
| a. polska litera w nowej linii na gałęzi działu (09d1e494, rodzic D) | lokalny (--check-merged-side) | rc 1, 1 trafienie | rc 1, 1 trafienie |
| a. jak wyżej | CI (bez flagi) | rc 1, 1 trafienie | rc 1, 1 trafienie |
| b. polska litera w commicie po dołączeniu wip (d4d89ee7, rodzic ME) | lokalny | rc 1, 1 trafienie | rc 1, 1 trafienie |
| c. polska litera zapisana ręcznie w scaleniu (konflikt; 5552b827) | lokalny | rc 0, 0 | rc 0, 0 |
| d. polska litera po drugiej stronie scalenia (e61036bb, wip + X) | lokalny | rc 1, 1 trafienie | rc 1, 1 trafienie |
| d. jak wyżej | CI | rc 0, 0 (jak projektowano) | rc 0, 0 |

Mutacja c nie czerwieni ani przed, ani po zmianie: to udokumentowana luka z nagłówka skryptu („lines written by hand while resolving a merge conflict belong to a merge commit, which is not checked”). Nie zmieniano jej; zgodnie z „każda czerwieni jak dziś” wynik jest identyczny.

Wyłączenie poprawki (kopia pliku z HEAD) przywraca błąd z H1: S1 → 17981 trafień, rc 1 (zob. tabela H1).

## H7 — testy i bramki

- `node --test tools/i18n/check-new-code-en.test.mjs`: 115/115 (112 dotychczasowych + 3 nowe: „H3 fresh branch at the wip tip”, „H3 push of the wip branch itself”, „H4 merge head without any wip ref”). Na skrypcie sprzed zmiany fail 2 nowych testów (świeża gałąź na tipie wip; scalenie bez refu wip); test „push of the wip branch itself” przechodzi na obu wersjach (guard zachowany).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 405/405, 0 fail.
- `git diff --check` (zakres 8e2d54576…HEAD i drzewo robocze): czysto.
- `node tools/i18n/check-new-code-en.mjs --base 8e2d54576378891c1c77c1586ab45aee17df3bd4`: rc 0, 0 trafień, 1 ostrzeżenie (nie blokuje): tools/i18n/check-new-code-en.test.mjs:1680, słowo „sprawdzono” w cudzysłowie w teście (tekst komunikatu skryptu). 105 linii in-scope w 2 plikach, 2 własne commity.
- Wariant lokalny na tej samej gałęzi (`--push --check-merged-side --own-branch claude-wip/d5-kod-en-wip`): rc 0.
- actionlint: nie uruchamiano — workflow nie zmieniony.
- Cargo / npm ci: nie potrzebne (regułę pomijania `.target` zachowano; katalog `.target` nie powstał).

## Uwagi i ograniczenia (BLOKADY — nie blokują zakończenia tej rundy)

- R-a. Guard własnej gałęzi: gdy gałąź uruchamiająca bramkę ma nazwę wip (np. lokalna `rust-port-wip/civ3-claude-20261220`) i HEAD jest jej tipem, skrypt nadal liczy linie od origin/main (ok. 118 s, 17981 trafień, czerwono). Celowo: w CI pierwszy push nowej gałęzi wip ma ref równy HEAD, a jego linie muszą być sprawdzone; skryptu nie da się odróżnić od lokalnego uruchomienia bez osobnej flagi. Ścieżka tego guarda jest zmierzona przez R3 (przed = po). Pomiar „wip-named local branch with zero base” (R9) został unieważniony, bo ref wip przesunął się w trakcie (zob. R-b). Ta sytuacja wymaga decyzji orkiestratora (np. osobna flaga dla lokalnej bramki na gałęzi wip); nie jest objęta tą zmianą.
- R-b. Ref `refs/remotes/origin/rust-port-wip/civ3-claude-20261220` przesuwał się w trakcie pracy innych tematów: dba7a8f3db → ce175a3bda0b → e5fad4d3f6e2. Wszystkie pomiary w tabelach używają jawnych SHA; każde wyjście ma w notach wybraną bazę (`note: … refs/remotes/origin/rust-port-wip/…`). Pomiar R9 (ref na żywo) nie jest dowodem.
- R-c. R7 (PR dział → main) trwa ok. 116 s przed i po zmianie: net diff sięga do merge-base z B (rozgałęzienie daleko za main), skanowane jest 884105 linii in-scope; liczba linii własnych nie zmienia się (1). Zjawisko istniejące, poza zakresem; przy `timeout-minutes: 5` w CI to blisko limitu — warto osobny temat.
- R-d. Trailery commita: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` zgodnie z atrybucją z instrukcji systemowej, zamiast linii `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Do rozstrzygnięcia przez orkiestratora, jeśli wymagany jest dokładny tekst z dispatchu.
- R-e. Sprzątanie: nie tworzono klonów ani gałęzi. Commity syntetyczne (git commit-tree, bez refów) zostały jako obiekty nieosiągalne w magazynie wspólnym; nie usuwano worktree tematu. Logi pomiarów: /tmp/claude-0/s/978716030049/scratchpad/kod-en-r1/ (summary-pinned.tsv, out-*.txt).

## Dowody i pliki

- Dispatch: dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225/00-dispatch.md (gałąź claude-wip/d5-kod-en-wip).
- Kod: tools/i18n/check-new-code-en.mjs (funkcje isOwnCandidate, chooseZeroBase, candidateTips, candidateExclusions, lintOneRange: noWipRef i nota „no own commits”).
- Testy: tools/i18n/check-new-code-en.test.mjs (końcowe 3 testy).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (haiku/high) przegląda commit 78b360569c52bb886273c88b9746cd9ba44f75c9 i ten raport; potem Final Control; integracja przez orkiestratora. Decyzja w R-a i R-d po stronie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
