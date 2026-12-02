# #422 r3 · Zdalny odczyt natywnego Z1 — 2 grudnia 2026

**Z1 PASS na zamrożonym kandydacie `045f50afbc6c5c2653392d3acac340f864d161f3`.** [GitHub Actions 46946936220](https://github.com/maciejsieracki/The-Game/actions/runs/46946936220) zakończył sukcesem job native na Windows z Rust 1.97.0. SHA wykonania `634927c130cff6633e0d50ed07dd2b4608792e6c`. Git i metryka z tego wykonania potwierdzają te same drzewa `src-tauri` (`a87e5a663ae7ff91c8fc85d8030dd4a6bf4b50d6`) oraz `rust-port/engine` (`f6b160c45314b8e612959ad2deff597e0529570c`); również drzewo `rust-port/view-model` (`e9ec65fec95fb8ff3a6e702b943f56d774744fdd`) jest takie samo na obu SHA.

Odczytany ślad zawiera 23 odpowiedzi z natywnego procesu Tauri (PID 6452). Każda odpowiedź `POST http://ipc.localhost/engine_command` ma HTTP 200, zgodny identyfikator żądania i brak błędu. Workflow obsługiwał elementy interfejsu w WebView2 i wczytał zapis utworzony przez produkcyjny serializer.

| IPC | Odczyt |
|---|---|
| `desktop-1`–`desktop-3` | Wczytanie, wybór oddziału i start ręcznego szturmu. Dowódca dostępny, sesja oczekuje rozkazów. |
| `desktop-4`–`desktop-5` | Kolejkowanie `attack_move` dla battleId 3 na (40, 65) i uruchomienie kolejki. |
| `desktop-21` | Szesnasty krok bitwy. Oddział 7004 przeszedł z (14, 78) na (15, 75), `acted=true`, `busy=false`, kolejka nieaktywna, `refreshCount=1`. |
| `desktop-22`–`desktop-23` | Zakończenie szturmu przez polecenie pominięcia pozostałej bitwy, następnie zastosowanie wyniku. Stan sesji `finished → applied`. |

[Archiwum dowodu](evidence/z1-native-tauri-46946936220.zip) jest bajtowo zgodne z [artefaktem Actions 15643233821](https://github.com/maciejsieracki/The-Game/actions/runs/46946936220/artifacts/15643233821). SHA-256 ZIP `d47a4cf2b687468194d8328f57ca23748f76d260bff739dadd40157bd036f339`. Archiwum zawiera ślad IPC, zrzut po wykonaniu ruchu, identyfikatory źródeł i tymczasowy diff lockfile. Runner dopasował lockfile na potrzeby diagnostycznego buildu bez instalatora. SHA-256 fixture `8fc4dd9b0ada854c2c0ce779036079dc9a3978e020b3d5910be866bea621c8f4`, binarki `7b89bf58b65e5be1fbe1b2b7aca5cdd9f3695c524779350db6dc214bef51cf18`.

**Bramka i następny krok.** Z1 zamyka techniczną blokadę natywnego okna dla tej rewizji. Ostatni zapisany Final Control #422 r3 pozostaje 8/11 BLOCK/INFRA, GAME PASS (`b3d66a0a`), a pełna bramka silnika `045f50af` ma 4 442 PASS, 0 FAIL, 1 pominięty. Po potwierdzeniu slotu przekazać Z1 do niezależnego rozstrzygnięcia i odświeżyć kandydata na aktualnej podstawie Rust. W9 B r1 ma zarejestrowany slot 3D i wspólne pliki `bridge.rs`, `siege_battle_apply.rs` oraz `p6_k5loop_wiring_b.rs`. Zweryfikować pełną bramkę i powtórzyć Z1 po złożeniu aktualnego drzewa. Integracja z `main` i wydanie pozostają otwarte.
