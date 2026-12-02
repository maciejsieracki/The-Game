# Final Control r1 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: REJECT
DOMAIN: INFRA/RUST
KANDYDAT: 662cd135b69930129f119686b4d4361b603af165
RUNDY: 1/5

## Zarzuty materialne

1. Windows checkout konwertuje również tekstowe SVG/CSS/JSON. Walidator
   porównuje surowy rozmiar i SHA, więc po naprawie parsera kolejne asercje
   nadal byłyby czerwone. Przykładowe rozmiary po LF→CRLF: SVG 550→551,
   CSS 608→627, JSON 1577→1623.
2. Pełny zakres `e383..662` zawierał raporty 09–11 poprzedniego tematu,
   których literalnie nie dopuszczał nowy dispatch.

Wymagana poprawka: wyłączyć `core.autocrlf` dla checkoutu Windows oraz
zbudować nowe drzewo od `e383b8da...` bez raportów 09–11.

BLOKADY: konwersja assetów i trzy ścieżki poza allowlistą
NASTĘPNY KROK: Operator r2 z minimalną konfiguracją checkoutu i czystym drzewem
