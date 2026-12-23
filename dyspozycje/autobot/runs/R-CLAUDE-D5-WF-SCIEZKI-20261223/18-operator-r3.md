# 18-operator-r3 — R-CLAUDE-D5-WF-SCIEZKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D5-WF-SCIEZKI-20261223
GOAL: autobot-temat-wf.js działa bez edycji w dowolnym kontenerze i sesji, prowadzi pętlę w kolejności z R-PROC-AUTOBOT §3c, a README opisuje jego argumenty (K1–K10, R2-1…R2-5, R3-1…R3-3).

## Źródło raportu

Raport Operatora r3 brakował w commicie 36c65bd8c (katalog runs/ zawierał tylko 00 i 10–14). Ten plik uzupełnia brak (ustalenie 1 Obrony r3). Numer 18 wynika ze wzoru `reportFile`: 10 + (3−1)·4 + 0 = 18.

## Zmiany

ZMIANY/COMMIT:
- `dyspozycje/autobot/workflow/autobot-temat-wf.js` — walidacja workKind przez `Object.hasOwn(KIND_DEFAULTS, A.workKind)` zamiast `KIND_DEFAULTS[A.workKind]` (ustalenie 2 Obrony r3).
- `dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs` — nowy test K2 „workKind z łańcucha prototypu” dla `constructor`, `toString`, `__proto__`: oczekuje błędu z nazwą workKind i zero wywołań agent().
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WF-SCIEZKI-20261223/18-operator-r3.md` — ten raport.
- Commit: kod, test i ten raport w jednym commicie w worktree tematu, wiadomość po polsku, `git add` konkretnych plików. SHA podany w 20-obrona-r3.md, pole commit.
- README.md nie zmieniany: nie opisuje zachowania przy kluczach prototypu, a jego bramka składni (`(echo "(async function(){"; …)`) przechodzi bez zmian.
- Niezacommitowany plik `19-evaluator-r3.md` (wytwór Evaluatora r3) NIE jest częścią tego commita.

## Pomiary (na stanie kodu po poprawce, przed commitem)

TESTY:
- `node --test dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs` (Node v22.24.0): tests 44, pass 44, fail 0. Liczba wzrosła z 43 o nowy test K2 z ustalenia 2.
- Uwaga: `node --test dyspozycje/autobot/workflow/` (katalog) kończy się błędem „Cannot find module”; to błąd sposobu wywołania, nie testu. README podaje plik wprost.
- Ten sam test na skrypcie z 36c65bd8c (bez poprawki): tests 44, pass 43, fail 1 — jedyny czerwony to nowy test K2 „constructor/toString/__proto__”. Dowód, że test wychwytuje defekt.
- Przed poprawką (skrypt z 36c65bd8c, args z workKind=`constructor`, `toString`, `__proto__`): przebieg kończy się `READY_FOR_INTEGRATION`, opcje agent() nie mają pól `model` i `effort`. Po poprawce: każdy z tych trzech kluczy daje `AutoBot: workKind musi być "3d" albo "nie-3d", jest: …`, bez wywołania agenta.
- Brama składni, wariant z README: `(echo "(async function(){"; sed 's/^export const meta/const meta/' "$F"; echo "})") > wrapped.js && node --check wrapped.js` → rc=0.
- Brama składni, wariant z dispatchu (`async function` z parametrami `args, agent`): OK.
- Zwykły `node --check` na pliku .js: przechodzi (fałszywie), zgodnie z korektą BRAMEK w dispatchu.
- `node --check` na pliku testowym .mjs: OK.
- `git diff --check`: czysto, exit 0; `git diff --cached --check`: czysto.

Mutacje (kopie skryptu w scratchpadzie, każda z jedną zmianą; testy uruchamiane przez `AUTOBOT_WF_SCRIPT`, plik w worktree nietknięty):

| Mutacja | Zmieniono linii | Wynik (fail / 44) |
|---|---|---|
| M1 effort ignoruje args (`const EFFORT = KIND.effort`) | 1 | 1 |
| M2 usunięty trailer Claude-Session (`false ? …`) | 1 | 1 |
| M3 limit 6 rund (`MAX_ROUNDS = 6`) | 1 | 5 |
| M4 PASS z defenseNeeded=true nie daje BLOCK | 1 | 1 |
| M5 stara walidacja workKind (`KIND_DEFAULTS[A.workKind]`) | 1 | 1 |
| M6 odpowiedzi Obrony nie są przekazywane do FC (`odpowiedzi = null`) | 2 | 3 |

Baza po poprawce: pass 44, fail 0.

## Zakres (allowlista)

BLOKADY: brak. Zmienione pliki względem 36c65bd8c: `autobot-temat-wf.js`, `autobot-temat-wf.test.mjs` (oba w allowliście), plus ten raport (runs/**). `gra/` nietknięte. Brak push, merge, PR, deployu i uruchomienia natywnej aplikacji Tauri. Brak Cargo i npm, nie dotyczy.

RUNDY: 3/5 (r3 zużyta przez Operatora; po poprawce idzie do Evaluatora r3 — to już uruchomiony wytwór 19-evaluator-r3.md, którego nie zmieniam).

NASTĘPNY KROK: ponowna ocena Evaluatora/Obrony na commicie z tą poprawką; po zaakceptowaniu Final Control.

DEPLOY/PUSH: NIE WYKONANO
