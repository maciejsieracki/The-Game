STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Ocena rundy 4 Operatora (commit e07bc3c7fa35bb6cc4fe35df24a73ac5f8428f80, gałąź claude-wip/d5-widocznosc): zakres diffu = allowlista, K4 (liczby), K3 (forma CZESC), naprawa escape `|` w wierszu 605, krok 3(a) tabeli DTO->DOM dla części 1, zgodność liczb z raportem Operatora. Bez zmian w kodzie, gra/, commitów i pushy.
ZMIANY/COMMIT: Ocena bez zmian w repo. Pomiar we własnym worktree `eval-Y-3D-WIDOCZNOSC-20261230-r4` (detached e07bc3c7fa), usunięty na końcu.
- Diff względem bazy d0c741083a: 16 plików, wyłącznie dopisanych (+2714), wszystkie w katalogu runu `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230/`. Allowlista zachowana. Brak zmian w gra/, kodzie i SPIS.md.
- `git diff --check` (d0c741083a..HEAD): czysto.
- Worktree po commicie: czysty (`git status --short` puste).
TESTY:
- K4, werdykty R2 (WERDYKTY-R2.md, 979 wierszy): NIE DA SIĘ USTALIĆ 839, NIEWIDOCZNY 140, WIDOCZNY 0. Zgodne z raportem.
- K4, nadpisania R3 (WERDYKTY-R3.md, 74 wiersze): każdy z 74 wierszy ma dokładnie jeden odpowiednik w R2 (ten sam plik:linia i ta sama treść), a wszystkie 74 odpowiedniki były NIE DA SIĘ USTALIĆ. Wynik po nadpisaniu: NIE DA SIĘ USTALIĆ 765 + NIEWIDOCZNY 214 = 979 (zgodne z 22-operator-r4.md i z SPIS).
- Podział ND 765 w CZESC-D*: D1 87, D3 40, D4 29, D6 609 (suma 765), D2 0. Zgodne z raportem.
- Zarzut 1 (wiersz 605): WERDYKTY-R2.md:627 i CZESC-D4.md:17 zawierają `\|x\|` w backtickach, wiersz ma poprawną liczbę komórek przy podziale z pominięciem `\|`. Naprawa potwierdzona.
- Zarzut 2 (TABELA-DTO-DOM-CZESC-1.md): 29 wierszy (zgodne z 22-operator-r4.md; obrona r3 podawała 33 i jest to już skorygowane). Brak pozycji `?` w tabeli. Losowo sprawdzone odniesienia do frontendu: ui/cityPanel/k05b-karty.ts:161 (`acc.textContent = '⛰️ ' + accessReq`), k05b-karty.ts:176 (epochLabelNum), k08c-podzial.ts:80 (`inp.title = podzialTip`), wikiHubHud.ts:434/380/504/369, diplomacyTradeBasket.ts:2689/2691, k01a-fundament.ts:725, markdownLite.ts:43 (esc w markdownToHtml, linie 5-7), sideListHud.css.ts:98 (sideListBadgeHtml bez escapowania; wejście to klucze t()). Wszystkie zgodne z kodem.
- Weryfikacja odniesień plik:linia do źródła (1053 wierszy werdyktów R2+R3; sprawdzenie treści w oknie ±5 linii wokół cytowanej linii, skrypt w python3 -I): 1002 zgodne, 51 NIEZGODNE (patrz ustalenie 1). Próba losowa 40 wierszy: 38 zgodnych.
- Weryfikacja reguły R3 (74 wpisy diplomacy.rs bez łańcucha z komend): `grep` po rust-port i src-tauri (bez tests/) nie znajduje wywołań `evaluate_proposal`, `evaluate_proposal_with_params` ani `TruceDiplomacy::propose` poza definicjami i ścieżką rozejmu. Uzasadnienie NIEWIDOCZNY potwierdzone.
- Nie uruchamiano cargo, npm ani aplikacji. Nic do usunięcia z CARGO_TARGET_DIR.
BLOKADY:
- Brak blokady technicznej. Krok 3(a)-(c) z dispatchu r3 nadal niepełny (ustalenie 3). Dispatch dopuszcza PASS-WITH-NOTES z liczbami, więc nie jest to BLOCK.
RUNDY: 4/10 (ocena rundy 4; ostatnia ocena: 21-final-control-r3.md)
ZNALEZIONE USTALENIA (plik:linia, oczekiwana poprawka):

1. [ważne, do poprawki] Błędne numery linii w werdyktach, głównie engine/src/domain/playable.rs. 51 z 1053 wierszy nie ma cytowanej treści w oknie ±5 linii od podanej linii. 46 z 51 to playable.rs, 5 to engine/src/bridge.rs. Przykłady:
   - WERDYKTY-R2.md:330-332 (wiersze 245-247): `Średnia` cytowane jako playable.rs:441/443/445. Faktyczne wystąpienia: playable.rs:452, 454, 456 (przesunięcie o +11).
   - WERDYKTY-R2.md:676 (wiersz 659): playable.rs:3738 wskazuje komentarz `P6-ZWYCIESTWO-WIRING`, a treść `ulepszenie juz stoi na tym heksie` nie jest w tym oknie.
   - playable.rs:431 `Rzymianie` (faktycznie w okolicy 442), playable.rs:3660, 3700, 3706, 3710, 3715, 3727, 3836 i inne z tego samego bloku 3599-3836.
   - bridge.rs:1188, 1190, 1191, 2145, 2426: `Łatwy`, `Normalny`, `Trudny`, `declare_war: wi...` (cytowane linie nie odpowiadają treści).
   Oczekiwana poprawka: wygenerować ponownie plik:linia dla tych wierszy z bieżącego commita (źródło linii w `graf-osiagalnosci-r2.py` albo ręcznie po grep treści), w obu plikach WERDYKTY-R2.md i CZESC-D*.md, i ponowić sprawdzenie ±5 linii. Liczby K4 się nie zmieniają. Pełna lista 51 wierszy: /tmp/claude-0/s/978716030049/scratchpad/evalchk/full.txt.

2. [drobne] Forma CZESC-D*.md (K3). Dispatch wymaga, by CZESC zawierały tylko widoczne, a nie da się ustalić osobno. Obecnie żaden z plików CZESC-D1/D2/D3/D4/D6 nie ma sekcji WIDOCZNE (0 wpisów), a wszystkie wiersze to NIE DA SIĘ USTALIĆ. Operator sam proponuje sekcję WIDOCZNE z liczbą 0 w rundzie 5. Oczekiwana poprawka: dodać tę sekcję do każdego CZESC-D* przy następnej zmianie.

3. [drobne, odnotowanie] Krok 3(a) dispatchu r3 jest niezrealizowany poza częścią 1. TABELA obejmuje 5 plików i 29 sinków. Mój grep po `textContent|innerHTML|title=` w src-tauri/frontend-v2/src znajduje 134 pliki .ts z tymi wzorcami, a nie 167 podanych w 22-operator-r4.md (liczba 167 nie została tu zweryfikowana). WIDOCZNE pozostaje 0 po czterech rundach. Operator oznaczył to jako decyzję właściciela w rundzie 5 (pola DTO czy pliki frontendu). Oczekiwana akcja: decyzja właściciela; nie wymaga poprawki artefaktu w tej rundzie.

4. [drobne, nagłówek] WERDYKTY-R3.md: nagłówek tabeli ma 6 komórek (`# tabela` jako jedna komórka), a wiersze mają 7 (# | tabela | plik:linia | treść | werdykt | łańcuch | dział). Oczekiwana poprawka: rozdzielić nagłówek na `#` i `tabela` przy następnej zmianie pliku.

Podsumowanie dla Final Control: naprawy zarzutów 1 i 2 z rundy 3 wykonano poprawnie i zweryfikowano. Liczby K4 (765/214/979) są zgodne. Najważniejsza wada to ustalenie 1 (51 błędnych odniesień plik:linia, głównie playable.rs), które wymaga poprawki przed uznaniem werdyktów za wiarygodne do przydziału na działy.
NASTĘPNY KROK: Final Control rundy 4. Potem poprawka ustalenia 1 (i 2 przy okazji), potem decyzja właściciela w sprawie metody kroku 3 (ustalenie 3) i runda 5.
DEPLOY/PUSH: NIE WYKONANO
