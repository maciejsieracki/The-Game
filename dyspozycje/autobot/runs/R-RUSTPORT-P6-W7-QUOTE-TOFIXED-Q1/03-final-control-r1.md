# Final Control r1/5 · W7 dokładne `toFixed(1)` przy wycenie pokoju

**PASS · 0 NAPRAW.** Werdykt obejmuje dispatch `4ec5de9c16eac3c3137db8376b8388c955ba2c10` i dokładny kandydat `7b550a144359bea98a69a5fcae0bf1911c7dbda8`. Po raporcie Operatora `50aaf1a047ea45be129c74446394e2806dbeb4e3` Evaluator zamknął ocenę 55/55 na `6258c6795819e6822aa381e3df0d0072f8a3c2a4`. Lista zarzutów była pusta. Obrona została pominięta.

## Drzewo, zakres i granica werdyktu

- Baza Rust `98136c80b643fb256f6fa012386961586722b147`. Zdalny kandydat i lokalny commit Operatora `845cd99a2bb89a0156aaff5901b3b8be8d1d5aa5` mają identyczne drzewo główne `37915f8b7517b1541f986389f146929b4e17ce4a` oraz drzewo engine `2a8dbe80c165399e5abe7c90e02739c84eb9bb62`. Od kandydata do oceny doszło 16 plików wyłącznie w katalogu raportów rundy. `git diff --check` bazy względem kandydata przeszedł.
- Diff kandydata zmienia dokładnie cztery ścieżki z allowlisty. Jedyna produkcyjna zmiana w `diplomacy_war_weariness_tick.rs::web_rel_mod_pct` zastępuje skalowanie i `floor` przez istniejące `js_to_fixed(clamped, 1)` i konwersję wyniku na liczbę. Pozostałe trzy ścieżki to `p6_dyplo_multiwar2_balance.rs` oraz `gen-quote-to-fixed.mjs` i `quote-to-fixed.json` w katalogu danych tego testu. Oba ograniczenia `[-100,100]` i `[-90,90]` pozostają w tej samej kolejności. Diff obejmuje wyłącznie engine Rust. Historyczna fixtura `balance.json` zawiera nadal 3276 wektorów i ma SHA-256 `e221b2a6d1003ea2764db4d66f75b30599c4326cc7bc7b42d8a4d022ac5641c9`.
- Werdykt dotyczy konwersji `Number(clamped.toFixed(1))`. Pełna zgodność kolejności operacji IEEE w obustronnym bilansie, produkcyjni dostawcy wyceny i środków, wykonanie płatności, decyzja AI oraz faza tury pozostają osobnym zakresem. Niezależna sonda wykazała, że algebraicznie równoważne ścieżki ogólnego bilansu potrafią dać różne bity `f64` poza badanym całkowitym brzegiem.

## Dowód pinu i aktywna próba

Odtworzyłem Node-em źródła z pinu WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Ponownie wygenerowana fixtura jest bajtowo identyczna z kandydatem, SHA-256 `75422bce5b01cb4289d0d5941f024e4d947e41f501cd1050b85a7d8cbbf70b8a`. Niezależna sonda pinu potwierdziła sumę `10 + 0.15 = 10.15`, modyfikator `-89.8` i efektywną bazę `51` dla pokoju o bazie `500`. Gotowy test Rust sprawdził oba bilanse dla tych samych wejść.

| Pokrycie PW | Bilans odbiorcy | Bilans płatnika | Decyzja przypiętego modelu |
| ---: | ---: | ---: | --- |
| 449 | 898 | 0 | akceptacja |
| 450 | 899 | −1 | odrzucenie |

Stare przybliżenie daje `-89.9`, bazę efektywną `50` oraz przy 450 PW bilanse `900 / 0` z akceptacją. W aktywnym teście Rust przeszły oba znaki zera, przypadki obu ograniczeń oraz zachowanie NaN. Niezależna sonda Node potwierdziła odrzucenie z NaN, wpływ relacji pary i limit przy polach obu umów. Dla pary z sumą 29 przypięty pokój ma bazę 500 i skuteczną wartość 145, a rozejm ma bazę 200 i skuteczną wartość 58. Przypięte terminy rozejmu 5 i 15 nie zmieniają jego bazy.

Z katalogu engine samodzielnie uruchomiłem 12 strategicznych prób bezpośrednio na 11 gotowych binariach z pełnej bramki. Wynik to 67 PASS, w tym 66 różnych testów i jedno powtórzenie, 0 FAIL. Zakres obejmował 6/6 testów wyceny, tick wyczerpania wojną, zgodność JS, stare i aktywne ścieżki W7 i AI oraz osobny zestaw, na którego linkowaniu wcześniejsza próba zgłosiła ENOSPC. SHA-256 binarnego zestawu wyceny `f55b54cdb5aeeb68158e756eb9a7498099af721d5932b70c3af68e7e348b46c1`.

## Pełna bramka i ślad integracji

Sprawdziłem opublikowany manifest i 12 artefaktów Operatora w obiektach Git oraz 18 lokalnych sum kontrolnych. Pełny przebieg single-job na dokładnym engine zakończył się EXIT 0. Z 563 grup podsumowań odczytałem 4438 PASS, 0 FAIL, 0 odfiltrowanych i 1 istniejący ignorowany generator `e2e::dump_tick1_econ_for_web_generator`. Samotest kierunków Node przeszedł w pełnej bramce. Fmt i Clippy wszystkich targetów z `-D warnings` mają EXIT 0. Zapisany czerwony test i niezależna w przebiegu Operatora mutacja przywrócenia poprzedniego obliczenia mają EXIT 101 z tą samą różnicą `-89.9 / -89.8`, a test po zmianie ma EXIT 0. Operator odnotował przerwaną próbę i ENOSPC oraz pełne wznowienie na tym samym kandydacie. W Final Control użyłem gotowych binariów i odczytu pełnej bramki oraz wykonałem sondę pinu bez Cargo.

| Dowód | SHA-256 |
| --- | --- |
| Pełny log Operatora | `62b37d2c78a6376c67de0b8971ea2f907c7e22238a87f059f522cb289ed62a5d` |
| `prebuilt.log` | `1bb457b894ee5c99c607859df06e086072b6b0fa0682d6a971da1f2c55e6c753` |
| `gate-and-scope.log` | `73f20144b8f4e58c0037a2d47af74dfa57aeb8deaed572cc46ab3a275e8ba594` |
| `independent-pin.jsonl` | `715e9be4d8b4aac3753edf347e4b80e4b736a25709b789d992d7ddb71e297129` |

Odczyt `ls-remote` wykazał `rust-port/parity-v2` na bazie `98136c80b643fb256f6fa012386961586722b147` i `codex/rust-w7-quote-rounding-wip` na commicie Evaluatora. Przed integracją Orkiestrator ponownie odczytuje zdalne refy, sprawdza aktualność bazy oraz zgodność drzewa engine i ograniczenie późniejszych commitów do dokumentacji rundy. Po integracji wymagany jest zdalny odczyt nowego SHA `rust-port/parity-v2` i sprawdzenie drzewa. Przy zmianie bazy bramka ma dotyczyć rzeczywistego nowego kandydata. Final Control nie publikował plików ani nie zmieniał repozytorium.
