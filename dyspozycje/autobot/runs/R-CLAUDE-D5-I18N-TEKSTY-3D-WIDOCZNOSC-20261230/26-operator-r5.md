STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Naprawa ustaleń Final Control z rundy 4 (pkt 1 i 4) oraz pozostawienie pkt 2 i 3 jako DO DECYZJI CZŁOWIEKA. Wpisy WIDOCZNE / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ bez zmian poza poprawionym odnośnikiem.

ZMIANY/COMMIT: allowlista runu. Zmienione pliki:
- WERDYKTY-R2.md, linia 675 (wiersz 658): `engine/src/domain/playable.rs:3976` -> `engine/src/domain/playable.rs:3997`.
- CZESC-D6.md, linia 371 (wiersz 658): ten sam przypis `3976` -> `3997`.
Wiersz 655 (`To ulepszenie niedostepne dla twojej cywilizacji`, prawidłowo pod 3976) pozostaje bez zmian. Brak zmian w kodzie, gra/ i w SPIS.md. Commit: patrz pole `commit` w wyniku (SHA końcowego commita na gałęzi claude-wip/d5-widocznosc). Nie dodano niezacommitowanego pliku 19-evaluator-r3.md ani __pycache__.

Pkt 1 (naprawa 658): potwierdzone w rust-port/engine/src/domain/playable.rs: linia 3976 zawiera literał `To ulepszenie niedostepne dla twojej cywilizacji`, linia 3997 zawiera `ulepszenie niedostepne na tym terenie`. Poprawka obejmuje wyłącznie wiersz 658. Obrona r4 „po poprawce 0” była błędna dla wiersza 658 przed poprawką; po poprawce kontrola daje 0 niezgodności (patrz TESTY).

Pkt 2 (zarzut 1, wiersze 372/373; WERDYKTY-R2.md 439–440, CZESC-D3.md 23–24, SPIS.md 724–725): NIE ZMIENIANO, DO DECYZJI CZŁOWIEKA. Stan faktyczny: w rust-port/engine/src/bridge.rs nie ma literału `declare_war: wiring stanu dyplomacji` (grep pusty); linie 2145 i 2426 to inne kody. Wiersz 372 w WERDYKTY-R2.md ma niedomknięty backtick w komórce literału, więc kontrola literałów pomija go; sam fakt braku literału w commicie został potwierdzony grepem. Poprawka w SPIS.md jest poza allowlistą tego runu.

Pkt 3 (zarzut 3, krok 3(a)-(c), WIDOCZNE=0): NIE ZMIENIANO, DO DECYZJI CZŁOWIEKA (metoda: pola DTO czy pliki frontendu). Do tego czasu status PASS-WITH-NOTES z liczbami 765 / 214 / 0 (bez zmian w tej rundzie).

Pkt 4 (zarzuty 2 i 4): stan z rundy 4 zostaje; w tej rundzie nie zmieniano sekcji WIDOCZNE w D1–D4, D6 ani nagłówka WERDYKTY-R3.

TESTY:
- git diff --check: czysto (oba pliki).
- git diff --stat: 2 pliki, 2 wstawienia, 2 usunięcia (tylko wiersze 371 i 675).
- Kontrola ±5 linii literał <-> źródło (skrypt poza repo: scratchpad/kontrola-r5/kontrola3.py): 1500 sprawdzonych odnośników plik:linia z literałem w komórce (WERDYKTY-R2.md + CZESC-D*.md), 0 niezgodnych. Dekodowanie: \u{..} oraz markdown `\|` -> `|`; placeholdery `{...}` jako dopasowanie wieloznaczne. Wcześniejsza wersja kontroli (naiwne parowanie backticków między komórkami) zgłaszała 33 pozycje; przegląd próbki pokazał, że to błąd parsera (niedomknięte backticki w komórkach i literały obcięte w tabeli), nie błędy odnośników. Po poprawce wiersz 658 nie jest zgłaszany.

BLOKADY: Pkt 2 i pkt 3 Final Control — decyzja człowieka (metoda dla pkt 3; wpisy `declare_war` dla pkt 2). Brak innych blokad.

RUNDY: 5/10. Ostatni werdykt Final Control: runda 4 (zarzuty 1–4 jak wyżej).

NASTĘPNY KROK: Kontrola Evaluatora rundy 5 (pkt 1 i 4 zweryfikowane); decyzja człowieka dla pkt 2 i 3 przed dalszymi zmianami w SPIS.md i sekcjach WIDOCZNE=0.

DEPLOY/PUSH: NIE WYKONANO (brak push, merge, PR; gra/ nietknięte).
