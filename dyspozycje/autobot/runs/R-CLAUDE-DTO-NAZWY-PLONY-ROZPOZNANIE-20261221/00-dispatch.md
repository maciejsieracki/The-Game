# 00-dispatch — R-CLAUDE-DTO-NAZWY-PLONY-ROZPOZNANIE-20261221 (rozpoznanie tylko do odczytu, SONNET)

GOAL: przygotować plan A/B dla dwóch braków engine zgłoszonych przez MAPA-KLIK-B / SESJA-AI-B2 (zadania Q63, Q64):
(1) PM-DISPLAYNAME — front pokazuje „Miasto-państwo <id>”; jak web (pin 07d2fbd72, gra/src/**) nadaje nazwy miastom-państwom i AI
(źródło danych, losowanie/kolejność, RNG), gdzie w porcie (rust-port/engine) brakuje pola w DTO/stanie.
(2) TILE-YIELD-DTO — plony kafla, „Moc pola” i nazwa miasta w CityViewDto/panelu kafla: formuły w webie (plik:linia pinu), co już istnieje w porcie
(funkcje plonów), czego brakuje w DTO/bridge.
Dla każdego: lista plików portu do zmiany, kolizje z trwającym SESJA-AI-C-A (playable.rs, first_city.rs, save_load.rs), proponowany podział A (engine) / B (front),
kryteria testów (wektory z weba?). Bez zmian w repo, bez pushu, PR, merge, deploy. Raport do runDir.
