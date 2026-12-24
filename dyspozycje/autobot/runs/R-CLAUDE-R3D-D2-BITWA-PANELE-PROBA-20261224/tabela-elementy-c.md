# Panele walki: elementy z web i to, co umie renderer (rozwiązanie c)

Web: pin `07d2fbd72`. BS = `gra/src/battle/battleScene.ts`, TH = `gra/src/battle/battleHudTheme.ts`, SH = `gra/src/battle/siegeHud1E.ts`, MM = `gra/src/battle/battleMinimap.ts`, PBS = `gra/src/ui/postBattleSummary.ts`. Renderer: `rust-port/renderer/src/` (skrót R/). Cała tabela: Z KODU.

## 1. Panele i elementy

| Panel | Teksty | Ikony i obrazy | Przyciski | Wykresy i kształty | Przewijanie, najechanie |
|---|---|---|---|---|---|
| Boczne oblężenia, faza `siege` (SH:136-176) | tytuł wersalikami z odstępem liter; % muru 36 px; opis wyłomu (1-2 wiersze); 4 liczby sił | brak | brak (`pointer-events:none`) | pasek muru z gradientem; ramka, cień | prawy panel ma `overflow-y:auto` (SH:87) |
| Boczne oblężenia, faza `storm` (SH:136-176) | „Punkty szturmu”, stan bramy, drabiny i wieża, „Obrona muru”, liczba obrońców z odmianą „oddziały” (SH:95), „Szturm przez wyłom omija bonus muru.” (SH:157) | brak | brak | ramka wyróżniona | jw. |
| Pasek górny, lewa część (BS:2997-3045) | tura, `x` prędkość, znacznik pauzy | godło tylko przy rozstawianiu | brak | dwie otoczki | brak |
| Pasek górny, dowódcy (BS:3055-3177) | 2 × nazwa, imię władcy (kursywa), rola, skład (3 liczby i suma) | 2 × portret JPG, godło albo czaszka; 6 ikon typu | brak | 2 × pierścień HP (TH:318) | brak |
| Pasek górny, środek (BS:3181-3240) | zegar MM:SS, podpis, „Przewaga na polu: a% Ty · b% wróg” w 3 kolorach | brak | brak | dwubarwny pasek ze znacznikiem | brak |
| Pasek górny, prawa część (BS:3245-3360) | „Wycofaj się” | zębatka, pomiń | 3 | brak | podpisy `title` |
| Ustawienia spod zębatki (BS:3265-3318, TH:1700) | nagłówek i 5 wierszy | 5 ikon | 3 przełączniki, 2 akcje | suwaki przełączników | zamyka klik obok (BS:2601, 3329) |
| Minimapa i tempo (BS:11756-11885, MM) | „Tempo” | 4 ikony | pauza, wolniej, szybciej, AUTO (stan włączony i nieaktywny) | 68 × 156 pól terenu, kropki oddziałów, ramka kadru | podpisy; przeciąganie i klik przesuwają kamerę |
| Znacznik pauzy (BS:2898) | „\|\| PAUZA (P)” | brak | brak | otoczka | brak |
| Stan oddziałów pod I (BS:10354, PBS, 609 wierszy) | tytuł, wynik, 2 nagłówki, na każdy oddział: nazwa, klasa, HP, strata | 2 portrety, ikona na oddział | „Zamknij” | 2 paski HP na oddział | 2 kolumny z `overflow-y:auto` (PBS:332), zamyka Esc |
| Karta oddziału pod kursorem (BS:12035-12125) | nazwa (krój tytułowy); HP / maksimum; podtytuł „kategoria · rola”; wiersze „Postawa”, „Grupa” (numer albo „—”) i „Teren” (tylko gdy są dane, kolor zależny od terenu, wartość może się zawijać); „Zdrowie” %, „Morale” %, „Amunicja” % (tylko dystansowe ze skończoną pulą) | 3 ikony SVG: zdrowie, morale, amunicja | brak | 300 px szerokości; gradient tła i nagłówka, ramka, cień, 2 linie podziału, siatka 2 kolumn | pojawia się po 300 ms nad oddziałem (BS:693, 12157), idzie za kursorem (+14 px), znika poza oddziałem i przy przeciąganiu |

**Sprostowanie do `tabela-panele.md` cz. 3.** W pinie dwa z tych elementów nigdy nie są widoczne:
- **dziennik starć**: `display:'none'` w BS:2952, a jedyne dalsze użycie (`_renderClashLog`, BS:9569) zmienia tylko treść;
- **znacznik prędkości na mapie** (`speedHud`, BS:2880) i `muteHud` (BS:2916): `display:'none'`, nikt ich nie pokazuje. Prędkość widać w pasku górnym.

Zgodność 1:1 nie wymaga więc dziennika starć. Dowód: `grep -n "clashLog\|speedHud\|muteHud" battleScene.ts` nie zwraca żadnej zmiany `display` na widoczne.

**Brakuje w tamtej tabeli, a web to pokazuje także w szturmie bez ręcznego dowodzenia:**
- karta oddziału pod kursorem (ostatni wiersz tabeli wyżej; nasłuch BS:3532);
- unoszące się liczby obrażeń, w web `div` (BS:7825, 9964). Renderer liczy ich ruch (`R/battle/playback.rs:337`) i umie je narysować (`R/labels/paint.rs:93`), ale `src-tauri/src/gpu3d` ich nie używa (grep `FloatLabel` bez trafień).

## 2. Co renderer już umie

| Element | Gdzie |
|---|---|
| prostokąt, zaokrąglony prostokąt, gradient liniowy, przycinanie | `R/raster/canvas.rs:506, 445, 361, 486` |
| tekst, pomiar szerokości, grubość, wyrównanie, polskie znaki | `R/raster/text/mod.rs:445, 433, 391`; zmierzone w `c-panele-wgpu.png` |
| zawijanie wierszy, cień, układ etykiet HTML (tylko 4 stałe wzory) | `R/labels/layout.rs:330, 372-529`, `R/labels/paint.rs:93` |
| ikona SVG w zadanym kolorze, portret JPG w kole | `R/raster/image/svg.rs:140, 223`, `R/units/overlay/emblem.rs:206` |
| płótno jako tekstura na ekranie, pamięć tekstur między klatkami | `R/gpu/sprites.rs:229`, `R/gpu/draw.rs:2008` |
| trafienie kursorem w plakietkę | `src-tauri/src/gpu3d/plate_pick.rs:48, 141` (plakietki świata, nie panele) |

## 3. Czego brakuje (17 nowych elementów)

1. Warstwa ekranowa w pikselach okna. Musi być po `WindowFrame::draw` (`src-tauri/src/gpu3d/present.rs:356`): klatka mniejsza niż okno jest rozciągana, więc panele narysowane w klatce rozmyłyby się przy niższej jakości.
2. Układ paneli: odstępy, kolumny, zakotwiczenie do krawędzi, szerokości zależne od okna.
3. Odstęp liter (`letterSpacing` celowo nieobsługiwany: `R/raster/text/mod.rs:10`).
4. Wiersz tekstu o kilku kolorach i grubościach.
5. Gradient promieniowy (nieobsługiwany: `R/raster/mod.rs:14`).
6. Medalion z pierścieniem HP.
7. Przycisk ze stanami.
8. Przełącznik.
9. Okienko ustawień zamykane klikiem obok.
10. Podpis i karta po najechaniu.
11. Lista przewijana.
12. Trafianie w panele przed kamerą i jednostkami, z trzymaniem przeciągania.
13. Minimapa z terenem zapamiętanym między klatkami.
14. Klik i przeciąganie minimapy sterujące kamerą.
15. Teksty `locales/*.ftl` użyte przy rysowaniu w Ruście.
16. Rozmycie obrazu 3D pod panelem (`backdrop-filter: blur(6-8px)`, TH:293, 310, 343, 1652).
17. Kształt kursora nad przyciskiem.

Kroje pisma: `Segoe UI` i `Georgia` nie są dołączone. Renderer użyje Liberation (`R/raster/text/fonts.rs:138`), a web na Windows prawdziwych krojów, więc teksty będą miały inne szerokości.

## 4. Szacunek pracy (SZACUNEK, nie pomiar)

| Rozwiązanie | Tematy AutoBot |
|---|---|
| c) | **8**: warstwa i trafianie (1, 12, 17); układ i kontrolki (2-5, 7); teksty i panele boczne (15); pasek górny (6); ustawienia i podpowiedzi (8-10); minimapa i tempo (13, 14); stan oddziałów (11); rozmycie i jakość (16) |
| b) | **6**: okno paneli z położeniem, obszarem i fokusem (Linux); to samo na Windows z próbą natywną; stan bitwy dla okna oraz panele boczne i pasek górny; minimapa i tempo z komendą kamery; stan oddziałów, ustawienia, „Wycofaj”; karta oddziału pod kursorem |

**Oba wiersze obejmują te same panele, także kartę oddziału pod kursorem:** w c) w temacie „ustawienia i podpowiedzi” (element 10), w b) jako osobny, szósty temat. W b) najechanie wykrywa okno `map3d`, a karta jest w oknie HTML. Trzeba więc przesyłać jej treść i położenie kursora, trzymać ją poza obszarem wejścia, a bez kompozytora przy każdym ruchu zmieniać kształt okna. Opóźnienia takiej karty nie zmierzono (N).

Jedna różnica zakresu: rozmycie obrazu 3D pod panelem (element 16) liczy tylko c), bo w b) raczej nie da się go zrobić (N). Unoszących się liczb obrażeń nie liczy żaden wiersz.

W b) gotowe są już `ui/postBattleSummary.ts`, `ui/battleHudTheme.ts`, portrety, ikony i funkcja `t` (`src-tauri/frontend-v2/src/ui/`, `src/i18n`).
