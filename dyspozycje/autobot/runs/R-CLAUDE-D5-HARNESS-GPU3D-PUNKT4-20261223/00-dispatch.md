# 00-dispatch — R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223

TEMAT: R-CLAUDE-D5-HARNESS-GPU3D-PUNKT4-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 828a5e5a9fedf75302dfd651f2aebe490463f1f6
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-punkt4, gałąź claude-wip/d5-gpu3d-punkt4

## WYZWALACZ
Rejestr D5 poz. 36. Po D2-26 (wip 5e9e17008) okno main przyjmuje klawisze WASD do kamery. Sonda punktu 4 w src-tauri/frontend-v2/tools/native-harness/run-gpu3d-proba.mjs (okolice linii 106–109) oczekuje, że `w` wysłane z main zostanie odrzucone, więc próba natywna dałaby fałszywą czerwień.

## NAJPIERW — stan PRZED
Przeczytaj punkt 4 sondy i regułę przyjmowania zdarzeń: src-tauri/src/gpu3d/mod.rs (parse_input / accept_input i testy, m.in. przypadki z main dozwolone i odrzucane). Wypisz tabelę: które rodzaje zdarzeń z main są dozwolone, a które odrzucane, z plik:linia.

## GOAL
Punkt 4 próby sprawdza odrzucenie zdarzenia, którego main nadal nie może wysłać, i zgadza się z kodem na wip.

## KRYTERIA KOŃCA (binarne)
- K1: sonda używa zdarzenia odrzucanego dla main według kodu i testów Rust na BAZIE (np. `mouseUp`), z oczekiwanym komunikatem lub skutkiem zgodnym z accept_input. Wskaż test Rust, który to potwierdza.
- K2: znaczenie punktu 4 (izolacja wejścia między oknami) zachowane: sonda czerwienieje, gdyby main zaczął to zdarzenie przyjmować. Pokaż to bez aplikacji natywnej: test Node logiki punktu 4 na podstawionych logach/odpowiedziach (przyjęte → czerwony, odrzucone → zielony). Jeśli logikę trzeba wydzielić do funkcji, zrób to minimalnie.
- K3: opis punktu 4 w README lub komentarzach harnessu zgodny ze zmianą; inne miejsca w tools/native-harness zakładające odrzucenie `w` z main poprawione albo wykazano, że ich nie ma.
- K4: czy WASD z main jest gdziekolwiek sprawdzane pozytywnie w tej próbie; jeśli nie, opisz w raporcie jako kandydata, nie dodawaj.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Próby natywnej NIE uruchamiaj (wymaga osobnej zgody). Napisz wprost, że punkt 4 nie został potwierdzony na żywej aplikacji.

## ALLOWLISTA
src-tauri/frontend-v2/tools/native-harness/** oraz raporty w runs/<ID>/. Bez zmian w Rust.

## BRAMKI
node --check zmienionych plików, nowy test Node, `cargo test --locked --features gpu3d` w src-tauri tylko dla testów reguły wejścia z main (filtr po nazwie), git diff --check. Jeśli typecheck lub test frontendu obejmuje ten katalog, uruchom go.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
