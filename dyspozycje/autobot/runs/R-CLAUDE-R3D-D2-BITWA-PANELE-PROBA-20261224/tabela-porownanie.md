# Porównanie b) i c)

b) = osobne przezroczyste okno z HTML nad oknem `map3d`. c) = panele rysowane przez renderer (wgpu).
Oznaczenia: **Z** = ZMIERZONE (`wyniki/`), **K** = Z KODU / DOKUMENTACJI, **N** = NIE_ZMIERZONO, **S** = SZACUNEK.

| Kryterium | b) okno HTML | c) wgpu |
|---|---|---|
| Zgodność 1:1 z web | Ten sam HTML i CSS co w web (K). Wyjątek: rozmycie tła `backdrop-filter` obejmuje tylko własną stronę, nie obraz innego okna (N, spodziewane). | Trzeba odtworzyć ręcznie 17 elementów (K, `tabela-elementy-c.md`). Inne kroje pisma niż w web na Windows (K). Rozmycie możliwe, bo obraz 3D jest pod ręką (S). |
| i18n | Gotowa funkcja `t` i pliki `.ftl` we frontendzie (K) | Teksty trzeba wczytać w Ruście i mierzyć szerokości przy rysowaniu; polskie znaki rysują się poprawnie (Z, zrzut) |
| Dostępność | Drzewo dostępności daje przeglądarka (K, N). Okno bez fokusu nie przyjmuje Tab (K) | Brak; czytnik ekranu nie widzi paneli (K) |
| Ryzyko na Linux | X11 z kompozytorem: działa (Z). X11 bez kompozytora: działa tylko po przycięciu kształtu okna do paneli (Z). Wayland: aplikacja nie może ustawić położenia okna (K: tao `src/window.rs:736`), więc wymaga XWayland (N) | Brak nowego ryzyka: jedno okno, ta sama powierzchnia (K) |
| Ryzyko na Windows | Średnie. Są klocki: okno zależne nad właścicielem i ukrywane z nim, przezroczysty WebView2, `WS_EX_NOACTIVATE` (K). Przycięcie `SetWindowRgn` z WebView2 i wgpu pod spodem: N | Niskie (K), rysowanie N |
| Koszt pracy | 6 tematów (S), z kartą oddziału pod kursorem | 8 tematów (S), z tą samą kartą i z rozmyciem tła, którego b) nie obejmuje |
| Koszt klatki | Okno 3D nie rysuje niczego więcej (K). Praca przeglądarki i kompozytora: N | Raster na CPU: 0,7-0,9 ms na panel, minimapa 5,6-5,8 ms; 4 gotowe panele w klatce 1280x800: +1,0-1,6 ms razem z GPU (Z, llvmpipe, nie karta gracza) |
| Klawisze (D2-27, D2-37) | Zostają w `map3d`, także po kliknięciu w panel (Z bez menedżera okien; z menedżerem N) | Bez zmian (K) |
| Mysz (D2-38) | System rozdziela sam: nad panelem HTML, obok `map3d`; przeciąganie zaczęte na mapie zostaje w `map3d` także nad panelem (Z, X11) | Trzeba dodać trafianie w panele przed kamerą i jednostkami (K) |
| Testowalność w CI | Treść paneli: istniejące testy frontendu (K). Okna: Xvfb i kompozytor próbny (Z, w tym kontenerze); obecny workflow nie instaluje Xvfb (K: `tauri-gpu3d.yml:14`). Windows: tylko próba natywna | Pełna: piksele na lavapipe w istniejącym workflow (K) |

## Rekomendacja: b)

Uzasadnienie:
1. Panele i obraz 3D widać jednocześnie, a klik trafia tam, gdzie powinien, w obu wariantach X11. To usuwa przeszkodę z próby RR-T1, bo HTML leży w innym oknie niż wgpu.
2. Panele są w web z HTML, a okno „Stan oddziałów”, motyw, portrety, ikony i teksty już są we frontendzie portu. W c) trzeba by je napisać drugi raz.
3. Mniej pracy: 6 zamiast 8 tematów (szacunek, oba z kartą oddziału pod kursorem). Przewaga jest niewielka, więc rozstrzygają punkty 1 i 2.

Cena: przy przesuwaniu i zmianie rozmiaru okna panele się spóźniają, a okna paneli trzeba pilnować (ukrycie, minimalizacja, kolejność).

Sposób wykonania wynikający z pomiaru:
- okno paneli z `parent(map3d)`, `focusable(false)`, bez ramki, dosuwane na `Moved` i `Resized`;
- obszar wejścia równy prostokątom paneli; samo `set_ignore_cursor_events` nie wystarcza, bo wyłącza też przyciski;
- bez kompozytora ten sam obszar jako kształt okna;
- jawne ukrywanie razem z `map3d`, bo samo nie znika.

**Pierwszy krok i warunek zmiany na c):** natywna próba na Windows (te same źródła po podmianie obszaru GTK na `SetWindowRgn`). Rekomendacja zmienia się na c), gdy zajdzie choć jedno:
- na Windows panel i obraz 3D nie są widoczne razem albo klik obok panelu nie dochodzi do `map3d`;
- klik w panel odbiera klawisze oknu `map3d` na Windows lub pod zwykłym menedżerem okien;
- gra ma działać na Wayland bez XWayland.
