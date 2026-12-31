# DISPATCH RUNDA 2/10 — R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231
WYZWALACZ: runda 1 skończyła się BLOCK bez zmian w kodzie („zakres nie mieści się w rundzie”). To nie jest blokada techniczna.

## ZADANIE
Wykonaj kroki 2-4 z 00-dispatch.md w całości, według mapy z 10-operator-r1.md. Masz na to tyle narzędzi i czasu, ile potrzeba: „za duży zakres” nie jest powodem BLOCK. BLOCK tylko przy konkretnej przeszkodzie (komenda i komunikat błędu w raporcie).
Kolejność, commit po każdym kroku: (a) moduł widoku w silniku + wektory z weba; (b) komenda mostu i powłoki + oba testy kontraktu; (c) front i usunięcie mocka ze ścieżki produkcyjnej; (d) bramki.
Styk z D3-38 (rozstrzygnięty): katalog statyczny nie jest na wip i go nie scalasz. Przejrzyj `git show a2b1ee7a68:rust-port/engine/src/domain/static_catalog_view.rs` i nie powielaj pól, które katalog już niesie (stałe z danych); Twoje zapytanie daje wartości zależne od stanu i reguł (civ, tempo, trudność, poziom). Pola pominięte z tego powodu wymień.
Pole, którego silnik nie liczy (np. utrzymanie surowcowe): jeśli to czyste przeliczenie danych jak w webie, policz w module widoku z wektorem; jeśli wymaga nowej reguły gry, nazwij lukę (kandydat D6) i nie zeruj po cichu.
Kryteria, allowlista, bramki i reguły jak w 00-dispatch.md.
