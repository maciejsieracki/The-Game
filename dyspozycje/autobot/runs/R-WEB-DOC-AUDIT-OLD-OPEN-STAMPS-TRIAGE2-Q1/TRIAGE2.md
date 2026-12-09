# TRIAGE2 — dokończenie triażu starych „STATUS: OTWARTE” (runda 1/5, obrona r1)

BAZA: origin/main `3f56bb51d` (kod gry) · rejestr i PYTANIA-OTWARTE.md czytane z gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` (eksport do pliku roboczego, nie commitowany).
Legenda: **Z** zamknięte (dowód) · **G** błąd gry · **P** pytanie do właściciela · **O** odrzucone/nieaktualne · **N** nie rozstrzygnięte (czego brakuje) · **WYŁ** wyłączone wg dispatchu (Q44, Q53–Q72) · **META** nagłówek tego triażu, nie pozycja.

## Liczba linii i pokrycie (zarzuty 4, 5)

- `grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE'` na gałęzi = **88 linii**.
- Wyłączone wg dispatchu: **14 linii** (Q44 · Q53–Q72), dispatch mówi o 74 pozycjach = 88 − 14. Zgodne.
- Pozostaje **74 linie** do oceny; **każda ma werdykt** (mapa niżej): Z = 61 · P = 7 · N = 4 · O = 1 · META = 1.
- Poprzednie zdanie „9 pozycji, 8 wierszy” było błędne; tabela poniżej jest pełna.
- Uwaga: werdykty Z dla pozycji nie wymienionych w tabeli dowodowej poniżej (kolumna „źródło”) są przeniesione z TRIAGE.md (rewizja 2, runda 1, sprawdzone w tamtym pliku) i NIE zostały ponownie zweryfikowane w tej rundzie. Zweryfikowano w tej rundzie wszystkie pozycje wskazane w zarzutach 1–3, 6 oraz nagłówki 16710–16718, 22278–22290.

## Mapa: linia → werdykt (88 linii)

| # | linia | ID / nagłówek (skrót) | werdykt | źródło / dowód |
|---|---|---|---|---|
| 1 | 5256 | P-KOLOR-SUROWCE-MIASTO-VS-MAPA | Z | TRIAGE r1 (0f3c0fb1a) |
| 2 | 7225 | KONTROLA §0c (audyt 08-09) | Z | proces; TRIAGE r1 |
| 3 | 7967 | AUDYT C-030 (7964) | Z | proces; TRIAGE r1 |
| 4 | 8958 | R-EPOKA-KAMIEN-PALEOLIT-NEOLIT | P | TRIAGE r1; brak realizacji, ABC przed implementacją |
| 5 | 9519 | Audyt C-030 08-10 (LISTA PUSTA) | Z | proces; TRIAGE r1 „Audyt 08-10” |
| 6 | 10188 | Status 4 tematów (9938) | Z | TRIAGE r1 |
| 7 | 10247 | Status 4 tematów (9938) | Z | TRIAGE r1 |
| 8 | 10262 | Hasło „raport” (10260) | Z | TRIAGE r1 |
| 9 | 10321 | Hasło „raport” (10260) | Z | TRIAGE r1 |
| 10 | 12915 | P-MOC-BALANS-ARMIA-DOMINUJE (12909) | Z | commit deccc6b49 |
| 11 | 13102 | P-EMPIRE-PANEL-SUWAKI | Z | 469f3152e, a2f4d5357 |
| 12 | 13257 | P-SUROWCE-KOLEJNOSC-KART | Z | 9594e4aca, 5448eb515 |
| 13 | 13285 | P-ARMIA-CHIP-PELNE-JEDNOSTKI | Z | b32b52ea1 |
| 14 | 13329 | P-MOC-BALANS-WAGI + PODZIAL-WIDOK | Z | deccc6b49 |
| 15 | 13343 | P-MOC-BALANS-WAGI DOPRECYZOWANIE | Z | deccc6b49 |
| 16 | 13393 | P-PRODUKCJA-BUDYNKI-WYBUDOWANE | Z | 7ae5d8f8a, 4e62c4f6a |
| 17 | 13412 | P-EPOKA-PRZEJSCIE-CZY-PER-CYWILIZACJA | N | brak werdyktu i śladu odpowiedzi; reprodukcja NIE ZMIERZONO |
| 18 | 13432 | P-CUDA-NIE-BLOKUJA-PRZEJSCIA-EPOKI | P | ABC R-EPOKA-CUD-ZAKRES-Q1 zadane, bez odpowiedzi |
| 19 | 13470 | P-PORZADEK-PANEL-CZYTELNOSC | Z | 3dc9d650d, 3b851610f |
| 20 | 13491 | P-MIASTO-DOMYSLNY-PODZIAL-POL | Z | 8a3a3d297 |
| 21 | 13540 | R-ZUZYCIE-SUROWCOW (wartości bezwzględne) | Z | ecbddda8e, 1208eb6cf, 135681790 |
| 22 | 13725 | P-BARBARZYNCY-USUWANIE-SEMANTYKA | Z | 6fccb5688 |
| 23 | 14050 | R-KONWERTERY-TRUDNOSC-SPLASZCZONA-Q1 | **Z** (korekta: było N) | ECHO właściciela „3a = A … ZAMKNIĘTE” l. 15168 (data 08-12, zarzut 1); zmiana kodu 26707dcf7 zgodna z decyzją. Wcześniejszy cytat 6de392615 (19-11) to nie decyzja o spłaszczeniu. |
| 24 | 14196 | P-PERF-SCENE-STYLEDOVERLAYS-WYCIEK | Z | 0caaec93f (TRIAGE r1 rew. 2) |
| 25 | 14730 | P-PERF-BUILDSCENE-TRY-FINALLY | Z | 6524474d8 (TRIAGE r1) |
| 26 | 14756 | P-MAPGEN-PANGEA-COASTRATIO-PROG | N | dług testowy (próg testu), nie decyzja gry; orkiestrator |
| 27 | 15384 | cytat grep w notatce „Blokada wycofania w garnizonie (787210e1)” | **Z** (korekta: było N) | stempel jest cytatem usterki nr 3 w nocie Evaluatora; temat P-GARNIZON-KONIUNKCJA-CZY-SAMO-INGARNIZON-Q1 nagłówek l. 15387 = ZAMKNIĘTE; ECHO Macieja 2026-08-13 l. 19035 (zarzut 2) |
| 28 | 16119 | Guard NaN w promoteToFront | Z | TRIAGE r1: P-PROMOCJA-FRONT ECHO B l. 16754, zamknięcie l. 17533 |
| 29 | 16244 | Runda 6 miast barbarzyńców (P-BARBARZYNCY-KRAZENIE) | Z | ECHO A l. 16769; naprawa l. 16775 |
| 30 | 16714 | Porządki po C-030/C-031 (3 pytania ABC) | Z | proces: naprawa formatu stempla (zarzut 6 — dowód: l. 16710–16718 opisuje przestemplowanie 3 pozycji, grep wykonany; statusy tych 3 tematów: P-PROMOCJA-FRONT Z, P-BARBARZYNCY-KRAZENIE Z, P-ZUZYCIE-OBYWATELE-NEED-ZERO-PREMIA-Q1 — NIE SPRAWDZONO, patrz N-lista niżej) |
| 31 | 16718 | Porządki po C-030/C-031 (ciąg dalszy) | Z | jw. |
| 32 | 17581 | Audyt kompletności 08-13 (17578) | Z | proces; TRIAGE r1 „Audyt 08-13” |
| 33 | 19214 | P-UMOWA-SUROWCOW-TECH-CHIP | Z | 684d646ca, aa096c73d, e6ebd8901 |
| 34 | 19312 | P-MILET-ATENY-PRACOWNICY-NA-CUDZYM-HEKSIE | Z | e6ebd8901, 7b8034866, 47a2e1ff8 |
| 35 | 19755 | P-PANEL-MIASTO-NIECZYTELNY-PRZY-PRZYBLIZENIU | Z | 67cc36fd1, 4b9eab58b |
| 36 | 20947 | MIASTA-ARMIE-PANEL-LEWY | Z | 811a27751, 8499ec471 |
| 37 | 20980 | P-ZASOBY-IMPERIUM-REKRUCI (nagłówek) | Z | f536b7927 |
| 38 | 20996 | P-ZASOBY-IMPERIUM-REKRUCI (ciąg) | Z | f536b7927 |
| 39 | 21043 | P-MENU-ESCAPE-NIEPELNOEKRANOWE | Z | c3a5652ca, 4fc770ee4 |
| 40 | 21360 | P-KONIEC-TURY-ZDARZENIA-NACHODZA-NA-SIEBIE | N | commity a7de65b0e, 136fefbb3; brak werdyktu Evaluatora; reprodukcja NIE ZMIERZONO |
| 41 | 22065 | cytat w „5. Runda 2 (hud.ts)” — P-ZNACZNIK-POWER-HUD | Z | nagłówek l. 21000 = ZAMKNIĘTE; commit d2dd4b894; stempel to cytat |
| 42 | 22290 | N2 — sanityzacja okolicaReczne (P-MILET) | **Z** | nagłówek l. 22278 (wykonany grep, zarzut 6 — cytat): „STATUS: **ZAMKNIĘTE** (commit `47a2e1ff`, 2026-08-14 — oba pozostałe punkty zrobione, gates zielone zweryfikowane niezależnie przez orkiestratora)”; l. 22290 to ryzyko procesowe opisane w treści |
| 43 | 22837 | „Sprawdzone i ODRZUCONE” (hex tooltip) | Z | FALA 280 c438af753 |
| 44 | 24268 | „7. Werdykt” (remis szturmu) | Z | 51a32fe63, a159af843, 23ca0a3db |
| 45 | 25439 | Evaluator PASS-WITH-NOTES dla 1d983d05 | Z | commit 1d983d05f (TRIAGE r1: P-OKOLICA-TRYB-RECZNY) |
| 46 | 25452 | Porządek w rejestrze: wpis-źródło OTWARTE | Z | jw.; wpis już zamknięty werdyktem Evaluatora |
| 47 | 25999 | Noty Evaluatora (N7) | Z | jw. |
| 48 | 27792 | P-NEWGAME-KREATOR-TOOLTIP-INFO-NIE-DZIALA | **Z** (korekta: było P) | odpowiedzi właściciela na pytania (b) i (c) są w rejestrze: „Odpowiedź Macieja na punkt (c) (2026-08-15 …)” l. 27805 i „… punkt (b) (2026-08-15 …)” l. 27826 (zarzut 6 — miejsce szukania: treść wpisu, l. 27784–27892). Runda 2 = ROOT CAUSE naprawiony (commit ab8c180d); werdykt Evaluatora l. 27872+ PASS-WITH-NOTES. Stempel l. 27792 („czeka na odpowiedź”) jest nieaktualny. Deploy na ROBOCZĄ NIE ZWERYFIKOWANO. |
| 49 | 28752 | P-BITWA-ATAK-MIASTO-STOS-MIESZANY | Z | a6087c7f6 |
| 50 | 28944 | P-BITWA-PODSUMOWANIE-NIGDY-NIE-WIDOCZNE | N | battleScene.ts:11178–11186 odczytany; brak testu i werdyktu; reprodukcja NIE ZMIERZONO |
| 51 | 28965 | P-BITWA-SCENA-REJESTRACJA-PRZED-WYJATKIEM | Z | battleScene.ts:3632–3637 |
| 52 | 30053 | P-TOOLTIP-CIV-UNIT-PANEL-SCOPE-MARTWY | Z | 46ebea846 |
| 53 | 30727 | P-AUDYT-STATUS-OTWARTE-REGEX-SLEPOTA (nagłówek 30723) | Z | 9ad5d3ed8, 08907 (TRIAGE r1) |
| 54 | 30728 | jw. | Z | jw. |
| 55 | 30729 | jw. | Z | jw. |
| 56 | 30732 | jw. | Z | jw. |
| 57 | 30744 | jw. | Z | jw. |
| 58 | 30863 | P-DESIGN-11-ZAKLADEK-DROBIAZGI | Z | 64cfbe315 |
| 59 | 31152 | P-BITWA-ATAK-DYSTANSOWY-TELEPORT-Q1 | O | a2158881f „zamknij — nieaktualne” |
| 60 | 31275 | P-AI-PANSTWA-MIASTA-REKRUTACJA-JAKO-BUDYNKI | P | ponowne zgłoszenie a6884622b; brak wdrożenia |
| 61 | 31302 | P-AI-BRAK-SCIEZKI-ZDOBYCIA-MIASTA-ADIACENCJA | Z | eaa2ad3b9 |
| 62 | 31401 | P-DYPLO-BILANS-GATE-NIESPOJNY | Z | e5ab99650, c94de5c8e, e253e64a6 |
| 63 | 31534 | P-PERF-SPOWALNIANIE-SESJA-DLUGA-Q1 | Z | 9c579ff61, ff6dda1c3 |
| 64 | 31764 | P-KOPALNIA-PODSWIETLENIE-KOSMETYKA | Z | f5cf982aa |
| 65 | 31805 | R-SUROWCE-12-PROPOZYCJA-WZGORZA-GORY-Q1 | P | kierunek projektowy, bez realizacji |
| 66 | 31824 | R-PLATFORMA-DESKTOP-ROADMAP-Q1 | P | decyzja strategiczna, wstrzymana |
| 67 | 32191 | R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 | P | runda 5: „nie domyka się bez decyzji właściciela” |
| 68 | 32261 | P-DYPLO-DWA-TESTY-CZERWONE-ZASTANE-Q1 | Z | bdc027185, b869de977 |
| 69 | 32343 | P-IZOLACJA-DWOCH-PISARZY-JEDEN-WORKTREE | Z | a0a5413b2 (reguła procesu) |
| 70 | 32414 | P-BUDYNKI-TRZY-NIESPOJNOSCI-IKON-I-BUNDLA | Z | 7ac340c12, 9a49e1435 |
| 71 | 32434 | P-ENTITYCARD-CIVPEDIA-KLIK-MARTWY-Q1 | Z | 7d507ed65, 94b5f6097 |
| 72 | 32465 | R-AI-PARYTET-AUDYT-GLEBOKI-Q1 | P | e48bed605; „świadomie ODŁOŻONY przez właściciela” |
| 73 | 32671 | P-DECYZJE-ORKIESTRATORA-2026-11-06 | **Z** (korekta: nie było wpisu w TRIAGE) | ODPOWIEDŹ WŁAŚCICIELA 2026-11-07 l. 32687: „ZAMKNIĘTE (zatwierdzone: wszystkie pozycje, bez zmian w grze)” (zarzut 3; wcześniejszy nagłówek l. 32671 = OTWARTE jest zastąpiony) |
| 74 | 32713 | R-WEB-STARVATION-SHAPE-Q44 | WYŁ | dispatch |
| 75 | 32721 | R-WEB-MAP-RIVER-HALO-VS-MOUTH-GAP-Q53 | WYŁ | dispatch |
| 76 | 32724 | R-WEB-MAP-GEN-TIME-COST-Q54 | WYŁ | dispatch |
| 77 | 32729 | R-WEB-MAP-RIVER-SMALL-LAND-DENSITY-Q55 | WYŁ | dispatch |
| 78 | 32732 | R-WEB-MAP-RIVER-INTERIOR-COVERAGE-Q56 | WYŁ | dispatch |
| 79 | 32735 | R-WEB-AI-EMPTY-CITY-CAPTURE-Q57 | WYŁ | dispatch |
| 80 | 32770 | Q63 | WYŁ | dispatch |
| 81 | 32773 | Q64 | WYŁ | dispatch |
| 82 | 32776 | Q65 | WYŁ | dispatch |
| 83 | 32779 | Q66 | WYŁ | dispatch |
| 84 | 32782 | Q67 | WYŁ | dispatch |
| 85 | 32786 | lista Q68 w bloku „ZADANE PONOWNIE” | WYŁ | dispatch (Q68) |
| 86 | 32787 | lista Q69 w bloku „ZADANE PONOWNIE” | WYŁ | dispatch (Q69) |
| 87 | 32804 | Q70, Q71, Q72 | WYŁ | dispatch |
| 88 | 32923 | nagłówek „TRIAŻ STARYCH „STATUS: OTWARTE”” (poprzednia runda orkiestratora) | META | nie jest pozycją tematu; dotyczy poprzedniej rundy (zarzut 3: traktowane jawnie) |

Podsumowanie mapy: Z = 61 (w tym korekty 14050, 15384, 22290, 27792, 32671), P = 7 (18, 60, 65, 66, 67, 72, 4), N = 4 (17, 26, 40, 50), O = 1 (59), META = 1 (88), WYŁ = 14.

## Pozycje N i P, które NIE są zamknięte (czego brakuje)

- N-1 (linia 17) P-EPOKA-PRZEJSCIE-CZY-PER-CYWILIZACJA — brak werdyktu; wymaga reprodukcji w przeglądarce.
- N-2 (linia 26) P-MAPGEN-PANGEA-COASTRATIO-PROG — dług testowy #315, nie decyzja gry.
- N-3 (linia 40) P-KONIEC-TURY-ZDARZENIA-NACHODZA-NA-SIEBIE — brak werdyktu Evaluatora zamykającego; wymaga testu/reprodukcji.
- N-4 (linia 50) P-BITWA-PODSUMOWANIE-NIGDY-NIE-WIDOCZNE — brak testu i werdyktu; wymaga reprodukcji.
- N-5 (linia 30, pomocniczo) P-ZUZYCIE-OBYWATELE-NEED-ZERO-PREMIA-Q1 — jeden z trzech tematów w bloku „Porządki”; jego status NIE został sprawdzony w tej rundzie.
- P-1..P-7: pytania do właściciela (CUDA, AI-PAŃSTWA, R-AI-WYRAB, R-EPOKA-KAMIEN, R-AI-PARYTET-AUDYT, R-SUROWCE-12, R-PLATFORMA) — poza zakresem triażu, do ABC wg zasad.
- Stemple do nałożenia przez orkiestratora (PYTANIA-OTWARTE.md NIE zmieniono): l. 14050 → ZAMKNIĘTE (ECHO A l. 15168); l. 15384 → ZAMKNIĘTE; l. 27792 → ZAMKNIĘTE (ab8c180d + ECHO b/c); l. 32671 → ZAMKNIĘTE (ECHO l. 32687); l. 22290 → cytat, nagłówek ZAMKNIĘTE.

## Pozostałe uwagi

- NIE ZMIERZONO: żadna pozycja nie została odtworzona w przeglądarce. Werdykty Z opierają się na commitach, rejestrze i kodzie na origin/main lub na gałęzi rejestru.
- Deploy na ROBOCZĄ dla ab8c180d (P-NEWGAME) i kodu R-KONWERTERY nie został zweryfikowany w tej rundzie.
- Kandydaci błędu gry (G/O): brak nowych. Nie założono żadnego tematu R-WEB-*.
