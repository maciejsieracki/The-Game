# Operator, runda 1: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224
GOAL: zmierzone porównanie b) osobnego przezroczystego okna HTML nad oknem 3D i c) paneli rysowanych przez wgpu oraz jedna rekomendacja.

## Wynik

**Rekomendacja: b), osobne okno HTML**, z natywną próbą na Windows jako pierwszym krokiem. Na X11 pod Xvfb panel i obraz 3D widać jednocześnie, a klik w panel trafia do HTML, a obok panelu do okna 3D. Szacunek pracy: 6 tematów dla b), 8 dla c); oba zawierają kartę oddziału pod kursorem.

**Ta próba nie potwierdza zachowania pulpitu gracza.** Xvfb to ekran w pamięci, bez menedżera okien, z kartą llvmpipe. Windows, prawdziwy menedżer okien i Wayland nie były sprawdzone.

Warunki zmiany rekomendacji na c) są w `tabela-porownanie.md`.

Oznaczenia: **Z** = ZMIERZONE, **K** = Z KODU / DOKUMENTACJI, **N** = NIE_ZMIERZONO.

## Jak mierzono

- Polecenie: `proba/powtorz.sh KATALOG_ROBOCZY [BLOKADA_CARGO]`. Buduje próbę z zapisanych źródeł i uruchamia `proba/pomiar.sh`.
- Wersje jak w grze, bo skrypt kopiuje `src-tauri/Cargo.lock`: tauri 2.11.5, tao 0.35.3, wry 0.55.1, wgpu 30.0.1 (Z).
- Kolory i położenia są czytane z całego ekranu, nie z jednego okna.
- W kontenerze nie ma menedżera okien ani kompozytora i nic nie instalowano. Wariant z kompozytorem używa własnego, małego `proba/xtools/kompozytor.c` (XComposite i XRender).
- Trzy przebiegi, w tym jeden z zapisanych źródeł. Skrót wyniku widoczności, klików i klawiszy jest w każdym taki sam: `731b97ff088d92cebac2fa60b2d3c080`.

## Kryteria końca

### 1. Widoczność w b): PRAWDA (Z)

Piksel (650,200) leży pod przezroczystą częścią okna paneli. Kolor obrazu 3D zmieniano kolejno na `cc0000`, `009900` i `0000cc`.

| Wariant | Piksel pod przezroczystą częścią | Panel widoczny | Zrzut |
|---|---|---|---|
| bez kompozytora, sama przezroczystość | zawsze `000000`, 3D zasłonięte | tak | `b1` |
| bez kompozytora, okno przycięte do paneli | `cc0000`, `009900`, `0000cc` | tak, czarne rogi zaokrągleń | `b2` |
| z kompozytorem, sama przezroczystość | `cc0000`, `009900`, `0000cc` | tak | `b3` |
| z kompozytorem, z obszarem wejścia | `cc0000`, `009900`, `0000cc` | tak | `b4` |

Biel 50% nad 3D daje z kompozytorem `e68080`, `80cc80`, `8080e6`, czyli prawdziwe mieszanie. Bez kompozytora zawsze `808080`.

### 2. Klik w b): PRAWDA

| Ustawienie | Klik w przycisk panelu | Klik obok panelu |
|---|---|---|
| nic | HTML | HTML (źle) |
| `set_ignore_cursor_events(true)` | okno 3D (źle) | okno 3D |
| obszar wejścia = prostokąty paneli | HTML | okno 3D |
| kształt okna = prostokąty paneli | HTML | okno 3D |

To wynik z X11 (Z). Kółko działa tak samo. Przeciąganie zaczęte na mapie i skończone nad panelem w całości zostaje w oknie 3D.

- `set_ignore_cursor_events` obejmuje całe okno: w Linux zostawia obszar 1 x 1 px (tao `linux/event_loop.rs:452-462`), w Windows ustawia `WS_EX_TRANSPARENT | WS_EX_LAYERED` (tao `windows/window_state.rs:285-286`) (K).
- Obszaru wejścia nie ma w API tauri ani tao. Na X11 zrobiono go przez GTK (`input_shape_combine_region`).
- Odpowiednikiem na Windows byłoby `SetWindowRgn`. tauri używa go już dla okna do zmiany rozmiaru (tauri-runtime-wry `undecorated_resizing.rs:437`) (K). Działanie z WebView2 nad wgpu: N.

### 3. Synchronizacja w b): PRAWDA

Zakresy z trzech przebiegów (Z). W tle działały inne kompilacje, więc czasy są raczej zawyżone.

| Próba | bez kompozytora | z kompozytorem |
|---|---|---|
| skok okna o 200 px: panel na miejscu, mediana / maks. | 1,7-1,9 / 5,3 ms | 4,1-11,5 / 41,5 ms |
| przesuwanie po 4 px co 16,7 ms: maks. rozjazd, udział odczytów z rozjazdem | 4 px, 3-4% | 4 px, 5-15% |
| przesuwanie po 12 px co 16,7 ms | 12 px, 4-7% | 12 px, 7-29% |
| skok szerokości o 160 px: prawy panel, mediana / maks. | 25-27 / 45,5 ms | 27-44 / 59,1 ms |
| ten sam skok: krawędź obrazu 3D, mediana / maks. | 18-23 / 52,1 ms | 20-46 / 65,7 ms |
| rozciąganie po 6 px co 16,7 ms: panel względem krawędzi obrazu 3D, mediana / maks. | 6-42 / 114 px | 6-12 / 150 px |
| ta sama próba: czas dojścia po ostatnim kroku | 9-68 ms | 4-27 ms |

Przy przesuwaniu panel spóźnia się najwyżej o jeden krok. Przy rozciąganiu rozjazd jest duży i zmienny; sam obraz 3D też wtedy nie nadąża za oknem.

Pozostałe przypadki:
- **Ukrycie `map3d`:** panele zostają na ekranie; gra musi je ukryć sama (Z).
- **Obce okno na wierzchu** zasłania panele (Z).
- **Podniesienie `map3d`** bez menedżera okien chowa panele pod obrazem 3D (Z).
- **Fokus:** po kliknięciu w panel klawisz nadal trafia do `map3d`. Okno paneli ma `focusable(false)` (Z).
- **DPI:** przy `GDK_SCALE=2` oba okna mają to samo położenie i rozmiar, 1800 x 1200 (Z, `b5`).
- **Minimalizacja:** bez menedżera okien `minimize()` nic nie robi (Z), więc jej skutek to N. Dokumentacja tauri podaje dla Windows, że okno zależne jest zawsze nad właścicielem i znika przy jego minimalizacji (`webview_window.rs:621-625`) (K).

**Niezmierzone (N):**
- minimalizacja, maksymalizacja i pełny ekran;
- przeciąganie za ramkę okna i kolejność okien pod prawdziwym menedżerem;
- fokus po kliknięciu pod prawdziwym menedżerem;
- skalowanie ułamkowe i przejście między monitorami o różnym DPI;
- Windows, Wayland, prawdziwa karta graficzna, prawdziwa scena bitwy.

### 4. Zakres i koszt c): PRAWDA

- Lista paneli, istniejących funkcji i 17 nowych elementów: `tabela-elementy-c.md` (K). Szacunek 8 tematów nie jest pomiarem.
- Cztery uproszczone panele narysowano istniejącym rasteryzatorem i potokiem: `zrzuty/c-panele-wgpu.png` (Z).
- Karta: **llvmpipe (LLVM 20.1.2, 256 bits), Vulkan na CPU. To nie jest karta gracza.** Budowa `release`, 1280 x 800, mediany z trzech przebiegów (Z):

| Pomiar | Wynik |
|---|---|
| panel boczny, raster na CPU | 0,73-0,76 ms |
| pasek górny, raster na CPU | 0,92-0,95 ms |
| minimapa 68 x 156 pól, raster na CPU | 5,6-5,8 ms |
| klatka bez paneli, z GPU i odczytem | 1,3-1,4 ms |
| klatka z 4 gotowymi panelami | 2,4-2,9 ms |
| klatka z paskiem i minimapą nowymi co klatkę, bez czasu rastra | 3,3-7,0 ms |

Minimapy nie wolno rysować od nowa w każdej klatce; teren trzeba zapamiętać.

### 5. Porównanie i jedna rekomendacja: PRAWDA

`tabela-porownanie.md`: wszystkie wymagane kryteria, rekomendacja b), uzasadnienie i warunki zmiany.

### 6. Oznaczenia twierdzeń: PRAWDA

Szacunki pracy są oznaczone osobno jako SZACUNEK.

### 7. Repo bez zmian poza katalogiem runu: PRAWDA

Największy zrzut ma ok. 50 KB. Nie ma plików wynikowych ani kopii `Cargo.lock`.

## Uwagi dla orkiestratora

1. **Dziennik starć nie jest w web widoczny.** W pinie ma `display:'none'` (`battleScene.ts:2952`) i nic go nie pokazuje; tak samo znacznik prędkości na mapie. `tabela-panele.md` z D2-45 podaje „TAK”. Tych dwóch elementów nie trzeba przenosić.
2. **W tamtej tabeli brakuje** karty oddziału pod kursorem (`battleScene.ts:12035-12125`) i liczb obrażeń (`:7825, 9964`). Liczby obrażeń renderer już potrafi narysować, ale okno 3D ich nie używa. To kandydat na osobny temat, niezależny od wyboru b) lub c).
3. **Wayland:** tao nie ustawia tam położenia okna (`src/window.rs:736`), więc b) wymagałoby XWayland (K).
4. **Rozmycie tła paneli** (`backdrop-filter`) w b) raczej nie obejmie obrazu z innego okna (N). To różnica względem web.
5. **Przezroczystość samego obrazu 3D:** na X11 powierzchnia okna `transparent(true)` nie oferuje trybu `Opaque` (dostępne `PreMultiplied` i `Inherit`, Z), a gra też tworzy `map3d` jako przezroczyste. Czy klatka gry ma wszędzie pełną alfę, nie sprawdzano (N). Jeśli nie, z kompozytorem prześwitywałby pulpit.

ZMIANY/COMMIT: tylko katalog runu: ten raport, `tabela-elementy-c.md`, `tabela-porownanie.md`, `proba/` (źródła), `wyniki/` (6 plików), `zrzuty/` (6 plików). Gałąź `claude-wip/d2-panele-proba`; SHA w odpowiedzi Operatora.
TESTY: przed: tylko wynik RR-T1 opisany w `src-tauri/src/gpu3d/mod.rs:6-22` (HTML w tym samym oknie niewidoczny), bez ponownego pomiaru. Po: `powtorz.sh` z zapisanych źródeł kończy się kodem 0, skrót jak wyżej. `git diff --check` bez uwag; `git diff --stat` względem bazy pokazuje tylko katalog runu. Bramki gpu3d i frontu pominięte zgodnie z dispatchem (kod gry bez zmian).
BLOKADY: brak. Dokumentacja Microsoft (learn.microsoft.com) była niedostępna przez sieć; twierdzenia o Windows opierają się na kodzie i komentarzach tauri i tao.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator powtarza `proba/powtorz.sh` i porównuje skrót oraz zrzuty.
DEPLOY/PUSH: NIE WYKONANO
