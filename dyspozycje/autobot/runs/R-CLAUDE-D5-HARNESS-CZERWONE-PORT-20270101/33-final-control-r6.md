> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 33 — Final Control, runda 6

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: ustalić, czy różnice harnessów run-level1a, run-level2, run-c4, run-cycles, run-hud-empire, run-repin-ui2b, ui2d, ui2e-cycles na pinie 07d2fbd72 (i obecnym edb8fb56) to port czy harness; luki portu spisać z właścicielem. Stan oceniany: 891d5f12544f434b51f28f5e9d4ade898be183f3 (gałąź claude-wip/d5-hcz).
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Zakres diff 2eb058a2..891d5f1254 (93 plików, +11256/−25): wszystkie pliki w allowliście (src-tauri/frontend-v2/tools/**, tools/**, .github/** bez zmian, katalog runu). Poza allowlistą: 0 plików. Brak zmian w src/**, src-tauri/src/**, gra/**.
ZAREJESTROWANE ZARZUTY: brak. Odpowiedzi: brak.

## Tabela K1 — pomiary na 891d5f1254

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 run-level1a, 07d2fbd72 | modules=17 cases=3618 diffs=153 approved=297 jsdomErrors=0, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-level1a, edb8fb56 | modules=17 cases=3618 diffs=210 approved=286, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-level2, 07d2fbd72 | modules=26 cases=1798 diffs=682 approved=52 jsdomErrors=354, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-level2, edb8fb56 | modules=26 cases=1784 diffs=473 approved=12 jsdomErrors=354, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-c4, 07d2fbd72 | modules=10 cases=1670 diffs=1005 approved=0 jsdomErrors=75, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-c4, edb8fb56 | modules=10 cases=1649 diffs=22 approved=0 jsdomErrors=75, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-cycles, 07d2fbd72 | modules=7 cases=6448 diffs=1408 approved=4 jsdomErrors=82, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-cycles, edb8fb56 | modules=7 cases=6394 diffs=2731 approved=4, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-hud-empire, 07d2fbd72 | modules=4 cases=925 diffs=825 approved=0 jsdomErrors=10, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-hud-empire, edb8fb56 | modules=4 cases=927 diffs=842 approved=0, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-repin-ui2b, 07d2fbd72 | scen=192x2 kroków=1356 PIX_różnych=8 asercji_pokrycia=55/55 różnic=1014, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-repin-ui2b, edb8fb56 | nie wykonano w tej rundzie | NIE ZMIERZONO (zakres rundy) |
| K1 run-repin-ui2d, 07d2fbd72 | modułów=5 grup=8 przypadków=797 różnic=357, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-repin-ui2d, edb8fb56 | BŁĄD harnessu: CB.civCombatUnitShapeFromCategory is not a function, exit 2 | pomiar: pin nie zgodny z harnessem, błąd harnessu, nie różnica |
| K1 run-repin-ui2e-cycles, 07d2fbd72 | modułów=3 przypadków=9335 różnic=1412, exit 1 | spełnione (pomiar; czerwony) |
| K1 run-repin-ui2e-cycles, edb8fb56 | nie wykonano w tej rundzie | NIE ZMIERZONO (zakres rundy) |
| K1 grupowanie różnic w przyczyny i werdykt PORT/HARNESS/odstępstwo z dowodem plik:linia | nie zweryfikowano przez FC (katalog raportów nie był czytany) | NIE ZWERYFIKOWANO (wymienione osobno) |

Ustalenia z kodu (pin 07d2fbd72): zmiana ui2b (picker) zgodna z webem: gra/src/ui/unitReplacePicker.ts:181-182 liczy affordable z moneyCost (pełny koszt), gra/src/main.ts:8011 podaje unitReplaceFullCost(...).money (gra/src/game/unit-replace-cost.ts:32-40); port dostaje dopłatę, więc różnica jest luką portu (P5) ujawnioną przez poprawkę fixture. isApprovedText (k4-dom-expand.mjs:46) przepuszcza różnicę tylko przy bajtowej równości po zadeklarowanych parach; test k4 ma kontrolę negatywną (4 przypadki) i strażnik wywołania w każdym harnessie. build.mjs walk(): brak katalogu daje pusty zbiór po stronie web; port nadal jest listowany, więc różnica nie jest maskowana.

## Tabela K2
- Poza allowlistą: 0 plików. Brak zmian w src/**, src-tauri/src/**, gra/**: spełnione.
- Poprawki harnessów nie usuwają asercji; dodają scene-count guard, kontrolę isApprovedText z testem negatywnym: spełnione.
- Żaden harness nie jest zielony na żadnym pinie, więc brak wpięcia w CI (brak zmian w .github/**): spełnione.

## Tabela K3
- node --test: 27 plików tools/**/*.test.mjs oraz k4-dom-expand.test.mjs, exit 0 każdy (k4 po npm ci w worktree FC: pass=10 fail=0): spełnione.
- git diff --check 2eb058a2..891d5f1254: exit 0: spełnione.
- check-new-code-en.mjs --mode error (zakres 2eb058a2..HEAD, także --push): new-code-en: 0 hit(s); 1 warning(s) nieblokujący (run-repin-ui2b.mjs:152), exit 0: spełnione.

## Zarzuty i werdykty
Brak zarzutów. NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy.

## Uwagi (bez wymogu poprawki przed integracją)
1. K1 — grupowanie przyczyn i werdykty nie zweryfikowane przez FC. Orkiestrator ma potwierdzić w raporcie operatora r6 werdykty z dowodem plik:linia albo jawną listę nieustalonych przyczyn.
2. Nie zmierzono: ui2b i ui2e-cycles na edb8fb56; ui2d na edb8fb56 to błąd harnessu.
3. Żaden harness nie jest zielony: nic nie wpięte w CI (zgodne z K2).
4. c4 (22 vs 1005 diffs) i cycles (2731 vs 1408) pokazują wpływ pinu; przyczyna nieustalona w tym raporcie.

RUNDY: 6/10.
NASTĘPNY KROK: orkiestrator potwierdza K1 (przyczyny i werdykty w raporcie operatora r6) i decyduje o brakujących pomiarach.
DEPLOY/PUSH: NIE WYKONANO
