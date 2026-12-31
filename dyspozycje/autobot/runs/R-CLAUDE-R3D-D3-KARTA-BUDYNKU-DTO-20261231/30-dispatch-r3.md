# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — runda 3

Kroki (a) i (b) z rundy 2 są zrobione (raport 14-operator-r2.md, commity 57fde8a59b, dc7a2cdf7a, 7ceb1b20dd) — nie przepisuj ich.

Rozstrzygnięcia działu (inżynierskie, bez wpływu na rozgrywkę):
1. Front: wariant prefetch. Przy otwarciu i odświeżeniu panelu miasta (controller/cityPanelMount.ts) pobierz get_building_card_rules dla budynków panelu do cache; dostawca w entityCardRules.ts czyta cache synchronicznie. Brak wartości w cache = jawny stan karty, nigdy liczby z mocka; unieważnij cache po zmianie stanu (tura, inne miasto, nowa gra, wczytanie). Mock znika ze ścieżki produkcyjnej. Uaktualnij tools/repin-r4-exclusions.json, jeśli weryfikator tego wymaga (z uzasadnieniem).
2. Kryterium 4: wpis w rust-port/engine/tests/bridge_contract.rs wystarcza; nie zmieniaj modelu bridge_contract.cjs.
3. civBonusy: sprawdź w webie (07d2fbd72), skąd K05B je bierze; jeśli stan sesji niesie cywilizację właściciela, a silnik ma markery (civ_matrix), dodaj je do zapytania z wektorem z weba; jeśli nie, zostaw nazwaną lukę i opisz czego brakuje.

Kryteria i bramki jak w 00-dispatch.md; test frontu dowodzi, że panel pokazuje liczby z odpowiedzi mostu, a mutacja podłączenia go czerwieni (cofnięta z kopii). Zakres nie jest powodem do BLOCK. CARGO_TARGET_DIR poza worktree. Zakaz pkill/killall po wzorcu. Nie integruj, nie deployuj, nie pushuj.
