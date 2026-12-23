# Operator r1

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223
GOAL: każdy wyzwalacz fokusu, którego panel ma dziś komplet danych, działa w grze od kliknięcia lub klawisza do przesunięcia kamery 3D, jak w web
ZMIANY/COMMIT: 03391d82aeb352f90984f1e9ef5e5117b4a7738c (kod, testy, tabela); raport w następnym commicie
TESTY: przed 218/218, po 229/229; tsc, i18n, no-logic-imports, npm run check, git diff --check: OK
BLOKADY: brak dla tematu; pozycje bez danych w tabela-montaz.md
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
```

## Wynik

W widoku sesji działają trzy wyzwalacze:

- **Minimapa:** klik przesuwa kamerę 3D na wskazany heks, zoom bez zmian.
- **Lista armii:** medalion po lewej otwiera listę, klik w armię zaznacza ją w Rust i przesuwa kamerę.
- **Spacja:** następna armia z ruchem albo w oblężeniu, w kolejności z web.

Pozostałe wyzwalacze nie mają dziś danych albo robi je okno 3D. `tabela-montaz.md` podaje dla każdego brakujące pole lub komendę i dział.

## Zmiany

- `controller/cameraFocusPanels.ts` (nowy): dane paneli z `render_session` i `get_state`, montaż i usuwanie paneli, Spacja.
- `controller/cameraFocus.ts`: zaznaczenie może być obietnicą, więc kamera rusza dopiero po odpowiedzi Rust. Spacja obsłużona już przez wiersz listy nie przeskakuje dalej.
- `main.ts`: montaż przy każdej budowie widoku sesji, usunięcie starych paneli, odświeżenie po zmianie języka. Dolny margines widoku, żeby jego koniec dało się przewinąć ponad minimapę.
- `locales/{pl,en}/session.ftl`: dwa teksty listy armii, które web ma w `main.ts:8273-8274`.
- `main.cameraFocus.test.mjs` (nowy): 11 testów na prawdziwym `main.ts`.

`onMarchStep` i skok po rozkazie marszu nie są podłączone.

## Dowody

**Testy montażu:** klik lub klawisz w DOM → `gpu3d_input` z `q`, `r` i bez dystansu (web zachowuje zoom). Każda akcja daje jeden skok, także po założeniu miasta, wczytaniu i nowej grze.

**Mutacje:** 15 prób, 13 czerwonych, w tym usunięcie montażu, minimapy, klawisza i wyboru armii. Dwie zielone:

- usunięcie `unmount()` w samym `mount()`: to samo robi wcześniej `presentSession`; gdy panele nie są usuwane wcale, pada 6 testów,
- drugi nasłuch Spacji: strażnik `defaultPrevented` i tak przepuszcza tylko jeden skok.

**Żywy Chromium:** zbudowany frontend i prawdziwy silnik Rust za atrapą `__TAURI__`, nowa gra z kreatora, mapa 168×120. Okno 3D było tylko rejestrowane, bez natywnego uruchamiania.

| Akcja | `gpu3d_input` |
|---|---|
| Spacja przed założeniem miasta | nic |
| Klik w środek minimapy | `focusHex 85,62` |
| Klik w armię po jej ruchu ze 118,62 | `focusHex 119,62`, zaznaczona jednostka 1 |
| Spacja, także po kliknięciu myszą „Zapisz grę” | `focusHex 119,62` |
| Spacja na kontrolce wybranej klawiszem Tab | nic, działa sama kontrolka |
| Minimapa i Spacja po wczytaniu | po jednym skoku |

W tej grze gracz miał jedną armię, więc przejście między kilkoma armiami sprawdza tylko test jsdom.

Pliki w `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223/`:

- `2-po-zalozeniu.png`: minimapa i medalion armii
- `4-armia-zaznaczona.png`: lista z zaznaczoną armią
- `5-angielski.png`: panele po zmianie języka
- `6-koniec-widoku.png`: koniec widoku nad minimapą
- `live.mjs`, `live.log`: skrypt i zapis przebiegu
- `mut.py`, `mut.log`: mutacje

## Uwagi

1. **Jasność odkrytych pól minimapy (0,175)** to stała rysowania z web (`game/visibility.ts:31`), wpisana we froncie. Most jej nie podaje; `NewGameCatalogConstantsDto` mógłby ją dodać (D3).
2. **Medaliony bez paneli** (miasta, nauka, dyplomacja, budowa) są ukryte. Medalion armii stoi w miejscu z web, więc nad nim jest pusto.
3. **Minimapa nie ma ramki kamery**, bo pozycja kamery okna 3D nie dociera do frontu (D2-14).
4. **Ruch w oknie 3D nie wysyła zdarzenia do `main`.** Lista armii i Spacja pobierają świeży stan same, minimapa odświeża się przy otwarciu listy i przebudowie widoku. Front nie wie też o trwającej animacji ruchu, przy której web blokuje Spację.
5. **Dwie różnice od web przy Spacji:** kontrolka wybrana klawiszem Tab zachowuje ją dla siebie (inaczej przyciski widoku sesji przestałyby działać z klawiatury), a na wierszu listy wybiera tylko tę armię (web od razu przeskakuje do następnej).
6. **Panele zasłaniają część tekstu widoku sesji** przy szerokości 1280, bo leżą jak w web nad mapą, a pod nimi jest dziś widok tekstowy. Treść można przewinąć.
7. **Nowy test nie jest w CI:** `frontend-v2.yml` ma listę plików i jest poza allowlistą (D5).
8. **`clear_selection` nie ma w `bridgeTypes.ts`** (poza allowlistą), dlatego typ komendy jest w nowym module (D3).
