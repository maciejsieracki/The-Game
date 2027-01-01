# FINAL CONTROL R1 — R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231
GOAL: marsz z rozkazem ataku kończy się na tym samym heksie co web (pin 07d2fbd72); ocena zarzutów 1-3 z rundy 1 i zmierzenie kryteriów końca K1-K5 na stanie 06c66760fd116d484a2345d00c0555a7209b9e31.
ZMIANY/COMMIT: brak zmian w tej rundzie (FC nie poprawia kodu i nie commituje). Stan zmierzony: 06c66760fd116d484a2345d00c0555a7209b9e31 (claude-wip/d6-marsz-heks). Worktree FC usunięty po pomiarach.
TESTY: patrz tabela poniżej oraz sekcja „Pomiary”.
BLOKADY: brak blokad technicznych. Niezmierzone: K3 (patrz tabela). Pomiar esbuild web (K1, wskazany w komentarzu testu) nie został odtworzony przez FC.
RUNDY: 1/10
NASTĘPNY KROK: Operator poprawia cytaty K1 w sekcji K1 raportu operatora (zarzut 1, NAPRAW) i dokłada artefakt pomiaru web (lub ponownie mierzy). Przed READY_FOR_DEPLOY: pomiar K3 (zarzut 2). Brak zmian w kodzie silnika wymaganych przez tę rundę.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i baza (stan 06c667)

- Baza `52bbb3d945` jest przodkiem HEAD (merge-base = 52bbb3d945). Dispatch (`00-dispatch.md`) jawnie zapisuje: „Baza: claude-d6-marsz-bitwa-fc@52bbb3d945 ... scalone z wip”. Merge `b6d5f49ce2` ma rodziców 52bbb3d945 (pierwszy) i 75c7ec5366 (wip). Zgodne z dispatchem.
- `git diff --name-only 52bbb3d945 HEAD`: 91 plików. Z tego 87 wnosi merge `b6d5f49ce2` (`52bbb3d945..b6d5f49ce2`), a 4 pliki to własna praca tematu (`b6d5f49ce2..HEAD`): `00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `rust-port/engine/tests/p4_1h_move_q6.rs`. Wszystkie 4 są w allowliście (lub w katalogu runu).
- Poza allowlistą: 77 plików wniesionych przez merge (m.in. `.github/workflows/*`, `CLAUDE.md`, `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`, runy D4/D5, `tools/*`, `src-tauri/Cargo.lock`, `src-tauri/frontend-v2/*`). Nie są dziełem D6-112. Integracja musi świadomie przyjąć tę bazę albo liczyć zakres względem `b6d5f49ce2`.
- `gra/`: 0 zmian względem bazy i względem `b6d5f49ce2`.
- `rust-port/engine/src/` i `src-tauri/`: 0 zmian względem `b6d5f49ce2` (silnik nietknięty przez temat).
- `git diff --check 52bbb3d945 HEAD`: czysto (rc=0).

## Zarzuty

1. NAPRAW. Teza prawdziwa co do treści, wymaga poprawy cytatów.
   - Cytat `gra/src/units/setup.ts:1080-1085` nie wskazuje na `computePath`. W pinie `07d2fbd72:gra/src/units/setup.ts` linia 1077 to `function heapPop()` wewnątrz `computePathImpl`, a 1080-1085 to ciało `heapPop`. Teza zarzutu jest prawdziwa.
   - Wersja repo `gra/src/units/setup.ts` (1068 linii, sha `9acdb921`) różni się od pinu (1217 linii, sha `e66a5633`). Cytaty z tego raportu dotyczą PINU, nie repo. Propozycja `gra/src/units/setup.ts:1019` jest prawidłowa tylko jako `07d2fbd72:gra/src/units/setup.ts:1019`. W repo `computePath` jest w linii 884.
   - Propozycja `:1032` jest błędna: pin:1032 to parametr `map` w sygnaturze `computePathImpl` (linia 1030). Logika `occupied` to: parametr pin:1035, komentarz pin:1143, blokada niedocelowego heksu pin:1157 (`if (occupied.has(nKey)) continue;`).
   - Poprawka do wpisu w `10-operator-r1.md` (sekcja K1): `07d2fbd72:gra/src/units/setup.ts:1019` (computePath), `07d2fbd72:gra/src/units/setup.ts:1030-1035` (computePathImpl, parametr occupied), `07d2fbd72:gra/src/units/setup.ts:1157` (blokada occupied). Usunąć cytat `1080-1085` albo podać go jako heapPop z dopiskiem, że nie dotyczy trasy.
2. ODDAL (w tej rundzie). K3 nie jest zmierzone i pozostaje otwarte. Zgodnie z zarzutem nie blokuje rundy 1. Warunek: pomiar K3 przed READY_FOR_DEPLOY. Temat nie jest zamknięty.
3. ODDAL. Baza potwierdzona: dispatch jawnie wymienia merge z wip. Korekta liczby: 141 to rozmiar diffa wip względem bazy (`52bbb3d945..75c7ec5366`), a nie merge. Merge wnosi 87 plików względem bazy, z czego 77 poza allowlistą (zob. Zakres). Własny zakres tematu to 4 pliki, wszystkie w allowliście. Uwaga dla integracji: 77 plików trafia do gałęzi przez merge i wymaga świadomej akceptacji.

## Kryteria końca K1-K5 (pomiar na 06c66760fd)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: ustalić z kodu web, gdzie web zostawia atakującego (cytaty pin, pomiar jeśli się da) | Odczyt pinu `07d2fbd72`: `gra/src/game/planned-march.ts:154` (`isMarchAttackDest`), `:323` i `:343` (przepuszczenie zajętego celu), `:353` (`executeMarchStep`, `arrived` = ostatni heks == cel). `gra/src/main.ts:31132` (`tryLaunchMarchAttack`, warunek `hexDistance <= 1`), `:31504-31506` (`canOccupy` dla celu ataku), `:31663` i `:44184` (wywołania po segmencie). Pomiar esbuild nie został odtworzony przez FC. | Spełnione w zakresie odczytu kodu. Pomiar esbuild niepowtórzony (zob. Uwagi). |
| K2: start sąsiedni z zapasem; start dalej z zapasem; start dalej bez zapasu; widoczny cel; testy w `rust-port/engine/tests` | `cargo test --test suite_g10` (moduł `p4_1h_move_q6`, `tests/suites/g10.rs:13-14`): 27/27 ok. Mapowanie: sąsiedni z zapasem = `cel_wroga_w_zasiegu_konczy_na_granicy_bitwy`; dalej z zapasem = `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga`; dalej bez zapasu = `cel_wroga_dalej_bez_zapasu_zapisuje_plan_bez_segmentu`; cel ukryty = `cel_wrog_ukryty_przy_rozkazie_jest_odrzucany`. | Spełnione (testy zielone). Czerwień przed poprawką: niewymierzalne (zob. sekcja poniżej). |
| K3: okno bitwy, odwrót (`cancel_field_battle`) i wynik bitwy jak web | Nie mierzono w tej rundzie. | NIEZMIERZONE (zob. sekcja poniżej). |
| K4: jeśli web = port, brak zmiany kodu; raport z dowodem | `git diff b6d5f49ce2 HEAD -- rust-port/engine/src src-tauri`: 0 zmian. Odczyt pinu (K1): web przy dojściu segmentu na cel ataku (`arrived`, `canOccupy` z `:31504-31506`) wchodzi na heks wroga, czyli port zgadza się z web dla przypadku „dalej z zapasem”. | Spełnione w zakresie odczytu kodu. Brak zmiany kodu zgodny z K4. Pomiar esbuild niepowtórzony. |
| K5: pełne testy silnika, clippy, bridge_contract, szybkie bramki | Pełny `cargo test --no-fail-fast` na drzewie z tymczasową rejestracją `[[test]] p4_1h_move_q6` (rejestracja FC, usunięta): wszystkie targety zielone poza `suite_guard::real_tree_is_fully_registered`, który zgłosił „zarejestrowany dwa razy” wyłącznie przez tę tymczasową wpis. Na czystym HEAD: `suite_g10` 502 ok (1 ignored), `bridge_contract` 70 ok, `suite_guard` 36 ok. `cargo clippy --test suite_g10 --test bridge_contract -- -D warnings`: czysto. „Szybkie bramki” nie są w dispatchu zdefiniowane; nie mierzono osobno. | Spełnione (czysty HEAD). Pełnego przebiegu na czystym HEAD nie wykonano. |

Kryteria niezmierzone (osobno, z powodem):
- K3: nie mierzono w tej rundzie (zarzut 2 wskazuje rundę K3). Wymagane przed READY_FOR_DEPLOY.
- K2, czerwień przed poprawką: nie da się wymierzyć, bo w tej gałęzi nie ma poprawki silnika (K4 = brak zmiany kodu). Testy są regresyjne i przechodzą na obecnym silniku.

## Pomiary

- Rejestracja testu: plik `rust-port/engine/tests/p4_1h_move_q6.rs` nie ma własnego `[[test]]` w `Cargo.toml` (`autotests = false`). Jest włączony jako moduł przez `tests/suites/g10.rs:13-14`. `python3 tests/suites/generate.py` na czystym HEAD: 0 zmian. Komenda `cargo test --test p4_1h_move_q6` nie jest poprawna (brak targetu); test uruchamia się przez `suite_g10`.
- Tymczasowe dopisanie `[[test]]` w worktree FC (tylko pomiar) dało duplikat rejestracji w `suite_guard`. Wpis usunięty (`git checkout -- Cargo.toml`, diff pusty).
- `CARGO_TARGET_DIR` FC usunięty po bramkach.

## Uwagi (nie blokują tej rundy)

- Komentarz testu `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga` (`p4_1h_move_q6.rs`, ok. linii 461-466) podaje „pomiar esbuild na pinie, runda 1 D6-112”. FC nie odnalazł artefaktu tego pomiaru i go nie odtworzył. Operator powinien dołączyć artefakt do katalogu runu albo wskazać jego ścieżkę.
- Wniosek K4 („web wchodzi na heks wroga”) opiera się na odczycie kodu, nie na uruchomieniu web. Rozbieżność między tym odczytem a symptomem z GOAL (przesunięcie na heks wroga) jest rozstrzygnięta na korzyść „zgodne z web”, ale wymaga potwierdzenia pomiarem w rundzie K1 lub K4.

## Werdykt

PASS-WITH-NOTES. Zarzuty: 1 NAPRAW (cytaty w raporcie operatora), 2 i 3 ODDAL. Brak blokady kodowej dla tej rundy. Przed READY_FOR_DEPLOY wymagane: poprawka cytatów, dołączenie artefaktu pomiaru web lub jego ponowny pomiar, pomiar K3.

1. Poprawić cytaty K1 w `10-operator-r1.md` zgodnie z zarzutem 1 (pin `07d2fbd72`, computePath :1019, computePathImpl occupied :1030-1035, blokada :1157).
2. Dołączyć artefakt pomiaru esbuild (lub wskazać ścieżkę), na który powołuje się komentarz testu.
