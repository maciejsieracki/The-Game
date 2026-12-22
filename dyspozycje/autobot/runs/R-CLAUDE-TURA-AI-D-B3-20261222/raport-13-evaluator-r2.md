# R-CLAUDE-TURA-AI-D-B3-20261222 — Evaluator, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) dopuszczone do B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: oceniany ee40a9496d3f4a753f70476783d03d692acafe0b (r1 aa3e7b696 + obrona r2), baza d4a2c773c. 18 plików, +2328/-36, wszystkie w rust-port/engine/src i rust-port/engine/tests (allowlista). git diff --check czysto. Evaluator nie zmieniał kodu w gałęzi i nie commitował.

## Ustalenia z rundy 1 — sprawdzone, naprawione
1. Ponowna decyzja AI w trwającym oblężeniu: jest (siege_turn, ai_siege_turn w run_siege_turn). Porównane z main.ts pinu (:18126-18152, :18187-18290, :38870-38873): kolejność, bramki, limit machin, armia machin zgodne. Kolejność tur jak w webie (tick w Economy przed fazą AI, licznik 1 -> 2 w następnej turze).
2. Testy zapisu założyciela: każdy z 4 zapisów usunięty osobno daje 1 FAIL.
Uwagi 3 i 4 (przestrzeń id kontaktów, stare blokady): poprawione, z testami.

## Mutacje (własny osobny worktree, testy p6_tura_ai_db2 + db3)
- usunięcie zapisu założyciela: szturm / kapitulacja / pierwsze miasto / założenie AI — po 1 FAIL
- wyłączona ponowna decyzja — 5 FAIL; wyłączona bramka kontaktu — 3 FAIL; stary at_war — 2 FAIL; bez zerowania ruchu zablokowanych — 2 FAIL
- licznik limitu machin zawsze 0 (count: 0) — PRZECHODZI (patrz N1)

## Uwagi nieblokujące (nie wymagają Obrony)
- N1. ai_auto_siege.rs (build_ai_siege_engine): przyrost licznika `count + 1` nie ma testu; test ustawia count=4 ręcznie. W obecnym przepływie sesji dla miasta jest najwyżej jeden zakup na turę, więc bez skutku w grze.
- N2. playable.rs advance_turn: cofanie przy niekompletnej kolejce faz nie obejmuje oblegane / siege_city / oblega_city_by_unit / founded_by_city / siege_machines_ready. Ścieżka praktycznie nieosiągalna, wzorzec zastany.
- N3. Ścieżka end_map_siege (bitwa, remis/validate_storm_siege) nie usuwa oblega_city_by_unit; czyści to początek następnej tury, o ile to samo miasto nie zostanie oblężone w tej samej turze. Skrajny przypadek, nieodtworzony.
- Jawne odstępstwa zostają do B4: bitwa szturmu na obronione miasto (w trwającym oblężeniu StormDeferred, miasto pada tylko z głodu), AI-AI bez bitwy, decideAIDiplomacy / forcedWar / decideDefensiveCopyTurn, producent kontaktu dyplomatycznego, foundedByOwner w limicie miast.
- Przy integracji zapisać raporty etapów B3 w runs/<ID>/.

## TESTY (własny świeży worktree na ee40a9496)
- cargo test --no-fail-fast (engine): 601 zestawów, 4813 passed, 1 failed, 2 ignored. FAIL: bridge_contract::tauri_shell_wires_the_same_command_and_event_contract (stan zastany; diff nie dotyka tych plików). Zgodne z Obroną.
- tests/p6_tura_ai_db3.rs: 28/28.
- cargo clippy --all-targets -- -D warnings: exit 0. cargo fmt --check: exit 0.
- Wektory db3 przegenerowane z git archive 07d2fbd72: bajt w bajt identyczne.
- NIE_ZMIERZONO: liczby bazy "przed" (z raportu Operatora), różnicowy test skanu i ticka oblężenia względem main.ts, CI, aplikacja natywna.

BLOKADY: brak.
RUNDY: 2/5
NASTĘPNY KROK: Final Control na ee40a9496.
DEPLOY/PUSH: NIE WYKONANO
