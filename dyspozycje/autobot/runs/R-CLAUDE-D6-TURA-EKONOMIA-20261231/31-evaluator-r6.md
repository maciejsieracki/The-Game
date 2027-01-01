STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 6/10, Evaluator
GOAL: advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku lub jednostki.

## ZMIANY/COMMIT
Oceniany commit 1e0bd259e637beb0f71553f12026c4078f3ee791, baza bad21376af (merge-base zgodny). gra/ nietknięta. Kodu nie zmieniałem i nie commitowałem.
Allowlista: zgodnie. Wiersz `serde_json` w engine/Cargo.toml obejmuje dopisek D6 po rundzie 6. client/tests/bunt_oblezenie_silnik.rs to istniejący test zmieniony w ramach K5. generate.py ma zmianę jednego słowa w nagłówku README.

## TESTY (własny świeży worktree, usunięty po pomiarach; targety cargo usunięte)
| polecenie | wynik |
|---|---|
| engine `cargo +1.100.1 test --locked --no-fail-fast` | **5999 passed, 1 failed, 11 ignored, exit 101** |
| engine `clippy --all-targets -- -D warnings` | exit 0 |
| client `cargo test --locked --no-fail-fast` | 293 passed, 0 failed, exit 0 |
| `fmt --check` (engine, client), `git diff --check` | exit 0 |
| `generate.py --check`, `test_generate.py` | OK, 7 testów OK |
| `bramki-przed-push.mjs --base bad21376af` | exit 0, szybkie bramki zielone |
| check-new-code-en (bad21376af..1e0bd259e6) | 0 trafień |
| gen-ekonomia, gen-kapitulacja, gen-nauka (pin) | pliki identyczne z zatwierdzonymi |

Czerwony test: `r3d_sejw_stan_3d::wyjatek_ulamek_hp_gubi_ostatni_bit_przy_odczycie_json`, komunikat „martwy wyjatek units[].hp”. Przyczyną jest commit 1e0bd259e6 (`float_roundtrip`). Raport 30-operator-r6 powstał przed tym commitem i nie ma dla niego pomiarów.

## Pomiar kryteriów
| kryterium | wynik |
|---|---|
| K1 tabela web -> port | jest w 30-operator-r6; brakuje kroków z ustaleń 3 i 4 |
| K2 wektory z generatora | PRAWDA (odtworzone) |
| K3 N tur przez advance_turn | PRAWDA dla gracza (5 scenariuszy po 12 tur); ekonomia AI nie ma własnych wektorów (poza kapitulacją) |
| K4 zapis i dalsza tura | PRAWDA; porównanie dokładne (`assert_eq!`) przechodzi po mojej próbnej podmianie (cofniętej) |
| K5 istniejące testy zielone | **FAŁSZ** (ustalenie 1) |
| K6 lista luk | NIEPEŁNE (ustalenia 3 i 4) |

Dodatkowe pomiary (tymczasowy example, usunięty):
- Nauka z ticku i nauka bankowana (`city_science_for_owner`) są równe w 4 grach po 150 tur, więc rozjazdu nie ma.
- Zapis i wczytanie w długich grach (co 5 tur, do pierwszej różnicy) różnią się tylko polem `captureEvents` (kronika wojen nie wraca z zapisu). Ekonomia tego tematu tego pola nie dotyka. Informacyjnie, bez ustalenia.

## USTALENIA
1. rust-port/engine/tests/r3d_sejw_stan_3d.rs:1146-1176 (oraz WYJATKI_OSTATNI_BIT od linii 92): test przypina starą lukę „port gubi ostatni bit” i po włączeniu `float_roundtrip` jest czerwony. Poprawka: oczekiwać dokładnego powrotu HP (równe bity, pusta lista wyjątków) z linią webu (main.ts:37237, save.ts:682), zmienić nazwę i komentarz testu, usunąć martwą listę, jeśli nic jej nie używa. Bez `#[ignore]`. Potem pełny `cargo test` engine na commicie kandydata i wynik w raporcie.
2. rust-port/engine/tests/p6_ekonomia_tury.rs:299-305: komentarz mówi, że `serde_json` działa bez `float_roundtrip`, a to już nieprawda. Tolerancja 1e-9 jest zbędna, a `approx` traktuje brak klucza jak 0.0, więc może ukryć pole zgubione w zapisie. Poprawka: `assert_eq!(restored.state(), continued.state())` i usunąć komentarz.
3. rust-port/engine/src/domain/turn_economy_session.rs:127-137, :261-405: brak kroku webu `applyLiveSafeRationForCity` dla miast gracza, którym zmieniła się ludność (main.ts:39954, :39960, funkcja :21803). Generator gen-ekonomia.mjs też go pomija, a K6 go nie wymienia. Poprawka: zrobić jak web (port i generator) albo co najmniej wpisać jako lukę z plikiem i linią. Wpływu na liczby nie zmierzyłem.
4. 30-operator-r6.md §K6: lista luk nie zawiera akumulacji kultury miasta ani konwersji i nacisku religii (main.ts:39263-39303 i dalej). `PlayableCity.culture` (playable.rs:758) nie rośnie w turze, choć port liczy z niego zasięg granic. Brakuje też buntu i migracji ludności w pętli miasta oraz budowy cudów na mapie z puli Pracy (main.ts:39991). Poprawka: dopisać wiersze K6 z plikiem i linią.

## BLOKADY
Brak blokad środowiskowych.

## RUNDY
6/10.

## NASTĘPNY KROK
Obrona: ustalenia 1-4, potem pełne bramki na nowym commicie i Final Control.

## DEPLOY/PUSH: NIE WYKONANO
