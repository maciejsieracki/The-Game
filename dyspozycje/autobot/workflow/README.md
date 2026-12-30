# Skrypt Workflow AutoBot dla tematu — `autobot-temat-wf.js`

Pętla jednego tematu AutoBot przez narzędzie Workflow: Operator → Evaluator → (Obrona, gdy są ustalenia) → Final Control.
Skrypt nie zawiera żadnych ścieżek, identyfikatorów sesji ani pinów: wszystko przychodzi w `args`.
Skrypt uruchamia się z dowolnego kontenera i sesji, o ile podane argumenty wskazują istniejące repo, worktree i katalog raportów.

Pliki w tym katalogu:
- `autobot-temat-wf.js` — skrypt (pętla, schematy, prompty ról).
- `autobot-temat-wf.test.mjs` — testy `node --test` (bez zależności); wykonują sam plik skryptu z atrapą `agent()`.
- `DZIALY.md`, `ZADANIA-DZIALOW.md` — działy i przydział modeli (należą do orkiestratora, nie zmieniać tutaj).

## Argumenty (`args`)

`args` to obiekt JSON albo napis z obiektem JSON. Brak wymaganego argumentu albo zły JSON kończy się błędem z nazwą argumentu, zanim wystartuje jakikolwiek agent.

| Argument | Wymagany | Domyślny | Znaczenie |
|---|---|---|---|
| `id` | tak | — | pełne ID tematu, np. `R-CLAUDE-D5-WF-SCIEZKI-20261223` |
| `dispatchRef` | tak | — | ścieżka dispatchu w formacie `git show`, np. `<gałąź>:dyspozycje/autobot/runs/<ID>/00-dispatch.md` |
| `repo` | tak | — | absolutna ścieżka do repozytorium (podawana w promptach) |
| `worktree` | tak | — | absolutna ścieżka worktree tematu; `.target` pod nią jest katalogiem Cargo |
| `branch` | tak | — | lokalna gałąź tematu, np. `claude-wip/d5-wf-sciezki` |
| `runDir` | tak | — | absolutny katalog `dyspozycje/autobot/runs/<ID>/` w worktree tematu; tu lądują raporty `NN-etap-rR.md` (numeracja: patrz „Numeracja raportów”) |
| `scratchDir` | tak | — | absolutny katalog na worktree kontrolne Evaluatora i FC (`eval-…`, `fc-…`) |
| `workKind` | tak | — | `"3d"` albo `"nie-3d"`; ustala domyślne modele i effort |
| `start` | nie | `operator` | `operator`, `evaluator`, `obrona` albo `final-control` (wznawianie, patrz niżej) |
| `startRound` | nie | `1` | numer pierwszej rundy tego przebiegu, liczba całkowita 1–10 (inna wartość = błąd z nazwą argumentu). Rundy są bezwzględne: wznowienie po rundach 1–2 podaje `3`; limit 5 obejmuje rundy zużyte wcześniej |
| `opCommit` | warunkowo | — | SHA commita do oceny; wymagany przy `start: "evaluator"` i `start: "final-control"`, opcjonalny przy `obrona` |
| `defenseBrief` | warunkowo | — | ustalenia do obrony; wymagane przy `start: "obrona"` |
| `operatorBrief` | nie | — | ustalenia Final Control do poprawki przez Operatora przy `start: "operator"` (np. runda 2 po FAIL FC); bez niego Operator wykonuje dispatch w całości |
| `zarzuty` | nie | — | tylko przy `start: "final-control"`: zarzuty do rozstrzygnięcia przez FC (napis; numerowane jak w Evaluatorze); bez niego FC dostaje „brak” |
| `odpowiedzi` | nie | — | tylko przy `start: "final-control"`: odpowiedzi na zarzuty (numer = numer zarzutu); zarzuty bez odpowiedzi liczą się jak PRZYJMUJĘ |
| `artifactPath` | nie | — | ścieżka albo lista ścieżek wytworu względem worktree (bez `/` na początku i bez `..`); FC dostaje je jako „wytwór do oceny” bez roli i autora; patrz niżej |
| `opModel` | nie | z `workKind` (`3d` → `opus`, `nie-3d` → `haiku`) | model Operatora i Obrony |
| `evalModel` | nie | jak `opModel` | model Evaluatora i Final Control |
| `effort` | nie | z `workKind` (`3d` → `low`, `nie-3d` → `high`) | effort ustawiany w każdym wywołaniu agenta |
| `fetchBranch` | nie | — | gałąź do `git fetch origin …` przed dispatchem; bez niej prompt pomija fetch |
| `claudeSession` | nie | — | wartość trailera `Claude-Session:` w commitach Operatora/Obrony; brak = brak trailera |
| `coAuthoredBy` | nie | — | wartość trailera `Co-Authored-By:` (np. `Claude Haiku 5.5 <noreply@anthropic.com>`); brak = brak trailera |
| `nodeModulesSrc` | nie | — | katalog `node_modules` do podlinkowania (symlink) w worktree; brak = `npm ci` w razie potrzeby |
| `webPin` | nie | — | pin web (źródło prawdy), tylko do wpisania w prompt; web czytany wyłącznie przez `git show` |
| `allowNative` | nie | `false` | `true` = zgoda właściciela na DOKŁADNIE JEDNO natywne uruchomienie Tauri pod Xvfb |

Limit rund jest stały: 10 (§3 R-PROC-AUTOBOT; decyzja właściciela 2026-12-30). Argumentu `maxRounds` nie ma. Eskalacja modelu (właściciel, 2026-12-30): jeżeli 5 rund na Haiku nie domknęło tematu, rundy 6–10 tego samego ID robi Sonnet 5.6 na poziomie medium (Operator, Obrona, Evaluator, Final Control), bez pytania. Prace 3D (Sonnet high) bez zmian.

Trailery: skrypt nie ma żadnej wartości domyślnej dla `claudeSession` ani `coAuthoredBy`. Brak argumentu oznacza brak trailera, nigdy wartość z innej sesji.

## Kolejność etapów (§3, §3c, §16b)

W jednej rundzie:
1. **Operator** wykonuje dispatch (pomiar PRZED, zmiany, pomiar PO). Od drugiej rundy dostaje ustalenia Final Control jako poprawkę (przy `start: "operator"` z `startRound` > 1 — przez `operatorBrief`).
2. **Evaluator** ocenia commit w świeżym worktree i wydaje ponumerowane ustalenia (`findings`).
3. Gdy lista `findings` Evaluatora jest niepusta (także przy `PASS-WITH-NOTES`) albo Evaluator zgłosi `FAIL`, **Obrona** (ten sam model co Operator) odpowiada na każdy zarzut osobno (`PRZYJMUJĘ` / `ODRZUCAM` / `DO DECYZJI CZŁOWIEKA`) z dowodem z wytworu i naprawia to, co przyjęła, w tej samej rundzie (§3c pkt 1-2). Brak odpowiedzi na zarzut liczy się jak `PRZYJMUJĘ`. Pusta lista idzie od razu do Final Control. `FAIL` albo `defenseNeeded: true` bez żadnego ustalenia daje wynik `BLOCK` (nic do obrony ani naprawy).
4. **Final Control** dostaje wyłącznie zarzuty i odpowiedzi Obrony, ponumerowane tym samym numerem, bez etykiet ról i bez wskazania autora, oraz ścieżkę własnego raportu. Nie dostaje katalogu raportów ani nazw raportów innych etapów (R2-1, §3c pkt 3). Orzeka per zarzut (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA). Do FC idzie treść odpowiedzi, nie `summary` Obrony.
5. `READY_FOR_INTEGRATION` tylko przy `PASS` z `defenseNeeded: false` albo `PASS-WITH-NOTES` z `defenseNeeded: false` (R3-1, §3b). Integracja i deploy nie są częścią skryptu. `PASS` z `defenseNeeded: true` to werdykt sprzeczny i daje `BLOCK`.
6. `FAIL` Final Control albo `PASS-WITH-NOTES` z `defenseNeeded: true` i konkretnymi ustaleniami zaczyna następną rundę od **Operatora** (z ustaleniami FC w prompcie), potem Evaluator, bez wracania do Obrony; to ta sama procedura dla obu werdyktów. `FAIL` albo `PASS-WITH-NOTES` z `defenseNeeded: true` bez ustaleń daje wynik `BLOCK`, nie kolejną rundę „wykonaj dispatch w całości” (R2-2, R3-1).
7. `DECISION_REQUIRED` albo `BLOCK` w dowolnym etapie kończy pętlę tym wynikiem.
8. Limit to 10 rund bezwzględnie: po rundzie 10 wynik to `LIMIT-10-EXCEEDED`, a rundy zużyte w poprzednich przebiegach liczą się do limitu (przez `startRound`).

Numeracja ustaleń (R2-4): każde ustalenie to pozycja numerowana `1.`/`1)`. Wiersz bez numeru w liście z numerami, albo wcięty wiersz, jest kontynuacją poprzedniej pozycji, więc ustalenie wielowierszowe ma jeden numer. Bez żadnych numerów każdy niepusty wiersz to osobny zarzut. Ta sama numeracja idzie do Obrony i do FC, dzięki czemu numer odpowiedzi = numer zarzutu.

## Numeracja raportów

Nazwa raportu to `NN-etap-rR.md`, gdzie `R` to numer rundy bezwzględnej, a `NN = 10 + 4·(R−1) + krok` (krok: Operator 0, Evaluator 1, Obrona 2, Final Control 3). Rundy 1 i 2 dają więc `10`–`13` i `14`–`17`. Numer zależy od rundy, a nie od liczby wpisów w bieżącym przebiegu, więc wznowienie z `startRound` nie nadpisuje raportów poprzednich rund (R2-3). Obrona bez Evaluatora (`start: "obrona"`) w rundzie 2 zapisuje `16-obrona-r2.md`.

Wynik skryptu: `{ id, result, commit, history, missingReports }`; przy `REPORT-MISSING` dochodzi pole `error`. `history` zawiera statusy i pełne treści raportów (`report`) każdego etapu; ta sama treść jest w pliku `reportPath`. `missingReports` to lista raportów, których ścieżka nie zgadza się z zleconą (K3, patrz niżej); bez takich raportów jest pusta.

## Brak raportu roli (R3-2, K3)

Każda rola (Operator, Obrona, Evaluator, Final Control) musi zwrócić niepuste pole `report`. Pusta treść zatrzymuje pętlę: wynik to `REPORT-MISSING`, a pole `error` podaje rolę, rundę i to, co się nie zgadza, np. `REPORT-MISSING: rola evaluator, runda 2; oczekiwany raport …; zgłoszony reportPath: …; pole report: puste`. Pętla się wtedy kończy bez `READY_FOR_INTEGRATION`. Treść z pola `report` (jeśli jest) zostaje w `history`.

Pełna treść przy `reportPath` innym niż zlecony albo pustym (agent nie zapisał pliku, a treść zwrócił) **nie przerywa pętli** (K3). Skrypt dopisuje wpis do `missingReports` w postaci `{ rola, runda, zlecona, zgloszona }` i pisze ostrzeżenie w logu. Wynik kończy się zwykłym werdyktem (np. `READY_FOR_INTEGRATION`), więc brak pliku trzeba sprawdzić w wyniku, nie zakładać. Dział po przebiegu uzupełnia brakujące pliki z `history` poleceniem z sekcji „Zapis brakujących raportów” i wpisuje to do raportu.

Skrypt nie ma dostępu do dysku, więc nie sprawdza, czy plik raportu faktycznie powstał, gdy `reportPath` zgadza się z zleconą. Przed pushem dział sprawdza to sam, osobno dla każdej rundy (`R` = numer rundy; `BRAK` przy etapie, którego w tym przebiegu nie było, jest w porządku, np. Operator przy `start: "evaluator"` albo Obrona, gdy Evaluator nie dał ustaleń):

```bash
RUN=<runDir>; R=<numer rundy>; B=$((10 + 4*(R-1)))
for k in 0:operator 1:evaluator 2:obrona 3:final-control; do
  f=$(printf '%s/%02d-%s-r%s.md' "$RUN" $((B + ${k%%:*})) "${k#*:}" "$R")
  test -s "$f" && echo "OK $f" || echo "BRAK/PUSTY $f"
done
```

## Wznawianie

- `start: "evaluator"` + `opCommit` — ocena istniejącego commita bez Operatora.
- `start: "obrona"` + `defenseBrief` (+ opcjonalnie `opCommit`) — Obrona na podanych ustaleniach, potem FC w tej samej rundzie; bez Operatora i Evaluatora.
- `start: "operator"` + `startRound` + `operatorBrief` — kolejna runda po FAIL Final Control: Operator dostaje ustalenia FC, potem Evaluator i reszta etapów.
- `start: "final-control"` + `opCommit` (+ opcjonalnie `zarzuty`, `odpowiedzi`, `startRound`) — sam Final Control na istniejącym commicie, bez Operatora, Evaluatora i Obrony (K4). Używane, gdy Final Control trzeba powtórzyć po przerwanym przebiegu. Bez `zarzuty` FC dostaje „brak”. `zarzuty` bez `odpowiedzi` daje FC regułę „zarzut bez odpowiedzi liczy się jak PRZYJMUJĘ”.

We wszystkich wariantach `startRound` podaje numer rundy, od której zaczyna się przebieg (domyślnie 1). Po przebiegu, który zakończył się `FAIL` albo `LIMIT-10-EXCEEDED`, numer kolejnej rundy to numer ostatniej zużytej rundy plus 1 (limit i tak kończy się na rundzie 5).

## Final Control: kryteria końca i wytwór (K1, K2)

Prompt Final Control wymaga, by FC wziął z dispatchu i z wszystkich dopisków rund KAŻDE kryterium końca i zmierzył je ponownie na stanie commita. W raporcie FC musi być tabela `kryterium | pomiar (polecenie i wynik) | wynik (spełnione / niespełnione)`. Kryterium, którego nie da się zmierzyć, FC wymienia osobno z powodem. PASS bez takiej tabeli jest w prompcie zakazany.

`artifactPath` (ścieżka albo lista ścieżek względem worktree, np. `"RAPORT.md"`) dodaje do prompta FC zdanie „Wytwór do oceny”, z ścieżkami względem świeżego worktree FC. FC nie dostaje roli ani autora wytworu. W temacie odczytowym wytworem jest raport z ustaleniami, więc zalecana jest neutralna nazwa pliku, np. `RAPORT.md`. Gdy nazwa zawiera nazwę roli (`operator`, `evaluator`, `obron`, `final-control`), skrypt pisze ostrzeżenie w logu. Ścieżki bezwzględne, z `..` albo puste dają błąd z nazwą `artifactPath`, zanim wystartuje agent.

## Zapis brakujących raportów (K7)

Gdy etap zwrócił treść raportu, ale nie zapisał pliku (wpis w `missingReports` albo `test -s` w sekcji wyżej), dział zapisuje brakujące raporty z `history` do katalogu `runDir`. Robi to `zapisz-raporty.mjs` obok skryptu. Najpierw zapisuje wynik przebiegu do pliku JSON, potem:

```bash
node dyspozycje/autobot/workflow/zapisz-raporty.mjs <wynik.json> <runDir>
```

Skrypt wypisuje dla każdej treści `ZAPISANO <plik>` albo `ISTNIEJE <plik>`. Nie nadpisuje niepustego pliku. Nazwy plików są takie same jak w skrypcie (`NN-etap-rR.md`). To uzupełnienie, a nie zastąpienie zapisu przez agenta: wpis w raporcie tematu musi mówić, że plik został dopisany z `history`.

Uruchom ten zapis **przed kolejną rundą**, gdy `missingReports` nie jest puste. Operator, Evaluator i Obrona dostają w prompcie katalog raportów tematu (`Raporty tematu: …/*.md`), więc brakujący plik, dopóki go nie ma, nie istnieje dla nich. Procedura działu (`DZIALY.md`) nie jest częścią tej allowlisty; ten krok opisuje tylko README.

## Przykład args — start od Final Control (K4)

```json
{
  "id": "R-CLAUDE-D5-WF-SCIEZKI-2-20261223",
  "dispatchRef": "claude-wip/d5-wf-sciezki-2:dyspozycje/autobot/runs/R-CLAUDE-D5-WF-SCIEZKI-2-20261223/00-dispatch.md",
  "repo": "/ABSOLUTNA/SCIEZKA/repo",
  "worktree": "/ABSOLUTNA/SCIEZKA/scratchpad/wt-wf-sciezki-2",
  "branch": "claude-wip/d5-wf-sciezki-2",
  "runDir": "/ABSOLUTNA/SCIEZKA/scratchpad/wt-wf-sciezki-2/dyspozycje/autobot/runs/R-CLAUDE-D5-WF-SCIEZKI-2-20261223",
  "scratchDir": "/ABSOLUTNA/SCIEZKA/scratchpad",
  "workKind": "nie-3d",
  "start": "final-control",
  "startRound": 2,
  "opCommit": "PELNY_SHA_COMMITA_DO_OCENY",
  "zarzuty": "1. Plik a.mjs:12 brak testu regresji",
  "odpowiedzi": "1. PRZYJMUJĘ — dodano test, dowód: a.test.mjs:20",
  "artifactPath": "RAPORT.md",
  "claudeSession": "https://claude.ai/code/session_XXXX",
  "coAuthoredBy": "Claude Haiku 5.5 <noreply@anthropic.com>"
}
```

Przy tym przykładzie pierwszy agent to Final Control z raportem `17-final-control-r2.md`. Przy `FAIL` z ustaleniami kolejna runda zaczyna się od Operatora (`18-operator-r3.md`).

## Zmiany w tym temacie (R-CLAUDE-D5-WF-SCIEZKI-2-20261223)

Opis poniżej jest stanem po rundzie 1; zmiany z kolejnych rund dopisuje się pod nim, nie zastępuje.

Dodano `start: "final-control"` (K4), argumenty `zarzuty`, `odpowiedzi`, `artifactPath` (K2), regułę FC o tabeli kryteriów końca (K1), pole `missingReports` i zmianę R3-2: pełna treść przy złym `reportPath` nie przerywa pętli (K3), a `zapisz-raporty.mjs` (K7). Pusta treść raportu nadal daje `REPORT-MISSING`.

## Przykład args — temat nie-3D (process, CI, narzędzia)

```json
{
  "id": "R-CLAUDE-D5-WF-SCIEZKI-20261223",
  "dispatchRef": "claude-wip/d5-wf-sciezki:dyspozycje/autobot/runs/R-CLAUDE-D5-WF-SCIEZKI-20261223/00-dispatch.md",
  "repo": "/ABSOLUTNA/SCIEZKA/repo",
  "worktree": "/ABSOLUTNA/SCIEZKA/scratchpad/wt-wf-sciezki",
  "branch": "claude-wip/d5-wf-sciezki",
  "runDir": "/ABSOLUTNA/SCIEZKA/scratchpad/wt-wf-sciezki/dyspozycje/autobot/runs/R-CLAUDE-D5-WF-SCIEZKI-20261223",
  "scratchDir": "/ABSOLUTNA/SCIEZKA/scratchpad",
  "workKind": "nie-3d",
  "fetchBranch": "rust-port-wip/civ3-claude-20261220",
  "claudeSession": "https://claude.ai/code/session_XXXX",
  "coAuthoredBy": "Claude Haiku 5.5 <noreply@anthropic.com>"
}
```

Modele dla tego przykładu: `haiku`/`high` (Operator, Obrona, Evaluator, FC).

## Przykład args — temat 3D (renderer, okno, DTO, mapgen pod 3D)

```json
{
  "id": "R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223",
  "dispatchRef": "claude-wip/d1-male-obiekty:dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223/00-dispatch.md",
  "repo": "/ABSOLUTNA/SCIEZKA/repo",
  "worktree": "/ABSOLUTNA/SCIEZKA/scratchpad/wt-d1-male-obiekty",
  "branch": "claude-wip/d1-male-obiekty",
  "runDir": "/ABSOLUTNA/SCIEZKA/scratchpad/wt-d1-male-obiekty/dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223",
  "scratchDir": "/ABSOLUTNA/SCIEZKA/scratchpad",
  "workKind": "3d",
  "nodeModulesSrc": "/ABSOLUTNA/SCIEZKA/src-tauri/frontend-v2/node_modules",
  "webPin": "07d2fbd72",
  "claudeSession": "https://claude.ai/code/session_XXXX"
}
```

Modele dla tego przykładu: `opus`/`low` (wszystkie etapy). Pin `07d2fbd72` to przykładowa wartość z dispatchu; podaj pin aktualnego tematu.

## Uruchomienie i sprawdzenia

Bramka składni: sprawdzenie PO OPAKOWANIU w funkcję async, z zamianą `export const meta` na `const meta` (poniżej). Zwykły `node --check` na pliku `.js` daje FAŁSZYWE przejście (zmierzone na Node v22.24: rc=0, mimo `return` na najwyższym poziomie), a ta sama treść jako `.mjs` jest odrzucana (`Illegal return statement`). Sam zwykły `node --check` nie dowodzi więc poprawności skryptu:

```bash
W=<katalog roboczy>; F=dyspozycje/autobot/workflow/autobot-temat-wf.js
(echo "(async function(){"; sed 's/^export const meta/const meta/' "$F"; echo "})") > "$W/wrapped.js" && node --check "$W/wrapped.js"
```

Testy (bez zależności):

```bash
node --test dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs
```

Test ładuje plik wskazany zmienną `AUTOBOT_WF_SCRIPT` (domyślnie plik obok testu). Dzięki temu mutacje wykonuje się na kopii poza repo, bez zmiany pliku w worktree:

```bash
AUTOBOT_WF_SCRIPT=<kopia-z-błędem.js> node --test dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs
```

Prawdziwego przebiegu Workflow nie zastępuje ani test, ani atrapa: po Final Control dział uruchamia skrypt na prawdziwym tematu i sprawdza, że pierwszy agent startuje bez błędu ścieżki.

## Zmiana schematu

Do `WORK` i `VERDICT` dodano pole `report` (pełna treść raportu, wymagane). Powód: K6 dispatchu, czyli treść raportu ma wrócić w wyniku, gdy plik się nie zapisze.

Do `WORK` dodano pole `odpowiedzi` (opcjonalne, wypełnia je Obrona): odpowiedź na każdy zarzut ponumerowana tym samym numerem co zarzut, z PRZYJMUJĘ / ODRZUCAM / DO DECYZJI CZŁOWIEKA i dowodem. Powód: §3c pkt 2-3 i dispatch K5. Wcześniej FC dostawał `summary` (streszczenie zmian), a nie odpowiedzi na zarzuty.

Runda 3 (R3-1…R3-3) nie zmienia pól schematów. Zmieniono prompt FC (opis `defenseNeeded` przy PASS i PASS-WITH-NOTES) i interpretację werdyktów FC (sekcja „Kolejność etapów”, pkt 5-6).

Runda 2 (R2-1…R2-5) nie zmienia pól schematów. Zmieniono opis pola `findings` w `VERDICT` (pozycje numerowane, kontynuacja wcięta), żeby Evaluator nie rozbijał ustaleń wielowierszowych. Zmieniono prompt FC (bez katalogu raportów i nazw raportów innych etapów, R2-1). Pozostałe pola schematów i role bez zmian.
