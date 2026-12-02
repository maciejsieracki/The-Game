# Final Control r1 — R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1

STATUS: APPROVE
DOMAIN: INFRA
TEMAT: R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1
KOD: 8ed5f647cdb9a0d01e5cbb36b18a45631d483301
HEAD RAPORTÓW: 2e9480315c97783a353fed66439df707b4901587

## Werdykt

Brak zarzutów materialnych. Final Control zatwierdza zwykły push odizolowanej
gałęzi roboczej `codex/taurus-ci-gates-preflight-20261202` i uruchomienie
natywnego CI Linux/Windows.

## Potwierdzone dowody

- Zarzut Evaluatora r1 jest zamknięty. Oba filtry obejmują engine, view-model,
  workflow i skrypt.
- Oba joby przypinają Rust 1.97.0 oraz akcję instalacyjną do pełnego SHA.
- Wszystkie sześć poleceń Linux zachowuje dotychczasową kolejność.
- Porównanie manifestów i drzewa Git z logiem `cargo fmt --all` potwierdza
  578 celów: 563 engine i 15 view-model, wszystkie edycji 2021.
- Symulacja skryptu objęła każdy cel raz w 4 partiach. Najdłuższe polecenie
  miało 14 694 jednostki UTF-16 z terminatorem; błąd środkowej partii dał
  EXIT 1 po sprawdzeniu kolejnych partii.
- Diff mieści się w allowliście. Jedyny nieśledzony
  `rust-port/engine/Cargo.lock` pozostaje poza kandydatem.
- Final Control nie uruchomił Cargo, rustc ani rustfmt i nie wykonał pushu.

## Otwarte bramki

- Natywne joby Linux i Windows są niewykonane do czasu pushu.
- Z1 pozostaje niewykonane; ta zmiana nie jest dowodem okna Tauri ani
  prawdziwego `engine_command`.

BLOKADY: brak dla zwykłego pushu gałęzi roboczej i odczytu CI
NASTĘPNY KROK: preflight zdalnych SHA, zwykły push, odczyt obu natywnych jobów
