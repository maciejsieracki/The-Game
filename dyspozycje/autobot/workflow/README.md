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
| `start` | nie | `operator` | `operator`, `evaluator` albo `obrona` (wznawianie, patrz niżej) |
| `startRound` | nie | `1` | numer pierwszej rundy tego przebiegu, liczba całkowita 1–5 (inna wartość = błąd z nazwą argumentu). Rundy są bezwzględne: wznowienie po rundach 1–2 podaje `3`; limit 5 obejmuje rundy zużyte wcześniej |
| `opCommit` | warunkowo | — | SHA commita do oceny; wymagany przy `start: "evaluator"`, opcjonalny przy `obrona` |
| `defenseBrief` | warunkowo | — | ustalenia do obrony; wymagane przy `start: "obrona"` |
| `operatorBrief` | nie | — | ustalenia Final Control do poprawki przez Operatora przy `start: "operator"` (np. runda 2 po FAIL FC); bez niego Operator wykonuje dispatch w całości |
| `opModel` | nie | z `workKind` (`3d` → `opus`, `nie-3d` → `haiku`) | model Operatora i Obrony |
| `evalModel` | nie | jak `opModel` | model Evaluatora i Final Control |
| `effort` | nie | z `workKind` (`3d` → `low`, `nie-3d` → `high`) | effort ustawiany w każdym wywołaniu agenta |
| `fetchBranch` | nie | — | gałąź do `git fetch origin …` przed dispatchem; bez niej prompt pomija fetch |
| `claudeSession` | nie | — | wartość trailera `Claude-Session:` w commitach Operatora/Obrony; brak = brak trailera |
| `coAuthoredBy` | nie | — | wartość trailera `Co-Authored-By:` (np. `Claude Haiku 5.5 <noreply@anthropic.com>`); brak = brak trailera |
| `nodeModulesSrc` | nie | — | katalog `node_modules` do podlinkowania (symlink) w worktree; brak = `npm ci` w razie potrzeby |
| `webPin` | nie | — | pin web (źródło prawdy), tylko do wpisania w prompt; web czytany wyłącznie przez `git show` |
| `allowNative` | nie | `false` | `true` = zgoda właściciela na DOKŁADNIE JEDNO natywne uruchomienie Tauri pod Xvfb |

Limit rund jest stały: 5 (§12 R-PROC-AUTOBOT). Argumentu `maxRounds` nie ma.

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
8. Limit to 5 rund bezwzględnie: po rundzie 5 wynik to `LIMIT-5-EXCEEDED`, a rundy zużyte w poprzednich przebiegach liczą się do limitu (przez `startRound`).

Numeracja ustaleń (R2-4): każde ustalenie to pozycja numerowana `1.`/`1)`. Wiersz bez numeru w liście z numerami, albo wcięty wiersz, jest kontynuacją poprzedniej pozycji, więc ustalenie wielowierszowe ma jeden numer. Bez żadnych numerów każdy niepusty wiersz to osobny zarzut. Ta sama numeracja idzie do Obrony i do FC, dzięki czemu numer odpowiedzi = numer zarzutu.

## Numeracja raportów

Nazwa raportu to `NN-etap-rR.md`, gdzie `R` to numer rundy bezwzględnej, a `NN = 10 + 4·(R−1) + krok` (krok: Operator 0, Evaluator 1, Obrona 2, Final Control 3). Rundy 1 i 2 dają więc `10`–`13` i `14`–`17`. Numer zależy od rundy, a nie od liczby wpisów w bieżącym przebiegu, więc wznowienie z `startRound` nie nadpisuje raportów poprzednich rund (R2-3). Obrona bez Evaluatora (`start: "obrona"`) w rundzie 2 zapisuje `16-obrona-r2.md`.

Wynik skryptu: `{ id, result, commit, history }`; przy `REPORT-MISSING` dochodzi pole `error`. `history` zawiera statusy i pełne treści raportów (`report`) każdego etapu; ta sama treść jest w pliku `reportPath`.

## Brak raportu roli (R3-2)

Każda rola (Operator, Obrona, Evaluator, Final Control) musi zwrócić `reportPath` równy ścieżce zleconej w prompcie oraz niepuste pole `report`. Inaczej etap nie jest zaliczony: wynik to `REPORT-MISSING`, a pole `error` podaje rolę, rundę i to, co się nie zgadza, np. `REPORT-MISSING: rola evaluator, runda 2; oczekiwany raport …; zgłoszony reportPath: …; pole report: puste`. Pętla się wtedy kończy bez `READY_FOR_INTEGRATION`. Treść z pola `report` (jeśli jest) zostaje w `history`.

Skrypt nie ma dostępu do dysku, więc nie sprawdza, czy plik raportu faktycznie powstał. Przed pushem dział sprawdza to sam, osobno dla każdej rundy (`R` = numer rundy; `BRAK` przy etapie, którego w tym przebiegu nie było, jest w porządku, np. Operator przy `start: "evaluator"` albo Obrona, gdy Evaluator nie dał ustaleń):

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

We wszystkich wariantach `startRound` podaje numer rundy, od której zaczyna się przebieg (domyślnie 1). Po przebiegu, który zakończył się `FAIL` albo `LIMIT-5-EXCEEDED`, numer kolejnej rundy to numer ostatniej zużytej rundy plus 1 (limit i tak kończy się na rundzie 5).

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
