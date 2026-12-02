# #420 · Zmiana prędkości między wystrzałem a trafieniem

Rzeczywisty most silnika z kandydata #422 r3 `b3d66a0a17a58647e28598b0a103e989e1fbdae0`, drzewo engine `f6b160c45314b8e612959ad2deff597e0529570c`. Binarka `422-r2/current-bridge`, SHA-256 `f39710e93e7b5d67495eca5527308bf22de62a5082b798419a483282ac971458`, scenariusz `adjacent`, kontrakt mostu 1. Świadek wskazuje osiągalny przypadek dla testu konsumenta. Wymaga odtworzenia na bazie części A po stronie klienta Rust.

| Krok | Odczyt |
|---|---|
| `StartSiegeStorm`, miasto 900, jednostka 7001 | Legalny start z sąsiedztwa. |
| W pętli `Continue` przy `awaitingOrders`, w innych przypadkach `StepSiegeBattle(wall_ms=64)` | Indeks obiegu 2097 w ramce `vNow=134192`: `Shot`, strzelec 4294967296, cel 0, `t0=134160`, `landAt=134544`. Odstęp wynosi 384 ms przy klatce 16 ms. |
| `SetSiegeBattleSpeed(idx=5, clamp=false)` | 32×, pusta lista akcji i brak ramki. |
| `StepSiegeBattle(wall_ms=16)` po zmianie | Ramka `vNow=134704`, `Damage` celu 0, `dmg=2`, `t0=134704`. |

Znacznik w `Shot` należy do już odebranej akcji wystrzału. Obrażenia mają znacznik klatki po zmianie prędkości, o 160 ms późniejszy od `landAt`. Próba mierzy strumień akcji mostu. W części A sprawdzić konsumpcję tej sekwencji przez klienta i stan etykiety, korzystając z istniejących testów samej animacji etykiet. Wynik nie rozstrzyga natywnej integracji renderera.
