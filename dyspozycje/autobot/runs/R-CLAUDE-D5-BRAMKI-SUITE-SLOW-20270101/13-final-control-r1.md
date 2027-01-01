# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-SUITE-SLOW-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SUITE-SLOW-20270101
GOAL: Poz. 201 — tools/bramki-przed-push przy zmianach silnika uruchamia też cele wolne (suite_slow, p6_d4_relief_seeds) jako długie bramki engine-slow-*, z guardem czerwieniejącym przy celu wolnym z CI bez lokalnej bramki.
ZMIANY/COMMIT: Stan oceniany: 72ebba31d96267076d9ff1fc16565d9d1c579165 (gałąź claude-wip/d5-slow). Baza: f28b2ee05c (merge-base = f28b2ee05c). Zakres zmian w całości w allowliście (tools/**, katalog runu): tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, 00-dispatch.md, 10-operator-r1.md. Brak zmian w gra/. Final Control nie commitował ani nie pushował.
TESTY: patrz tabela K1–K3 poniżej.
BLOKADY: brak blokad przed integracją. Niezmierzone w tym biegu (opisane niżej): czas cełów wolnych (ok. 50 min, szacunek) oraz pełny bieg `--wszystkie --bez-dlugich` (przekroczył 200 s limit w tym biegu; zweryfikowano plan).
RUNDY: 1/10
NASTĘPNY KROK: Integracja orkiestratora (bez deployu i push). Notatki poniżej nie blokują integracji.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów

1. Zarzut: końcowa spacja po „TESTY:” w 10-operator-r1.md:25 łamie git diff --check. **NAPRAW** (już wykonane w obronie r1, commit 72ebba31d9).
   - Pomiar: `git show f5a8111e06:.../10-operator-r1.md | sed -n 25p | cat -A` → `TESTY: $` (spacja na końcu, zarzut prawdziwy dla stanu sprzed obrony).
   - Pomiar: `git show 72ebba31d9:.../10-operator-r1.md | sed -n 25p | cat -A` → `TESTY:$`.
   - Pomiar: `git diff --check f28b2ee05c 72ebba31d9` → brak wyjścia, kod wyjścia 0.
   Brak odpowiedzi autora; zarzut liczony jako PRZYJMUJĘ i wykonany.

## Kryteria końca (K1) — pomiary na 72ebba31d9

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: PRZED — zmiana w rust-port/engine/src wybiera bramki bez celów wolnych | Worktree na f28b2ee05c, dopisek `// probe` w pliku rust-port/engine/src/bridge.rs, `node tools/bramki-przed-push.mjs --base f28b2ee05c --plan`. Wynik: engine-clippy i engine-testy wybrane; żadnej bramki engine-slow-* (mapa PRZED nie ma takich wpisów; cele wolne były tylko argumentem w engine-clippy i engine-testy). Plik przywrócony `git checkout`. | spełnione |
| K1: PO — ta sama zmiana na 72ebba31d9 | `node tools/bramki-przed-push.mjs --base f28b2ee05c --plan` z tym samym probe. Wynik: wybrane engine-clippy, engine-testy, **engine-slow-clippy** i **engine-slow-testy** (status NIE URUCHOMIONO, dluga). Plik przywrócony. | spełnione |
| K2: polecenia zgodne z jobem linux-slow w rust-engine.yml | CI linux-slow: krok `cargo clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings` = argv mapy engine-slow-clippy (identyczny). Krok testowy CI: `run-logged.sh engine-slow-linux cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast`; mapa ma ten sam argv cargo bez opakowania run-logged.sh (różnica udokumentowana w opisie bramki; nie zmienia zakresu). Katalog: rust-port/engine w obu. | spełnione (z notą o opakowaniu) |
| K2: długa bramka, czas podany | `node tools/bramki-dlugie.mjs --lista`: engine-slow-testy oznaczona jako DLUGA, szacunek ok. 50 min, nie zmierzony w tym biegu. Plan `--wszystkie --bez-dlugich --plan`: engine-slow-clippy i engine-slow-testy → POMINIETE (--bez-dlugich). | spełnione (czas: szacunek, patrz niżej) |
| K2: strażnik czerwienieje przy braku lokalnej bramki (mutacja) | Test `K2 slow (D5-201)` zielony na mapie 72ebba31d9. Mutacja na dysku: z mapy usunięto `bramki["engine-slow-testy"]`, `node --test tools/bramki-przed-push.test.mjs` → `not ok 49 - K2 slow (D5-201)` (plus kilka innych testów spójności mapy, bo usunięta bramka jest referencją). Mapa przywrócona z kopii; `git diff --quiet HEAD -- tools` → zgodne. Test `K2 slow mutation` w pliku testowym jest wariantem in-memory tej samej kontroli. | spełnione |
| K3: tools/**/*.test.mjs zielone | `for f in $(find tools -name '*.test.mjs'); do node --test "$f"; done` → 27 plików, 0 niezielonych. `bramki-przed-push.test.mjs`: pass 81 na mapie z mutacją, w stanie 72ebba31d9 zielone (wliczone w 27/27). | spełnione |
| K3: pełne cele wolne nie muszą być uruchomione | Nie uruchamiane (dozwolone przez kryterium). | spełnione |
| Dispatch: zmiana gra/ zakazana | `git diff --name-only f28b2ee05c 72ebba31d9 \| grep -c '^gra/'` → 0. | spełnione |
| Dispatch: przed oddaniem bramka tools/i18n/check-new-code-en.mjs (0 trafień) | `node tools/i18n/check-new-code-en.mjs --mode error --base f28b2ee05c --fallback-base origin/main --push --check-merged-side` → `new-code-en: 0 hit(s); 0 warning(s); 32 in-scope added line(s) in 1 file(s) checked`, exit 0. | spełnione |
| Dispatch: git diff --check (allowlista) | `git diff --check f28b2ee05c 72ebba31d9` → pusto, exit 0. | spełnione |
| Dispatch: usunięcie prywatnego CARGO_TARGET_DIR po bramkach | `rm -rf .../wt-slow/.target` wykonane; katalog usunięty. | spełnione |

Niezmierzone w tym biegu (z powodem):
- Czas cełów wolnych (engine-slow-testy, ok. 50 min): bieg cargo nie był wykonywany przez Final Control (kryterium K3 to dopuszcza; czas jest szacunkiem z zadania, oznaczonym w mapie).
- Pełny bieg `node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich` (bez --plan): przerwany limitem 200 s w tym biegu (kod wyjścia 124). Zweryfikowano plan i status POMINIETE, nie wynik wykonania.

## Ustalenia do naprawy

Brak ustaleń wymagających poprawki przed integracją.

## Notatki (bez wpływu na integrację)

1. Opakowanie kroku testowego linux-slow przez `run-logged.sh engine-slow-linux` nie jest odwzorowane w mapie; argv cargo jest ten sam. Można to opisać w opisie bramki przy następnej okazji.
2. Czas ok. 50 min pozostaje szacunkiem; mapa to jawnie oznacza.

## Werdykt

PASS-WITH-NOTES. Zarzut 1 naprawiony przed oceną (72ebba31d9). K1 (PRZED/PO), K2 (zgodność argv, POMINIĘTE w --bez-dlugich, mutacja czerwieni guard), K3 (27/27 zielone) spełnione na 72ebba31d9. defenseNeeded=false.
