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
| `runDir` | tak | — | absolutny katalog `dyspozycje/autobot/runs/<ID>/` w worktree tematu; tu lądują raporty `NN-etap-rR.md` |
| `scratchDir` | tak | — | absolutny katalog na worktree kontrolne Evaluatora i FC (`eval-…`, `fc-…`) |
| `workKind` | tak | — | `"3d"` albo `"nie-3d"`; ustala domyślne modele i effort |
| `start` | nie | `operator` | `operator`, `evaluator` albo `obrona` (wznawianie, patrz niżej) |
| `opCommit` | warunkowo | — | SHA commita do oceny; wymagany przy `start: "evaluator"`, opcjonalny przy `obrona` |
| `defenseBrief` | warunkowo | — | ustalenia do obrony; wymagane przy `start: "obrona"` |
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
1. **Operator** wykonuje dispatch (pomiar PRZED, zmiany, pomiar PO). Od drugiej rundy dostaje ustalenia Final Control jako poprawkę.
2. **Evaluator** ocenia commit w świeżym worktree i wydaje ponumerowane ustalenia (`findings`).
3. Gdy lista `findings` Evaluatora jest niepusta (także przy `PASS-WITH-NOTES`) albo Evaluator zgłosi `FAIL`, **Obrona** (ten sam model co Operator) odpowiada na każdy zarzut osobno (`PRZYJMUJĘ` / `ODRZUCAM` / `DO DECYZJI CZŁOWIEKA`) z dowodem z wytworu i naprawia to, co przyjęła, w tej samej rundzie (§3c pkt 1-2). Brak odpowiedzi na zarzut liczy się jak `PRZYJMUJĘ`. Pusta lista idzie od razu do Final Control. `FAIL` albo `defenseNeeded: true` bez żadnego ustalenia daje wynik `BLOCK` (nic do obrony ani naprawy).
4. **Final Control** dostaje zarzuty i odpowiedzi Obrony ponumerowane tym samym numerem, bez etykiet ról, i orzeka per zarzut (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA). Do FC idzie treść odpowiedzi, nie `summary` Obrony.
5. `PASS` albo `PASS-WITH-NOTES` daje wynik `READY_FOR_INTEGRATION` (integracja i deploy nie są częścią skryptu).
6. `FAIL` Final Control zaczyna następną rundę od **Operatora** (z ustaleniami FC), potem Evaluator, bez wracania do Obrony.
7. `DECISION_REQUIRED` albo `BLOCK` w dowolnym etapie kończy pętlę tym wynikiem.
8. Po 5 rundach wynik to `LIMIT-5-EXCEEDED`.

Wynik skryptu: `{ id, result, commit, history }`. `history` zawiera statusy i pełne treści raportów (`report`) każdego etapu; ta sama treść jest w pliku `reportPath`.

## Wznawianie

- `start: "evaluator"` + `opCommit` — ocena istniejącego commita bez Operatora.
- `start: "obrona"` + `defenseBrief` (+ opcjonalnie `opCommit`) — Obrona na podanych ustaleniach, potem FC w tej samej rundzie; bez Operatora i Evaluatora.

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

Do `WORK` dodano pole `odpowiedzi` (opcjonalne, wypełnia je Obrona): odpowiedź na każdy zarzut ponumerowana tym samym numerem co zarzut, z PRZYJMUJĘ / ODRZUCAM / DO DECYZJI CZŁOWIEKA i dowodem. Powód: §3c pkt 2-3 i dispatch K5. Wcześniej FC dostawał `summary` (streszczenie zmian), a nie odpowiedzi na zarzuty. Pozostałe pola schematów i role bez zmian.
