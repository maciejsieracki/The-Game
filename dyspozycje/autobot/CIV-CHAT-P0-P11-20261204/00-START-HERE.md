# Start: CIV-0 i cztery kolejki Rust/Tauri

**Stan obowiązujący od 5 grudnia 2026.** Najpierw otwórz [kanoniczny profil AutoBota dla Rust/Tauri](https://github.com/maciejsieracki/The-Game/blob/rust-port/parity-v2/docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md), potem [instrukcję dla czatów](05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md). Obowiązuje nowsza dyspozycja CIV-0 wraz z exact SHA i allowlistą.

CIV-0 koordynuje i samodzielnie integruje po bramkach. CIV-1…CIV-4 prowadzą oddzielne kolejki, a ich rzeczywiści subagenci wykonują etapy. Każdy czat ma zapas co najmniej 20 przyszłych kart, a projekt ma łącznie najwyżej cztery aktywne karty. Obowiązuje heartbeat co 15 minut, jeden slot Cargo i jeden slot 3D.

Dyspozycje i raporty idą bezpośrednio w czatach. GitHub jest miejscem kodu, weryfikowalnych dowodów i trwałej dokumentacji. Pliki agents/ oraz handoffy pozostają historią i odczytowym kontekstem; nie każ użytkownikowi przekazywać raportów między czatami. Zmiany produktowe wchodzą tylko do rust-port/parity-v2 po wymaganych testach i dwóch niezależnych kontrolach. Potwierdź zdalny wynik, zanim odhaczysz kartę lub zlecisz sprzątanie.

[Plan podziału](01-PLAN-P0-P11-DISTRIBUTION.md) i pliki 02–04 są snapshotami, nie bieżącym stanem Git ani zezwoleniem na pracę. Aktualny stan wyznaczają raport dowodowy i zdalne SHA.
