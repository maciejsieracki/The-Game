# TRIAGE — stare pozycje „STATUS: OTWARTE” (sierpień–wrzesień 2026)

BAZA: origin/main `7b6d0abd0` · dowody: `git log origin/main` (SHA podane) i kod `gra/src` na tej bazie.
Zakres: pozycje z dat 2026-08 i 2026-09 (listopad–grudzień pominięte wg dispatchu).
Legenda werdyktów: **Z** zamknięte (dowód) · **G** wciąż otwarte jako błąd gry (kandydat) · **P** pytanie/decyzja właściciela · **O** odrzucone/nieaktualne · **N** nie rozstrzygnięte (czego brakuje).

Rewizja 2 (obrona, runda 1): korekta SHA `6453fccb5` → `6fccb5688`; cztery pozycje G z rundy 1 zamknięte dowodami (Z); dopisano pozycje wskazane w zarzucie 6; dwie pozycje Z (P-KONIEC-TURY, P-BITWA-PODSUMOWANIE) przeniesiono do N wg zarzutu 7.

## Tabela

| ID | data | werdykt | dowód | następny krok |
|---|---|---|---|---|
| P-KOLOR-SUROWCE-MIASTO-VS-MAPA(-Q1) | 08-09 | Z | 0f3c0fb1a (09-07), rejestr 083f3ec4d | — |
| KONTROLA §0c / AUDYT C-030 / Audyt 08-10 / Audyt 08-13 | 08-09..08-13 | Z | rejestr, 9ad5d3ed8, 08907 (naprawa formatu) | — (proces) |
| R-EPOKA-KAMIEN-PALEOLIT-NEOLIT | 08-10 | P | brak commitów realizacji w logu | ABC przed implementacją (nowa funkcja) |
| Status 4 tematów / hasło „raport” (08-10) | 08-10 | Z | raport historyczny, tematy zamknięte wg rejestru | — |
| BATCH PLAYTESTU 08-11 (12 zgłoszeń) | 08-11 | Z | każde zgłoszenie z tej listy ma commit: patrz pozycje poniżej | — |
| P-EMPIRE-PANEL-SUWAKI-DUPLIKOWANE | 08-12 | Z | 469f3152e, a2f4d5357 | — |
| P-SUROWCE-KOLEJNOSC-KART | 08-12 | Z | 9594e4aca, 5448eb515 | — |
| P-ARMIA-CHIP-PELNE-JEDNOSTKI | 08-12 | Z | b32b52ea1 | — |
| P-MOC-BALANS-WAGI + P-MOC-PODZIAL-WIDOK (+ DOPRECYZOWANIE) | 08-12 | Z | deccc6b49 | — |
| P-PRODUKCJA-BUDYNKI-WYBUDOWANE-PRAWA-KOLUMNA | 08-12 | Z | 7ae5d8f8a, 4e62c4f6a | — |
| P-EPOKA-PRZEJSCIE-CZY-PER-CYWILIZACJA | 08-12 | N | brak werdyktu; obawa/prośba o sprawdzenie bez śladu odpowiedzi | recon (bez zmiany gry) lub zamknięcie z dowodem |
| P-CUDA-NIE-BLOKUJA-PRZEJSCIA-EPOKI | 08-12 | P | recon zakończony 697cb0faa; ABC R-EPOKA-CUD-ZAKRES-Q1 zadane, brak odpowiedzi w logu | czeka na odpowiedź właściciela (nie ponawiać bez zmian) |
| P-PORZADEK-PANEL-CZYTELNOSC-ROZBICIE | 08-12 | Z | 3dc9d650d, 3b851610f | — |
| P-MIASTO-DOMYSLNY-PODZIAL-POL-ZYWNOSC | 08-12 | Z | 8a3a3d297 | — |
| R-ZUZYCIE-SUROWCOW-OBYWATELE-PROD-Q1 (decyzja: wartości bezwzględne) | 08-12 | Z | ecbddda8e, 1208eb6cf, 135681790 | — |
| P-BARBARZYNCY-USUWANIE-SEMANTYKA-Q1 | 08-12 | Z | 6fccb5688 (reimplementacja wg ECHO; korekta SHA z 6453fccb5, które nie istnieje) | — |
| P-PERF-BUILDSCENE-TRY-FINALLY | 08-12 | Z | 6524474d8 | — |
| P-PERF-SCENE-STYLEDOVERLAYS-WYCIEK | 08-12 | Z | 0caaec93f (przodek 7b6d0abd0; `gra/src/render/scene.ts:2215` woła `disposeMergedDecor` dla `styledOverlays`; Evaluator PASS-WITH-NOTES; test merge-decor-no-regress 30/30) | — (była G w rundzie 1) |
| P-UMOWA-SUROWCOW-TECH-CHIP-NADAL-WYBIERALNY (-PO-DODANIU) | 08-13 | Z | 684d646ca, aa096c73d (Evaluator R2 PASS-WITH-NOTES, temat zamknięty), 35d1d2e1a (FALA 276), e6ebd8901 | — (była G w rundzie 1) |
| P-MILET-ATENY-PRACOWNICY-NA-CUDZYM-HEKSIE | 08-13 | Z | e6ebd8901 (stempel skorygowany na ZAMKNIĘTE; recon: brak regresji), 7b8034866 (Evaluator PASS-WITH-NOTES), 46f9763e1, 47a2e1ff8, c438af753 (FALA 280: reconcile przy zmianie właściciela, load i w panelu) | — (była G w rundzie 1) |
| P-OKOLICA-DUBLOWANIE-HEKSA-MIEDZY-MIASTAMI | 08-13 | Z | 35d1d2e1a (FALA 276: dublowanie heksów domknięte, centrum obcego miasta wykluczone, najbliższe miasto wygrywa sporne pola, panel zgodny z silnikiem), 9077e9405, 47a2e1ff8 | — (była G w rundzie 1) |
| P-PANEL-MIASTO-NIECZYTELNY-PRZY-PRZYBLIZENIU | 08-13 | Z | 67cc36fd1 (Rejestr: Evaluator PASS-WITH-NOTES, temat zamknięty), 4b9eab58b | — |
| P-PANEL-MIASTO-OBYWATELE | 08-16 | Z | 6366e81e3 | — |
| P-NEWGAME-KREATOR-TOOLTIP-INFO-NIE-DZIALA | 08-14 | Z | ab8c180de (runda 2, SCOPE_SELECTOR) | pytania (b)/(c) z 08-15 do sprawdzenia przez właściciela |
| P-TOOLTIP-CIV-UNIT-PANEL-SCOPE-MARTWY | 08-16 | Z | 46ebea846 | — |
| P-ZASOBY-IMPERIUM-REKRUCI-STARY-WIDOK | 08-14 | Z | f536b7927 (routing chipa Rekruci do Armii) | — (backlog Faza 3+ zamknięty przez fix) |
| P-MENU-ESCAPE-NIEPELNOEKRANOWE | 08-14 | Z | c3a5652ca, 4fc770ee4 | — |
| P-KONIEC-TURY-ZDARZENIA-NACHODZA-NA-SIEBIE | 08-14 | N | commity a7de65b0e („Sekwencjonowanie modali końca tury”, ID w temacie) i 136fefbb3 (naprawa N1 runda 2); brak werdyktu Evaluatora zamykającego temat (przeniesione z Z wg zarzutu 7) | werdykt Evaluatora lub reprodukcja w przeglądarce (NIE ZMIERZONO) |
| P-OKOLICA-TRYB-RECZNY-W-STARYM-ZAPISIE | 08-14 | Z | 1d983d05f | — |
| P-BITWA-ATAK-DYSTANSOWY-MAPA-SWIATA-NIE-DZIALA | 08-14 | Z | 4dcb2f4f9, 62c022c57, werdykt 42f0233b0 | — |
| P-BITWA-ATAK-MIASTO-STOS-MIESZANY-REPREZENTANT | 08-14 | Z | a6087c7f6 (korekta statusu, 09-11) | — |
| P-BITWA-PODSUMOWANIE-NIGDY-NIE-WIDOCZNE | 08-14 | N | kod odczytany: battleScene.ts:11178-11186 (`_hideEndDetails` ogranicza `hidePostBattleSummary` do `_battleStatsOpen`); brak testu i brak werdyktu Evaluatora; przeniesione z Z wg zarzutu 7 | test lub reprodukcja w przeglądarce (NIE ZMIERZONO) |
| P-BITWA-SCENA-REJESTRACJA-PRZED-WYJATKIEM | 08-14 | Z | kod: battleScene.ts:3632-3637 (`markBattleSceneOpen` po pełnej konstrukcji) | — |
| P-BITWA-ATAK-DYSTANSOWY-TELEPORT-Q1 | 08-16 | O | a2158881f „zamknij — nieaktualne” (08-21) | — |
| P-BITWA-ATAK-DYSTANSOWY (cofnięcie/wejście/egzekucja) | 08-16 | Z | 189b2b0fe (zamknięcie, 4 rundy), 3f6a20213 | — |
| P-AI-PANSTWA-MIASTA-REKRUTACJA-JAKO-BUDYNKI | 08-16 | P | ponowne zgłoszenie a6884622b (08-17) + pytanie o inne AI; brak wdrożenia | decyzja właściciela: czy zmienić także AI-państwa |
| P-AI-BRAK-SCIEZKI-ZDOBYCIA-MIASTA-ADIACENCJA | 08-16 | Z | eaa2ad3b9 (integracja 09-06) | — |
| P-DYPLO-BILANS-GATE-NIESPOJNY(-N-E1-REPRODUKCJA) | 08-16 | Z | e5ab99650, c94de5c8e, nawrót 08-29 (b060f3213) zaadresowany: e253e64a6 (09-03) | — |
| P-PERF-SPOWALNIANIE-SESJA-DLUGA-Q1 | 08-16 | Z | 9c579ff61, ff6dda1c3 (ZAMKNIĘTE 09-03) | — |
| P-KOPALNIA-PODSWIETLENIE-KOSMETYKA | 08-17 | Z | f5cf982aa (N2/N3/N5/N6) | — |
| R-SUROWCE-12-PROPOZYCJA-WZGORZA-GORY-Q1 | 08-17 | P | propozycja projektowa; brak realizacji w logu | decyzja właściciela (kierunek projektowy) |
| R-PLATFORMA-DESKTOP-ROADMAP-Q1 | 08-17 | P | decyzja strategiczna, wstrzymana | decyzja właściciela (kierunek) |
| P-AUDYT-STATUS-OTWARTE-REGEX-SLEPOTA | 08-16 | Z | 9ad5d3ed8, 08907 | — |
| P-DESIGN-11-ZAKLADEK-DROBIAZGI | 08-16 | Z | 64cfbe315 (ZAMKNIĘTE 09-07) | — |
| P-KONIEC-TURY-DYPLOMACJA-MYLACY-NAGLOWEK | 08-14 | Z | 7b02eb2dc | — |
| R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 | 08-27 | P | runda 5 integracja (1e0cf7f81, 81b074871): „nie domyka się bez decyzji właściciela (Z-1, FC-1)” | odpowiedź na Pytania 3/4 (brak w logu) |
| P-DYPLO-DWA-TESTY-CZERWONE-ZASTANE-Q1 | 09-03 | Z | bdc027185, b869de977 | — |
| P-IZOLACJA-DWOCH-PISARZY-JEDEN-WORKTREE | 09-05 | Z | reguła zastosowana (proces), a0a5413b2 | — |
| P-BUDYNKI-TRZY-NIESPOJNOSCI-IKON-I-BUNDLA | 09-05 | Z | 7ac340c12, 9a49e1435 | — |
| P-ENTITYCARD-CIVPEDIA-KLIK-MARTWY-Q1 | 09-06 | Z | 7d507ed65, 94b5f6097 | — |
| R-AI-PARYTET-EPOKA-I-TECHNOLOGIE-Q1 | 09-06 | P | znalezisko 446770ddb; stempel: „nie dispatchować bez sygnału właściciela” | czeka na sygnał właściciela |
| R-AI-PARYTET-AUDYT-GLEBOKI-Q1 (l. 32465) | 09-06 | P | e48bed605: granica nienaruszalna par. 9 poz. 11 + temat do głębokiego audytu; stempel: „świadomie ODŁOŻONY przez właściciela” | nie dispatchować bez decyzji właściciela |
| P-ZNACZNIK-POWER-HUD-CIV-EMBLEM (l. 21000; cytat l. 22065) | 08-14 | Z | nagłówek l. 21000: STATUS: ZAMKNIĘTE; commit d2dd4b894; wzmianka „OTWARTE” l. 22065 to cytat w notatce Evaluatora | — |
| P-PROMOCJA-FRONT-RESET-POSTEPU-Q1 (l. 16119; nagłówek l. 16009) | 08-13 | Z | ECHO B (l. 16754), finalne zamknięcie po 5 rundach l. 17533 „TEMAT ZAMKNIĘTY OSTATECZNIE”; commit 410825e24 | — |
| P-BARBARZYNCY-KRAZENIE-NIEBRONIONE-Q1 (l. 16244) | 08-13 | Z | ECHO A (l. 16769, zdezaktualizowane 09-06), naprawa zintegrowana (l. 16775) | — |
| hex tooltip droga_brukowana / irygacja (l. 22837; FAIL rundy 3) | 08-14 | Z | FALA 280 c438af753 („tooltip heksu rundy 3-5 irygacja/droga/stadnina/kopalnia cyny”); commit ec089e9a to wersja przed naprawą | — |
| remis szturmu (l. 24268; FAIL 51a32fe6) | 08-14 | Z | 51a32fe63 (komunikat poprawiony: oblężenie zniesione), a159af843 (remis zawsze kończy oblężenie), 23ca0a3db (Evaluator PASS-WITH-NOTES), c438af753 (FALA 280) | — |
| MIASTA-ARMIE-PANEL-LEWY (l. 20947; „czeka na potwierdzenie Macieja” w nagłówku) | 08-14 | Z | rejestr 811a27751 („poprawnie wdrożone”), 0415f258c, 8499ec471 (Evaluator PASS-WITH-NOTES) | potwierdzenie właściciela, jeśli wymagane (nagłówek nieaktualny) |
| P-MAPGEN-PANGEA-COASTRATIO-PROG | 08-? | N | „odblokowanie tymczasowe SCALONE”; próg testu (dług testowy, nie decyzja gry) | orkiestrator: dług testowy |

## Lista kandydatów błędów gry (G)

Po rewizji 2 brak pozycji G. Cztery kandydaty z rundy 1 (P-MILET-ATENY-PRACOWNICY-NA-CUDZYM-HEKSIE, P-UMOWA-SUROWCOW-TECH-CHIP-NADAL-WYBIERALNY, P-OKOLICA-DUBLOWANIE-HEKSA-MIEDZY-MIASTAMI, P-PERF-SCENE-STYLEDOVERLAYS-WYCIEK) mają dowody naprawy na main i przeszły do Z. Nie zakładać dla nich tematów R-WEB-*.

## Pytania do właściciela (P)

- P-CUDA-NIE-BLOKUJA-PRZEJSCIA-EPOKI (ABC R-EPOKA-CUD-ZAKRES-Q1, zadane 08-12, bez odpowiedzi w logu).
- P-AI-PANSTWA-MIASTA-REKRUTACJA-JAKO-BUDYNKI (czy także AI-państwa).
- R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (Pytania 3/4 po rundzie 5).
- R-EPOKA-KAMIEN-PALEOLIT-NEOLIT (ABC przed implementacją), R-AI-PARYTET-EPOKA-I-TECHNOLOGIE-Q1 (wstrzymane), R-AI-PARYTET-AUDYT-GLEBOKI-Q1 (odłożone), R-SUROWCE-12 i R-PLATFORMA-DESKTOP (kierunki).

## Uwagi

- NIE_ZMIERZONO: żadna pozycja nie została odtworzona w przeglądarce; werdykty Z opierają się na commitach, rejestrze i kodzie na origin/main (SHA podane).
- Liczba trafień `grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE'` na bazie 1f9470687 = 74 (zweryfikowane liczeniem linii). Raport operatora (73) był o jeden za mało; wartość 87 z dispatchu nie została odtworzona i pozostaje niewyjaśniona.
- Pokrycie: tabela obejmuje pozycje z zarzutów oraz główne pozycje z sierpnia–września. NIE wszystkie 74 linie-nagłówki zostały sprawdzone pojedynczo; pełne pokrycie wymaga kolejnego przejścia (nie zamknięte w tej rundzie).
- Pozycje „zgłoszenie” z 08-12..08-16 wymagają jednoznacznego potwierdzenia w kodzie przy dispatchu naprawy.
