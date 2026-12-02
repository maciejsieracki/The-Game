# #420 Rust — final control r1

## Werdykt

**PASS rozpoznania (kontrola końcowa); nie jest to PASS kodu.**

Na bazie `98136c80b643fb256f6fa012386961586722b147` potwierdzam, że luka #420 jest wąskim **brakiem testu RenderClient/bridge**: konkretny `Shot`/`Melee` ma stempel rozpoczęcia na starej siatce, następuje zmiana prędkości, a późniejszy callback obrażeń raportuje nowy czas. Nie potwierdzono błędu produkcyjnego ani legalnej sesji, w której stempel startu pierwszy raz trafia do `BattlePlayback` dopiero po zmianie siatki. Pomiar EngineBridge (`ff8a2ddb778139de28f2b0326ebf7ac728d0b3e7`) jest świadectwem pomocniczym, nie wynikiem z drzewa #420.

## Kontrola granic

- `begin_shot` zapisuje `land_at` z chwili odpalenia; `complete_shot` w profilu pinowym wykonuje skutki w `call_now`. `RenderClient::feed` dopiero po przyjęciu odpowiedzi do kolejki odtwarza ją do `vNow`; `SetSpeed` zmienia `frame_ms` przed następnym krokiem. To uzasadnia gap testowy, nie zgłoszenie awarii.
- `FloatLabel::sample` jest już sprawdzany w `renderer/tests/battle3d_dynamics.rs:1494–1530`. Fixture ma etykiety `duration=2000`; próbka `1999.75` jest żywa (opacity `0.00024998437500012294`), a `2000` usuwa etykietę. Nie ma tu dodatkowej luki #420.
- #424 (wybór hit/miss i wektory producenta) oraz natywna powłoka/projekcja DOM są odrębne od tego węzła Rust. Brak `Damage` nie jest dowodem pudła i nie uzasadnia nowego pola w #420.

## Najwęższy krok Part A (Rust)

Dodać jeden test rzeczywistego strumienia `RenderClient`: skonsumować konkretny `Shot` na starej siatce, wykonać `SetSpeed` w locie, następnie podać callback `Damage` z `t0=call_now` na nowej klatce. Asercje: brak `PlaybackError`, start nie jest ponownie walidowany na nowej siatce, a `Damage.t0` i zegar etykiety pozostają czasem callbacku. Jeśli test wykaże legalnie odroczone wydanie startu po zmianie, dopiero wtedy rozstrzygnąć kontrakt pochodzenia siatki.

Kontrola była read-only: nie uruchamiano Cargo, nie zmieniano gałęzi ani plików produktu. Dysk był poniżej progu pełnej bramki renderera; pełna kompilacja nie miała uprawnienia w tej kontroli.
