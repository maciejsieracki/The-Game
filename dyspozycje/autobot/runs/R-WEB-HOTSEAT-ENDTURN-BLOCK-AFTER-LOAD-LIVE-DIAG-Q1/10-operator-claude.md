# R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1 — raport Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo + diagnoza; zero zmian w gra/)
TEMAT: R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1
GOAL: (1) ustalić, dlaczego po wczytaniu zapisu w hot-seat „Zakończ turę” bywa zablokowane i czy to błąd, czy zamierzona blokada; (2) potwierdzić na żywo, że po zapisie w połowie rundy i wczytaniu nie powtarza się tura fotela 1.
BAZA: 1694242a94b489b28aaebc0a30969c8197803f2d (origin/main; HEAD worktree = ta baza).
ZMIANY-COMMIT: tylko `runs/R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1/**` (harness `pomiary/measure.cjs`, wyniki `pomiary/wynik-*.json`, dwa zrzuty PNG, ten raport). gra/ bez zmian. `npm run build/dev/export-data` nie uruchamiano; build tylko `vite build --outDir /tmp/hsdiag-dist` (poza repo), sprzątnięte po pracy.
DEPLOY/PUSH: NIE WYKONANO

## 1. Metoda

- Harness: `pomiary/measure.cjs` (Playwright, Chromium headless, viewport 1920×1080, dpr 1), oparty na działającym `measure.cjs` z R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1. Ziarno 4242, kreator: fotel 1 Grecy, fotel 2 Rzymianie, dystans „Blisko”, dwóch ludzi (humanOwnerIds [0, 49]).
- Serie: **A** = zapis na granicy rundy (początek tury 3, aktywny fotel 1), **B** = zapis w połowie rundy (fotel 1 zakończył turę 3, aktywny fotel 2), **C** = kontrola bez zapisu i wczytania. Po wczytaniu gra przechodzi tury, aż tura > 6 (T7 jako koniec).
- Każde „Zakończ turę” liczone jako przejście, jeśli zmieniła się tura lub aktywny fotel. Przy blokadzie: pomiar czasu oczekiwania na aktywny przycisk, prawdziwy klik myszą (komunikat gry), wpisy `[EndTurn] blocked: …` z konsoli, DOM okien.
- Przy wczytaniu: `window.__truceTestDebug.saveForTest/loadForTest` (slot `hsdiag-<seria><nr>`), porównanie tury, aktywnego fotela i listy foteli przed/po.
- Wersja harnessu: runy A1–C3 wykonane wcześniejszymi wersjami (bez automatycznego zamknięcia karty odkrycia przed klikiem i bez czekania ≤60 s na przycisk); **A4, B4, C4 — wersja końcowa** (dane poniżej z tych runów są najwiarygodniejsze). Plik `measure.cjs` w repo jest wersją końcową.
- Nie zmieniano ustawień kreatora poza wymienionymi. **Maksymalnych ustawień (ZASADA TESTOWANIA) NIE ZMIERZONO**: scenariusz użył domyślnych suwaków kreatora (poza dwoma foteli i dystansem), bo wymagałoby to osobnej pracy nad kreatorem; to jest luka tego raportu.
- Uwaga do dispatchu: w kodzie nie istnieje symbol `endTurnBlockers`. Odpowiednikiem jest łańcuch warunków w `canPlayerInitiateEndTurn` (`gra/src/main.ts` ~44118–44215), a jego powód pokazuje log `[EndTurn] blocked: …` (wywołanie nie-quiet przy kliku).

## 2. Tabela przebiegów

Legenda: „load” = wczytanie zgodne (tura, aktywny fotel, lista foteli); „karta” = blokada kartą odkrycia technologii (`wood-tech-pilot`), liczba zdarzeń; „zamk.” = karta zamknięta przyciskiem „Zamknij” przed kliknięciem; „T7” = dotarcie do końca pomiaru (tura > 6).

| przebieg | seria | zapis | load (tura/fotel/foteli) | karta odkrycia (zdarzenia) | ostatnia tura | koniec |
|---|---|---|---|---|---|---|
| A4 | A | granica rundy T3 fotel 1 | zgodne | 1 (zamk.) | T7 | T7 |
| B4 | B | połowa rundy T3 fotel 2 | zgodne | 1 (zamk.) | T7 | T7 |
| C4 | C | — (kontrola) | — | 2 (zamk.) | T7 | T7 |
| A1–A3 | A | granica rundy T3 | zgodne (3/3) | 1 / 1 / 1 | T5 | blokada karty, wersja starsza |
| B1–B3 | B | połowa rundy T3 | zgodne (3/3) | 0 / 1 / 1 | T7 / T5 / T4 | B1 T7; B2–B3 blokada karty |
| C1–C3 | C | — | — | 1 / 0 / 1 | T5 / T7 / T5 | blokada karty w C1, C3 |

Wszystkie 8 wczytań (A1–A4, B1–B4) zgodne: po wczytaniu w serii A aktywny jest fotel 1 (tura 3), w serii B fotel 2 (tura 3), a pierwsze kolejne przejście idzie w kolejności fotel 1 → fotel 2 → T4 fotel 1 (A) lub fotel 2 → T4 fotel 1 (B). Dane surowe: `pomiary/wynik-<seria><nr>.json`.

## 3. Wyniki

### 3.1 Co blokuje „Zakończ turę” (hipoteza z dowodem)

- Jedyny blokujący warunek zaobserwowany na żywo to **otwarta karta odkrycia technologii** (okno `wood-tech-pilot`, tekst „Twoja cywilizacja opanowuje …”). Log gry: `[EndTurn] blocked: otwarta karta odkrycia technologii` (`main.ts` 44189–44190, warunek `isTechDiscoveryNoticeOpen()` z `ui/techDiscoveryNotice.ts` 1153). Karta zamykana jest przyciskiem „Zamknij” (`ui/woodTechPilot.ts` 345, `data-close`) lub kliknięciem w tło (`onBackdropClick`).
- Karta pojawia się w tym samym rytmie w serii z wczytaniem i w kontroli (seat 49, tury 4–6). Licznik zdarzeń: A 1/1/1/1, B 0/1/1/1, C 1/0/1/2. **Nie wykazano związku blokady z wczytaniem zapisu.** Zamierzony charakter tej blokady wynika z decyzji Q62=A (ECHO 2026-12-04, „okno zamyka gracz własnym przyciskiem”); wpis komunikatu w pasku dolnym nie był rejestrowany w każdym przypadku — NIE ZMIERZONO w pełni.
- Drugi zaobserwowany blokujący stan: **karta decyzji „Produkcja: <miasto> — Kolejka pusta — wybierz budynek”** (karta „WYMAGA DECYZJI” w panelu bocznym; pasek: „1 karta wymaga decyzji … Blokują zakończenie tury”). Zrzut: `pomiary/zrzut-blokada-karta-decyzji-C1.png`. Zaobserwowano go raz w C1 (tura 5, fotel 2) i raz krótko po wczytaniu w pierwszej wersji B (tura 4, fotel 1; przycisk odblokował się po ok. 15 s bez akcji harnessu — przyczyna NIE ZMIERZONO). Harness nie rozstrzyga tej karty automatycznie (wybór budynku to decyzja gracza); w końcowej wersji nie wystąpiła w A4/B4/C4.
- Dispatch wspominał „Produkcja: Ateny” w zrzucie przebiegu C; w tej rundzie odpowiada to drugiemu typowi blokady (karta decyzji produkcji).

### 3.2 Odpowiedź na K-HS3 („dlaczego po wczytaniu blokuje się”)

- Na żywo **nie wykazano blokady wynikającej z wczytania**: po wczytaniu stan gry jest zgodny (tura, fotel, lista foteli), a blokady występują także w kontroli C bez zapisu, z tą samą kartą odkrycia.
- Mechanizm, który daje „blokadę po wczytaniu” w praktyce: po wczytaniu okno odkrycia technologii lub karta decyzji produkcji jest widoczna na ekranie tuż po załadowaniu (zrzut `zrzut-po-wczytaniu-A4.png`, `zrzut-po-wczytaniu-B4.png`), a przycisk jest nieaktywny, dopóki gracz nie zamknie/rozstrzygnie karty. Wygląda to jak zepsuty koniec tury, choć zgodnie z gate’em jest to zamierzone. Nie jest to błąd w sensie: stan gry po wczytaniu jest poprawny.
- Status: **NIE ZMIERZONO jako błąd gry; brak dowodu na błąd specyficzny dla wczytania.** Zamierzona blokada z czytelnym powodem (karta odkrycia / karta decyzji) — potwierdzona.

### 3.3 K-HS2 (fotel i tura po wczytaniu w połowie rundy)

- **POTWIERDZONE na żywo** (FALA 982 w bazie 1694242a9): po zapisie w połowie rundy (B, aktywny fotel 2, tura 3) wczytanie przywraca aktywny fotel 2 i turę 3; kolejne przejście to fotel 2 → T4 fotel 1, bez powtórki tury fotela 1. W serii A (granica rundy) wczytanie przywraca fotel 1 i turę 3. Zero rozbieżności w 8 z 8 wczytań.

## 4. Testy i bramki

- Brak bramek kodu: zmian w gra/ nie było; nie uruchamiano `npm test`.
- Build do pomiaru: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/hsdiag-dist --emptyOutDir` — OK (index.html 17,84 MB, 3 paczki audio), `npm ci --ignore-scripts` — OK.
- Konsola i pageerror podczas przebiegów: 0 w każdym `wynik.json` (pole `errs`).

## 5. Blokady i luki

- Maksymalne ustawienia kreatora: **NIE ZMIERZONO** (opisane wyżej).
- Karta decyzji produkcji: harness nie rozstrzyga jej automatycznie; w tej rundzie zobaczona raz, nie zmierzona systematycznie.
- Liczba przebiegów: 12 (A 4, B 4, C 4) — powyżej minimum ≥6, ale z dwiema wersjami harnessu; tylko A4/B4/C4 spełniają kryterium „przejście do T6 przy każdej blokadzie” w pełni.
- Blokada karty odkrycia w batchach A1–C3 kończyła przebieg (starsza wersja harnessu). Wersja końcowa zamyka kartę „Zamknij” przed kliknięciem.

## 6. Hipoteza przyczyny (dowód)

- Przyczyna blokady „Zakończ turę” zaobserwowanej w tej rundzie: otwarte okno karty odkrycia technologii (warunek `isTechDiscoveryNoticeOpen`, `main.ts` 44189–44190) albo nierozstrzygnięta karta decyzji produkcji. Oba to zamierzone gate’y z czytelną podpowiedzią (karta/pasek „Blokują zakończenie tury”).
- Wczytanie zapisu nie jest przyczyną (dowód: 8 wczytań zgodnych; blokady w kontroli C z tą samą kartą).

## 7. Uwagi dla orkiestratora

- Warto rozważyć osobny temat **UX** (nie błąd): karta odkrycia technologii blokuje koniec tury, a jej przycisk „Zamknij” jest na dole karty, poza widokiem przy krótkim oknie. Do decyzji właściciela (pytanie ABC, wpływ na grę: tempo tury), nie do poprawki bez decyzji.
- Harnessu nie integrować z main: jest pomiarowy, w runs/.
- Pytanie do właściciela, jeśli chce dalszej diagnozy: czy karta produkcji „Kolejka pusta” po wczytaniu powinna blokować koniec tury (w pierwszej wersji B pojawiła się przejściowo).

## 8. Rekomendacja i następny krok

- K-HS3: zamknąć jako „blokada zamierzona (karta odkrycia / karta decyzji), nie związana z wczytaniem”; ewentualnie pytanie ABC o UX karty odkrycia (wpływ na tempo gry).
- K-HS2: zamknąć jako POTWIERDZONE na żywo.
- NASTĘPNY KROK: orkiestrator decyduje o pytaniu ABC (UX karty odkrycia i karty „Kolejka pusta”); wznowienie pomiaru z maksymalnymi suwakami kreatora (ZASADA TESTOWANIA) jako osobny temat.

## 9. Pliki

- `dyspozycje/autobot/runs/R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1/pomiary/measure.cjs` — harness.
- `…/pomiary/wynik-A1.json` … `…/pomiary/wynik-C4.json` — surowe wyniki kroków (12 przebiegów).
- `…/pomiary/zrzut-blokada-karta-decyzji-C1.png`, `…/pomiary/zrzut-po-wczytaniu-A4.png`, `…/pomiary/zrzut-po-wczytaniu-B4.png`.
