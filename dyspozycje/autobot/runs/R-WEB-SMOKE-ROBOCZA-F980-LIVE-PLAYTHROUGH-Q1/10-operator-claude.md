# R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK
DOMAIN: GAME (weryfikacja na żywo, bez zmian kodu gry)
TEMAT: R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1
GOAL: przejść w headless Chromium zbudowany bundle origin/main jak gracz (kreator, start, 25 tur, zapis/wczytanie, bitwa), raportować co działa i nie działa, z zrzutami i logiem konsoli.
BAZA: 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main, ROBOCZA 3a5cd8fa). Kod gry nietknięty (gra/ bez zmian; `git status` czysty poza katalogiem runu).
ZMIANY-COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1/` (raport, wynik.json, zrzuty, harness). Commit: patrz sekcja SHA w odpowiedzi strukturalnej.

## Środowisko i build
- `npm ci --ignore-scripts` w gra/ (worktree), build poza repo: `npx vite build --outDir <scratchpad>/bundle` (NIE `npm run build`, zgodnie z zakazem). Bundle: index.html 17 839 kB + audio-pack-1/2/3 (razem ~109 MB), build OK w 20,1 s.
- Chromium: `tools/_chrome-path.cjs` (resolveChromePath), headless, swiftshader.
- Przebieg tylko w viewport 1920x1080. Wariant 1366x768: NIE ZMIERZONO (nie wykonano).

## Tabela kroków (wynik jednego przebiegu, 1920x1080)

| Krok | Wynik | Uwagi / zrzut |
|---|---|---|
| Menu startowe, „Rozpocznij grę” | OK | — |
| Kreator krok 1 (intro) | OK | `krok1-epoka` (nazwa pliku historyczna) |
| Kreator krok 2 (Epoka Startowa) | OK | — |
| Kreator krok 3 (Wybór Cywilizacji) | OK (DOM) / NIE ZWERYFIKOWANO wybór | klik „Grecy” wykonany w DOM; w jednym wcześniejszym przebiegu podsumowanie kroku 4 pokazało „Rzymianie” — rozbieżność NIE ZBADANA |
| Kreator krok 4 (Ustawienia Rozgrywki) | OK | „Przywróć domyślne” obecne; „Szczegółowość świata” w modalu „Zaawansowane” (OK) — `krok4-ustawienia.png`, `krok4-zaawansowane.png` |
| Siatka ustawień: karty równej wysokości (FALA 978) | NIE ZMIERZONO | nie mierzono wysokości kart |
| „Przywróć domyślne” | ZMIERZONO-KLIK | klik wykonany; efekt na wartości NIE ZWERYFIKOWANY — `krok4-przywroc.png` |
| Napis o limicie rywali w Kamieniu (FALA 970/Q104) | NIE ZMIERZONO | wymaga epoki Kamienia z dużym/ogromnym limitem — nie wybrano |
| Generowanie świata (Standardowy, Kontynenty, 7 cywilizacji) | OK | 53 s od „Rozpocznij grę” do gotowości świata (wall clock, pomiar jednorazowy) |
| Założenie stolicy | OK (przez hak testowy) | `foundPlayerStartCity()` — harness, nie klik na mapie |
| Przełącznik „Korzystaj z zapasów” włączony (FALA 979) | NIE ZMIERZONO | nie otwierano panelu zasobów; sonda DOM nie znalazła elementu |
| Tury 1–4 | OK | czas tury (klik → zmiana numeru tury): 4,8 s; 7,8 s; 8,9 s; 7,6 s; błędy konsoli w tych turach: 0 |
| Tura 5 | BLOKADA (przerwanie przebiegu) | po 141 s przycisk „Zakończ turę” nieaktywny; na ekranie otwarta karta technologii „Twoja cywilizacja opanowuje obróbkę drewna” (przyciski Zamknij / Otwórz drzewo) oraz panel „1 WYMAGA DECYZJI: Produkcja: Ateny — kolejka pusta, wybierz budynek” — `blokada-tura5.png` |
| Tury 6–25 | NIE ZMIERZONO | przebieg przerwany w turze 5 |
| Zapis → wczytanie ze slotu UI (po 10 turach) | NIE ZMIERZONO | nie dotarto do tury 10 |
| Panel miasta rywala, składnik „Cywilizacja” (FALA 977) | NIE ZMIERZONO | — |
| Bitwa w scenie (atak na barbarzyńcę/rywala) | NIE ZMIERZONO | — |

Log konsoli (przebieg, do momentu przerwania): 0 błędów `console.error`, 0 `pageerror`.

## Kandydaty błędów gry (priorytet, bez poprawiania kodu)

1. (P1, DO WERYFIKACJI — może być zamierzone) Gracz nie może zakończyć tury, gdy po karcie technologii pojawia się decyzja „Produkcja: kolejka pusta”, a karta technologii pozostaje na ekranie. Skutek dla gracza: „Zakończ turę” wyszarzone bez czytelnego powodu w samym przycisku. Do rozstrzygnięcia: czy blokada jest zamierzona (wymóg wyboru budynku) i czy komunikat wskazuje, co zrobić. Zrzut: `pomiary/1920x1080-blokada-tura5.png`.
2. (P2, NIE ZWERYFIKOWANO) Rozbieżność wyboru cywilizacji w kreatorze (Grecy kliknięty w DOM, w jednym przebiegu podsumowanie pokazało „Rzymianie"). Skutek: gracz może grać inną cywilizacją niż wybrał. Do sprawdzenia ręcznym przebiegiem kreatora z odczytem podsumowania.
3. (P3, metodyczne) Harness nie obsługuje decyzji produkcji ani karty technologii — przebieg przerywa się w turze 5. To ograniczenie skryptu, nie gry; kolejny przebieg wymaga obsługi tych przycisków w UI.

## Zrzuty i surowe dane
- `pomiary/` — 9 zrzutów PNG (krok 4, zaawansowane, przywróć, start-stolica, tura5, blokada-tura5, koniec-25 — stan po przerwaniu w turze 5, nie koniec 25 tur).
- `pomiary/wynik-1920x1080.json` — surowe kroki, tury, czasy, konsola.
- `pomiary/playthrough-harness.cjs` — skrypt harnessu (poza gra/, bez zmian w grze).

## Blokady i ograniczenia
- Brak pełnych 25 tur, zapisu/wczytania, bitwy, panelu rywala, przełącznika zapasów i wariantu 1366x768 — NIE ZMIERZONO.
- Zasada testowania „maksymalny poziom” (suwaki/trudność): przebieg wykonano na ustawieniach standardowych kreatora, nie maksymalnych; maksimum nie było celem tej rundy, bo przebieg nie wszedł w tury 6+. Do powtórki na maksimum (Trudny, Duży, ogromne rzeki) wymagany kolejny przebieg.
- Zasada: „przycisk Zakończ turę” nie był klikany przy aktywnej decyzji; nic nie wymuszano hakami stanu (poza założeniem stolicy przez hak testowy, który jest standardowym elementem harnessu).

## RUNDY
1/5 (zużyta). Kolejna runda: obsługa decyzji produkcji i karty technologii w skrypcie, przebieg 25 tur na maksimum, zapis/wczytanie slotem, bitwa, 1366x768.

## NASTĘPNY KROK
Runda 2 (Operator Haiku): dopisać obsługę „WYMAGA DECYZJI” (wybór budynku w kolejce) i zamykanie kart technologii w harnessie; przejść 25 tur; zmierzyć zapis/wczytanie po turze 10; dodać bitwę i 1366x768. Kandydat 1 wymaga osobnej decyzji właściciela, jeśli okaże się niezamierzony.

DEPLOY/PUSH: NIE WYKONANO
