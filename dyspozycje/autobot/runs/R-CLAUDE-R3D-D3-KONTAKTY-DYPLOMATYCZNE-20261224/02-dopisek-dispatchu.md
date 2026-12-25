# DOPISEK DO DISPATCHU (dział D3, 2026-12-25 01:05 UTC; obowiązuje od Evaluatora r1)
Trzy blokady z 10-operator-r1.md pochodzą z bazy (podgląd D6-52) i nie blokują tematu:
1. KOD-EN: 99 trafień na liniach commitów D6. Liczą się tylko linie commitów tematu (po b400d2e06): 0 trafień wymagane.
2. cargo +1.88.0 check: E0716 w engine/tests/p6_forced_war_g2.rs:151, takie samo na b400d2e06. Zgłoszone D6. Temat ma nie dodać własnego błędu MSRV: sprawdź `cargo +1.88.0 check --locked` bez --all-targets oraz własne pliki testów.
3. Konflikty z wip tylko w tests/suites: generator po scaleniu z wersją D6-52 po Final Control.
Dołączenie tej wersji i powtórzenie bramek to krok przed publikacją, nie kryterium tej rundy.
