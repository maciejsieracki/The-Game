# Obrona, runda 1: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224

STATUS: PASS
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224
GOAL: zmierzone porównanie b) osobnego przezroczystego okna HTML nad oknem 3D i c) paneli rysowanych przez wgpu oraz jedna rekomendacja.

## Wynik

Wszystkie trzy zarzuty są trafne i poprawione. Szacunek b) rośnie z 5 do 6 tematów, c) zostaje przy 8. Rekomendacja b) się nie zmienia, ale przewaga w pracy jest mniejsza: rozstrzyga działanie w pomiarach i gotowe elementy HTML.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — karta była w c) (element 10), a w b) jej brakowało. Dopisana do b) jako szósty temat: `tabela-elementy-c.md:69` („**6**: … karta oddziału pod kursorem”), z uzasadnieniem kosztu w wierszu 71. Liczba zmieniona też w `tabela-porownanie.md:13` i `:24` oraz `10-operator-r1.md:10`. Dopisana też jedyna różnica zakresu: rozmycie tła liczy tylko c) (`tabela-elementy-c.md:73`).
2. PRZYJMUJĘ — sprawdzone w pinie `07d2fbd72`. Karta ma osobny wiersz z elementami (`tabela-elementy-c.md:19`; źródło `battleScene.ts:12035-12125`). „Szturm przez wyłom omija bonus muru.” dopisane w `tabela-elementy-c.md:10` (źródło `siegeHud1E.ts:157`).
3. PRZYJMUJĘ — w tao 0.35.3 wiersz 721 należy do opisu `outer_position` (funkcja w 723), a 736 brzmi „**Android / Linux(Wayland):** Unsupported.” i opisuje `set_outer_position` (funkcja w 738). Zamienione w `tabela-porownanie.md:11` i `10-operator-r1.md:120`.

ZMIANY/COMMIT: `tabela-elementy-c.md`, `tabela-porownanie.md`, `10-operator-r1.md`, ten raport i niezatwierdzony dotąd raport Evaluatora `11-evaluator-r1.md` (bez zmian treści). SHA w odpowiedzi Obrony. Źródła próby, wyniki i zrzuty bez zmian.
TESTY: `git diff --check` bez uwag; zmiany tylko w katalogu runu; w tabelach i raporcie Operatora nie ma już „5 tematów”, „5 zamiast 8” ani `window.rs:721` (grep). Próby `powtorz.sh` nie powtarzano, bo jej źródła się nie zmieniły. Bramki gpu3d i frontu pominięte zgodnie z dispatchem.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
