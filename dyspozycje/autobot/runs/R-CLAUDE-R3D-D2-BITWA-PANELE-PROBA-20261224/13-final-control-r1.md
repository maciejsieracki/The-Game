# Final Control, runda 1: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224
GOAL: zmierzone porównanie b) osobnego przezroczystego okna HTML nad oknem 3D i c) paneli rysowanych przez wgpu oraz jedna rekomendacja.

Oceniany stan: `29949c6b7573bbbea38fa2cafdafb6d1193b6bed`, świeży worktree (usunięty po pracy).

## Werdykt

Wszystkie 7 kryteriów jest spełnionych, a trzy zarzuty są naprawione. Próba powtórzona z zapisanych źródeł dała ten sam wynik widoczności, klików i klawiszy. Uwagi niżej nie wymagają poprawki przed integracją.

Wynik pochodzi z Xvfb i llvmpipe. Nie potwierdza zachowania pulpitu gracza, Windows ani Wayland.

## Zarzuty

1. **NAPRAW, wykonane.** Karta oddziału jest w obu szacunkach: `tabela-elementy-c.md:68, 69, 71`. Liczby 6 i 8 zgadzają się w `tabela-elementy-c.md`, `tabela-porownanie.md:13, 24` i `10-operator-r1.md` („Wynik”). `grep "5 tematów|5 zamiast"` trafia tylko w raporty 11 i 12, które cytują zarzut. Różnica zakresu (rozmycie tła tylko w c) jest opisana w `tabela-elementy-c.md:73`.
2. **NAPRAW, wykonane.** W pinie `battleScene.ts:12035-12125` są nazwa, HP / maksimum, podtytuł, wiersze Postawa, Grupa, Teren oraz komórki Zdrowie, Morale, Amunicja z ikonami. Wszystkie są w `tabela-elementy-c.md:19`. Tekst „Szturm przez wyłom omija bonus muru.” jest w `siegeHud1E.ts` (`rightBody`, faza storm) i w `tabela-elementy-c.md:10`.
3. **NAPRAW, wykonane.** W tao 0.35.3 `src/window.rs:721` opisuje `outer_position`, a 736 opisuje `set_outer_position` („Android / Linux(Wayland): Unsupported”). Oba miejsca podają teraz 736; `grep "rs:721"` trafia tylko w raporty 11 i 12.

## Kryteria końca (K1)

„Próba FC” to `proba/powtorz.sh` uruchomiony z zapisanych źródeł (`NUMER=88`, blokada cargo): kod 0.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Widoczność b) | Próba FC; wersje z `Cargo.lock`: tauri 2.11.5, tao 0.35.3, wry 0.55.1, wgpu 30.0.1. Piksel (650,200) z całego ekranu przy zmianie koloru 3D. Bez kompozytora: zawsze `000000`; z kształtem okna: `cc0000`, `009900`, `0000cc`. Z własnym kompozytorem: `cc0000`, `009900`, `0000cc`, panel widoczny, biel 50% daje `e68080`, `80cc80`, `8080e6`. `compare` ze zrzutami w repo: b1 i b5 różnica 0 px; b2-b4 różnią się tylko w polu obracającego się trójkąta (do 199x175 px). Menedżera okien w kontenerze nie ma (`which openbox xfwm4`: brak) | spełnione |
| 2. Klik b) | Próba FC, skrót wierszy klików, klawiszy i kolorów `731b97ff088d92cebac2fa60b2d3c080`, taki sam jak w trzech zapisanych przebiegach. Obszar wejścia: panel do HTML, obok do `map3d`. `set_ignore_cursor_events(true)`: wszystko do `map3d`. Źródła dla Windows sprawdzone: tao `windows/window_state.rs:285-286`, tauri-runtime-wry `undecorated_resizing.rs:437` | spełnione |
| 3. Synchronizacja b) | Próba FC, bez kompozytora / z kompozytorem. Skok okna, mediana 2,0 / 4,2 ms, maks. 17,2 / 17,8 ms. Przesuwanie: maks. rozjazd 4 i 12 px, czyli jeden krok, w obu. Rozciąganie: mediana 6 / 6 px, maks. 12 / 10 px. Ukrycie `map3d` zostawia panele (`0a0d13`), obce okno je zasłania (`00aa00`), fokus zostaje w `map3d`, przy `GDK_SCALE=2` oba okna mają 1800x1200. Minimalizacja bez menedżera okien nie działa i jest na liście niezmierzonych | spełnione |
| 4. Zakres i koszt c) | `git show 07d2fbd72:…` dla `battleScene.ts` i `siegeHud1E.ts` porównane z tabelą. Dziennik starć i znacznik prędkości mają `display:'none'` bez późniejszego włączenia. Sprawdzone 19 wskazań plik:linia w rendererze oraz `plate_pick.rs` i `present.rs`: trafne. 17 nowych elementów, 8 tematów oznaczone jako szacunek. Próba FC na llvmpipe (nazwa karty podana): panel 0,74 ms, pasek górny 0,93 ms, minimapa 5,7 ms, klatka 1,34 ms pusta i 2,55 ms z 4 panelami; zrzut `c` różni się o 0 px | spełnione |
| 5. Porównanie | Odczyt `tabela-porownanie.md`: jest każde wymagane kryterium, jedna rekomendacja b), uzasadnienie i trzy warunki zmiany na c) | spełnione |
| 6. Oznaczenia | Odczyt trzech plików: oznaczenia Z, K, N i S; `tabela-elementy-c.md` oznaczona zbiorczo „Z KODU”. `10-operator-r1.md` mówi wprost, że próba nie potwierdza zachowania pulpitu gracza | spełnione |
| 7. Repo i pliki | `git diff --name-only b241c8c39 29949c6b7`: 0 plików poza katalogiem runu. `find -size +500k`: brak; największy zrzut 50 160 B. Brak plików wynikowych; próba odtworzyła się z zapisanych źródeł | spełnione |

Kryteriów niemierzalnych nie ma. Zachowanie na Windows, Wayland i pod prawdziwym menedżerem okien nie jest kryterium; raport podaje je jako niezmierzone.

## Uwagi (bez poprawki przed integracją)

- **Zakresy czasów to trzy konkretne przebiegi, nie granice.** W próbie FC skok okna bez kompozytora miał maks. 17,2 ms (raport: 5,3 ms), a skok szerokości: prawy panel mediana 31,8 i maks. 61,1 ms (raport: 25-27 i 45,5 ms), krawędź obrazu 3D mediana 32,7 ms (raport: 18-23 ms). W tle działały inne kompilacje. Wniosek o spóźnieniu paneli się nie zmienia.
- **Drobiazg w `tabela-elementy-c.md:19`:** wiersz Grupa pokazuje w web „Grupa N” albo „—”, a tabela mówi „numer albo —”. Bez wpływu na szacunek.
- **Zakres uruchomienia:** polecenie zakazuje uruchamiania natywnej aplikacji Tauri, a dispatch wymaga od Final Control powtórzenia próby i dopuszcza własną aplikację próbną pod Xvfb. Uruchomiono tylko próbę; aplikacji gry nie.

ZMIANY/COMMIT: brak zmian w kodzie i brak commita; tylko ten raport, niezatwierdzony.
TESTY: merge-base z `b241c8c39830068819a72ed6a8617c6b5db6b9e8` równy bazie; `git diff --check` kod 0; `powtorz.sh` kod 0. Bramki gpu3d i frontu pominięte zgodnie z dispatchem (kod gry bez zmian). Katalog `.target`, katalog próby i worktree usunięte.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora i decyzja do D2-52; pierwszym krokiem b) jest natywna próba na Windows.
DEPLOY/PUSH: NIE WYKONANO
