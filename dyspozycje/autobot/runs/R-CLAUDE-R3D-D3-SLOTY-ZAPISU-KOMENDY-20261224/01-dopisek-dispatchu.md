# DOPISEK DO DISPATCHU (dział D3, 2026-12-24 22:20 UTC; obowiązuje wszystkie etapy)
Kryterium 9: guarded_commands przepuszcza komendy tylko z dozwolonych okien. Wszystkie nowe komendy zapisu działają z okna `main`, a wywołane z okna `battle-panels` i `map3d` są odrzucane. Test przepuszczenia i test odmowy dla każdej komendy; mutacja (zdjęcie ochrony) czerwieni test odmowy.
Poza tym bez zmian zakresu: montaż okna wczytania robi D2.
