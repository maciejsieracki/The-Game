# OBRONA, runda 1/5

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
GOAL: bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o takiej trwałości jak w webie (do przebudowy sceny).

**Wynik:** zarzut 1 jest trafny, ale NIE jest naprawiony. Plik `rust-port/client/tests/decor_hidden_improvements.rs` nadal jest poza allowlistą, więc go nie zmieniłem. Potrzebna jest jedna decyzja orkiestratora: dopisać ten plik do allowlisty. Łatka jest gotowa i sprawdzona w osobnej kopii: cały klient ma z nią 173 testy zielone i 0 czerwonych.

## ODPOWIEDZI

1. PRZYJMUJĘ — zarzut trafny, poprawka wstrzymana. Web niczego nie przywraca, więc błędne są testy, nie kod. Allowlista w `00-dispatch.md:24` (commit `c34b444d`) nie zawiera tego pliku. W repo są tylko dwa commity tego tematu, dispatch i `d244ebec`; żaden nie rozszerza allowlisty. Nie ma też takiego dopisku w `ZADANIA-DZIALOW.md`. Allowlista D3-HIDE-DECOR-ULEPSZENIA obejmuje ten plik, ale dotyczy innego tematu.

## ZMIANY/COMMIT

Brak zmian i brak nowego commita. Stan tematu: `d244ebec28e02670e407c838b854eada4af72768`.

## TESTY

Kopia `rust-port` z commita `d244ebec` poza worktree, z łatką z końca `10-operator-r1.md`:

| sprawdzenie | wynik |
|---|---|
| `git apply --check` łatki na worktree tematu (bez nakładania) | nakłada się czysto |
| klient `cargo fmt --check` | czysty |
| `decor_hidden_improvements` | 6 zielonych, 0 czerwonych |
| klient `cargo test --locked --no-fail-fast` | 173 zielone, 0 czerwonych, 0 pominiętych |

Bez łatki Operator miał 170 zielonych i 3 czerwone. W worktree tematu te 3 testy nadal są czerwone. Bramek renderera i src-tauri nie powtarzałem, bo kod się nie zmienił. Kopia i jej `.target` są usunięte.

BLOKADY: rozszerzenie allowlisty o `rust-port/client/tests/decor_hidden_improvements.rs` (orkiestrator).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator dopisuje plik do allowlisty w dispatchu, Obrona nakłada łatkę i commituje, potem Final Control. Final Control przed nałożeniem łatki zastanie 3 czerwone testy.
DEPLOY/PUSH: NIE WYKONANO
