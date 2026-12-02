# Evaluator A r1/5

Commit oceniany: `d3db9be93a5c2d3ae4b8d2459a1b3b018e074d8e` (HEAD potwierdzony; worktree czysty).

## Zarzuty

Pusta lista — brak konkretnego zarzutu.

## Dowód niezależny

- Gotowa binarka uruchomiona 3 razy dla `fq_speed_bridge_strzal_w_locie_i_callback_obrazen`: 1 passed za każdym razem, identyczne `Shot.t0=135360`, `Shot.land_at=135744`, `Damage.t0=135760`, `target=0`, `damage=2`; brak błędu playbacku.
- Przypadki sąsiednie uruchomione z tej samej binarki: `fq_speed_bridge_klatka_tylko_z_przyjetej_odpowiedzi`, `fq_speed_bridge_zmiana_w_trakcie_cycle_i_panel`, `naruszenie_kolejnosci_odrzucone_przed_scena`, `fq_speed_bridge_e2e_klatka_playbacku_po_zmianie` — każdy 1 passed.
- Odczyt asercji i raportu potwierdza kontrolę licznika odpowiedzi/akcji/ramek/zegara przy SetSpeed, żywego celu, braku konkurencji w odpowiedzi callbacku, rozdzielenia `Shot.land_at` od `Damage.t0`, etykiety z zegara klienta oraz zakresu wyłącznie test/raport.

Logi niezależne: `420-evaluator/adjacent-a-r1.log`, `420-evaluator/repeat-a-r1.log`.
