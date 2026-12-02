# #422 / #417B · Obrona Operatora r2/5

```text
STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
GOAL: Produkcyjny ręczny szturm od UI Tauri przez sesję do SiegeLoop.
ZMIANY/COMMIT: 8f768a39c3ea9fb62fd48ab75909a802b216f3db, 6d951b7047a2117b94cff4859bae7c661fa69a28
TESTY: fmt i Clippy EXIT 0, wiring B 17/17, dwa testy pinu EXIT 0, DOM czerwony/zielony/mutant
BLOKADY: Z1 natywne okno Tauri, AF_UNIX EPERM
RUNDY: 2/5
NASTĘPNY KROK: niezależny Final Control i wykonanie Z1 na działającym runnerze GUI
DEPLOY/PUSH: NIE WYKONANO
```

Odpowiedź na Evaluatora `f480ee22aecf7d656a35d10ba3bc889e89058a7d`, w tym próbę Z5 `5d8780e2`, po dodatku `176ca0b5873dac0a477474a01078c98b8be0d364`. Kandydat Obrony `6d951b7047a2117b94cff4859bae7c661fa69a28` ma drzewo `61ca2925c823c0273b45b73d8f8ff8f327e5f686`, engine `f6b160c45314b8e612959ad2deff597e0529570c` i frontend `acee5bf3a596206ac639d8e175343f7860697a2d`.

## Z1 · okno Tauri

Zarzut podtrzymany jako INFRA. Ponowiony `socket(AF_UNIX, SOCK_STREAM)` dał `EPERM` i EXIT 1. SHA-256 `192f1f24c9ed3356aaee5a18f0aed62e536f75b4e7dfce6950464089cd9cba40`. Produkcyjny klient i silnik wykonały ścieżkę pomiarową z transportem stdio. Dowód działa przed granicą natywnego okna. Z3 pozostaje odrębnym długiem producenta zwykłego stanu gry. Sondy Z5 korzystają z rzeczywistego `LoadGame`.

## Z5 · aktywne oblężenie po ustaniu wojny

Zarzut przyjęty i poprawiony. `canOfferSiege` sprawdza istniejącą relację `wojna` między właścicielami przed rozstrzygnięciem kotwicy aktywnego oblężenia i przed sąsiadującym startem. Silnik nadal ocenia rzeczywistą komendę. `7002` z ruchem 0 zachowuje poprawny start przy wojnie. Wariant sąsiadujący z pominiętym `oblegane` przeszedł start, formularz, cztery kroki ręcznej kolejki i `refresh=1`.

Sonda wzięła autentyczny `SaveGame` mostu i usunęła z zapisu wyłącznie relację `1_101`. `LoadGame` zachował istniejące `oblegane`, wskazujące miasto 900. Przed poprawką kliknięcie aktywnej akcji skierowało do mostu start i zwróciło `not_at_war`. Po poprawce kontrolka jest ukryta i wyłączona, a kliknięcie nie wywołuje komendy. Wymuszona komenda nadal zwraca `not_at_war`. Mutant przepuszczający aktywne `oblegane` mimo braku wojny ponownie ujawnił akcję.

| Sonda DOM przez rzeczywisty most | Wynik | SHA-256 |
| --- | --- | --- |
| `z5-before.log` | EXIT 1, akcja dostępna bez wojny | `e8eaf138598fba34d38465715abaacf774883e06e7eddfc5a3df78ab2ff96f64` |
| `z5-after.log` | EXIT 0, akcja ukryta, `not_at_war` po wymuszeniu | `abf15575621cafe6bf9936b35c3865006e80189711a652e77dc8c6c617160d15` |
| `z5-mutant.log` | EXIT 1, ominięcie warunku wojny dla `oblegane` | `a7d7ec3611473094ac139c30d66c22e75f0d01699fe5957b4d8700799f03220f` |
| `z5-valid-active.log` | EXIT 0, 7002 ruch 0 przyjęta, 7001 odrzucona | `f8e21743f4d196ba0f7b117863040a2f2a994a4a2813456f9574d96dd56467b1` |
| `z5-valid-adjacent.log` | EXIT 0, start sąsiadujący i cztery kroki | `f3a8d8f3bdc13278a0e4f081f05fd12994b76d12d5a8899ad716145b4fe36031` |

## Z6 · bezpieczny marsz z pola otoczonego przez swoich

Zarzut przyjęty i poprawiony. Nowy test `reczny_szturm_przez_most_odmawia_marszu_z_otoczonego_pola` startuje przez rzeczywisty `EngineBridge` z trzema wojownikami, dwoma łucznikami i gotowym taranem. Po zwykłym deploy `7002` stoi na `(14,77)`. Odczyt klatki i siatki potwierdza, że cztery sąsiednie pola są równinne i zajęte przez żywe oddziały strony atakującej. Żywy łucznik `8001` na murze ma amunicję i jego pozycja jest celem `AttackMove`. W sondzie wejścia cztery zajęte pola to `(14,76)`, `(15,77)`, `(14,78)` i `(13,77)`, a cel strzelca to `(40,65)`. Surowy pomiar ma SHA-256 `d3e24e6c20e87df7835ffbaaecb3faa5224bef129e8add2bcbf7a693e25bc7ab`.

Po `submit` kolejka zawiera `7002`. `execute_queued` oraz kolejny `StepSiegeBattle` potwierdzają pozycję `(14,77)`, zero akcji `Move`, `acted=true`, niedostępność kolejnego rozkazu dla oddziału, pustą i zakończoną kolejkę, brak `busy` oraz dokładnie jedno odświeżenie. Dodatnia kontrola używa tego samego mostu i tego samego `AttackMove` dla `7001` z wolnym pierwszym krokiem. Zwraca `Move`, `busy` i wykonawcę kolejki. Dotychczasowy test udanego marszu i odtworzenia bez cache zawiera bezpośrednio swoją właściwą kolejkę z jednym odświeżeniem.

## Bramki i tożsamość

Pełna bramka Operatora na `ab83fd268047f38087cf71b8c70548c129632f7b` dała 563 zestawy, 4441 PASS, 0 FAIL, 1 ignored i EXIT 0. SHA-256 `947f556eb3d54c31fe1b2baeb6244b73d488a819c1cefba53604e37273105fde`. Odczyt `git rev-parse` na kodzie Operatora i Obrony daje ten sam produkcyjny `rust-port/engine/src` `261c59adc9c8f2ced28efcd2d1d8630032cf5c7a`. Kod Obrony zmienia jeden test Rust i skonfigurowany JS. Pełny przebieg zmienionego zestawu daje 17 PASS. Z2 dodatkowo powtórzono na identycznej binarce pinu. `node --check`, `git diff --check` i kontrola zakresu `gra/`, workflow wydań, `tauri.conf.json` i locka Tauri przeszły.

| Bramka Obrony na `6d951b70` | Wynik | SHA-256 |
| --- | --- | --- |
| `cargo fmt --all -- --check` | EXIT 0 | `ac741b12c9315474c6cbec31e2febfa919d712e224600a8bbb07456152fe0f64` |
| `cargo clippy --all-targets -- -D warnings` | EXIT 0 | `398cfb597923e4a5d248ab759caed8682d8e37e370f9ba359056da389a39d04b` |
| `cargo test --test p6_k5loop_wiring_b` | EXIT 0, 17/17 | `77f5f64de0bd2fe5336f1a9d12650afd5f056b12c447a3aa955d73ac16b9ddb6` |
| Dwa testy Z2 z gotowej binarki pinu | EXIT 0, rozstawienie i pełny szturm | `a67e1039be7d0f86b1bde898b0bf6b60bc0fefe3580b995f6064e19572b82290` |

Binarka `target-422/debug/deps/p6_k5loop_wiring_b-ff902804074de996` ma SHA-256 `b50680e6e4e6f90bac3e218b5600c05e4fc0a47d4ecae3b0d009d71cbe27ee2a`. Binarka pinu `p6_k5loop_wiring_a_pin-593c1792d7bdb30b` zachowuje SHA-256 `58bf3e6373a3b3b6930cff240ef55c2bc26a2b337625ef1cf1b270f9706a3fcf`.
