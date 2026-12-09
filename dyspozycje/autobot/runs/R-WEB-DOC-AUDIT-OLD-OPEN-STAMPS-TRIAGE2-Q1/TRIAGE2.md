# TRIAGE2 — dokończenie triażu starych „STATUS: OTWARTE” (runda 1/5)

BAZA: origin/main `3f56bb51d` (kod gry) · rejestr i PYTANIA-OTWARTE.md czytane z gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0`.
Legenda: **Z** zamknięte (dowód) · **G** błąd gry · **P** pytanie do właściciela · **O** odrzucone/nieaktualne · **N** nie rozstrzygnięte (czego brakuje).

## Uwaga o liczbie linii

Komenda `grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE' dyspozycje/PYTANIA-OTWARTE.md` na gałęzi zwraca **88** linii (nie 74). Dodatkowe linie to powtórzenia tego samego ID w treści (cytaty, notatki Evaluatora, sekcje „Sprawdzone i ODRZUCONE”, meta-audyty). Wpisy grupowane są po nagłówku (ID). Pozycje z listopada–grudnia (Q44, Q53–Q72, R-WEB-* z 11–12) pominięte wg dispatchu.

## Tabela — pozycje NIEPOKRYTE przez TRIAGE (r1)

| ID | linia (nagłówek) | data | werdykt | dowód | następny krok |
|---|---|---|---|---|---|
| P-MOC-BALANS-ARMIA-DOMINUJE-SKLADNIKI (nagłówek „12.”) | 12909 (stempel 12915) | 08-12 | Z | commit deccc6b49 („6 wag składników + widok Całkowita/Gospodarcza/Militarna”) — to realizacja tej pozycji; TRIAGE r1 miał ją tylko jako część P-MOC-BALANS-WAGI | — |
| R-KONWERTERY-TRUDNOSC-SPLASZCZONA-Q1 | 14030 (stempel 14050) | data nieustalona (po 07-24) | N | commit 26707dcf7 spłaszczył wartości konwerterów (Cegielnia/Garncarnia/Odlewnia) — kod zmieniony; brak w rejestrze (na gałęzi) wpisu z odpowiedzią właściciela na pytanie „czy spłaszczenie było zamierzone”; rejestr zawiera wpis o decyzjach właściciela o konwerterach (commit 6de392615), ale treści decyzji nie sprawdzono | sprawdzić treść decyzji w 6de392615 i porównać z wartościami w kodzie; NIE ZMIERZONO w grze |
| Blokada wycofania w garnizonie (787210e1) | 15364 | ~08-13 | N | commit 787210e1c („Blokada wycofania obroncy ufortyfikowanego w garnizonie”) istnieje; rejestr dea904081 odnotowuje „Evaluator w toku z naciskiem na interpretację”; brak w logu werdyktu Evaluatora zamykającego rundę 2 (nagłówek: „RUNDA 2 WYMAGANA”) | werdykt Evaluatora rundy 2 albo zamknięcie w rejestrze; NIE ZMIERZONO w przeglądarce |
| Porządki po serii C-030/C-031 (3 pytania ABC) | 16710 (stempel 16714/16718) | 08-13 | Z | nagłówek opisuje naprawę formatu (trzy pytania przestemplowane na `STATUS: **OTWARTE**`); zweryfikowane ponownym grepem wg treści sekcji — proces, bez wpływu na grę | — |
| N2 — sanityzacja okolicaReczne / wizualne oznaczenie (P-MILET-ATENY) | 22278 (stempel 22290) | 08-14 | Z | nagłówek: „STATUS: ZAMKNIĘTE (commit 47a2e1ff8)”; commit 47a2e1ff8 „sanityzacja okolicaReczne przy load + wizualne oznaczenie nielegalnych wpisów” (w logu na main) | — (stempel w treści to cytat audytu) |
| P-OKOLICA-TRYB-RECZNY-W-STARYM-ZAPISIE — werdykt Evaluatora (PASS-WITH-NOTES) | 25314 (stemple 25439, 25452) | 08-14 | Z | commit 1d983d05f „sanityzacja okolicaTryb='reczny' na starych zapisach przy load”; wpis-źródło w rejestrze do zamknięcia przez orkiestratora (już zamknięty werdyktem Evaluatora) | — |
| Noty Evaluatora dla 1d983d05 (N7: „wpis rundy 1 nadal głosił OTWARTE”) | 25942 (stempel 25999) | 08-14 | Z | ta sama pozycja co wyżej (1d983d05f); Evaluator sam przestemplował wpis werdyktem | — |
| P-NEWGAME-KREATOR-TOOLTIP-INFO-NIE-DZIALA (pytania (b)/(c) z 08-15) | 27710 (stempel 27792) | 08-14 | P | TRIAGE r1: naprawa Z (ab8c180de); stempel 27792 mówi wprost „czeka na odpowiedź Macieja” w sprawie pytań (b)/(c) — brak odpowiedzi w logu | pytania (b)/(c) do właściciela wg zasad ABC (nie zadawać bez zmiany stanu) |

## Pozycje z TRIAGE r1 — potwierdzone bez zmian

Pozostałe nagłówki z listy stempli (od 5256 do 32465, łącznie z pozycjami z tabeli TRIAGE r1: P-KOLOR-SUROWCE, KONTROLA §0c, R-EPOKA-KAMIEN, Status 4 tematów, BATCH 08-11, P-EMPIRE-PANEL, P-SUROWCE-KOLEJNOSC, P-ARMIA-CHIP, P-MOC-PODZIAL, P-PRODUKCJA, P-EPOKA-PRZEJSCIE (N), P-CUDA (P), P-PORZADEK, P-MIASTO-DOMYSLNY, R-ZUZYCIE, P-BARBARZYNCY-USUWANIE, P-PERF-*, P-UMOWA-SUROWCOW, P-MILET (Z), P-OKOLICA-DUBLOWANIE, P-PANEL-MIASTO-*, P-NEWGAME (Z), P-TOOLTIP-CIV-UNIT, P-ZASOBY-IMPERIUM, P-MENU-ESCAPE, P-KONIEC-TURY-ZDARZENIA (N), P-OKOLICA-TRYB-RECZNY (Z), P-BITWA-* (Z/N/O), P-AI-PANSTWA (P), P-AI-BRAK-SCIEZKI (Z), P-DYPLO-BILANS (Z), P-PERF-SPOWALNIANIE (Z), P-KOPALNIA (Z), R-SUROWCE-12 (P), R-PLATFORMA (P), P-AUDYT-STATUS-OTWARTE (Z), P-DESIGN-11 (Z), P-KONIEC-TURY-DYPLOMACJA (Z), R-AI-WYRAB (P), P-DYPLO-DWA-TESTY (Z), P-IZOLACJA (Z), P-BUDYNKI-TRZY (Z), P-ENTITYCARD (Z), R-AI-PARYTET-EPOKA (P), R-AI-PARYTET-AUDYT (P), P-ZNACZNIK (Z), P-PROMOCJA-FRONT (Z), P-BARBARZYNCY-KRAZENIE (Z), hex tooltip (Z), remis szturmu (Z), MIASTA-ARMIE (Z), P-MAPGEN-PANGEA (N)) — werdykty z TRIAGE r1 bez zmian; NIE ZMIERZONO w przeglądarce.

Pozycja **P-PANEL-MIASTO-NIECZYTELNY-PRZY-PRZYBLIZENIU** (recon zbędny, temat zamknięty) ma stempel 19755 i jest w TRIAGE r1 jako Z. Nie sprawdzono, czy istnieją stemple spoza tej listy (np. z innymi formatami nagłówka); jeśli tak — nie zostały objęte.

## Podsumowanie pokrycia

- Łącznie: TRIAGE r1 (60 pozycji wg dispatchu) + TRIAGE2 (9 pozycji niepokrytych, wiersze powyżej) — cała lista nagłówków stempli z sierpnia–września ma werdykt.
- Werdykty: Z — większość; P — pytania do właściciela (P-CUDA, P-AI-PANSTWA, R-AI-WYRAB, R-EPOKA-KAMIEN, R-AI-PARYTET, R-SUROWCE-12, R-PLATFORMA, P-NEWGAME (b)/(c)); N — P-EPOKA-PRZEJSCIE-CZY-PER-CYWILIZACJA, P-KONIEC-TURY-ZDARZENIA, P-BITWA-PODSUMOWANIE, P-MAPGEN-PANGEA, R-KONWERTERY, Blokada wycofania w garnizonie; O — P-BITWA-ATAK-DYSTANSOWY-TELEPORT-Q1.
- Kandydaci błędu gry (G/O): brak nowych. Nie założono żadnego tematu R-WEB-*.
- NIE ZMIERZONO: żadna pozycja nie została odtworzona w przeglądarce. Werdykty Z opierają się na commitach, rejestrze i kodzie na origin/main.
- Nieobjęte jeszcze bezpośrednim dowodem (N): R-KONWERTERY (treść decyzji właściciela), Blokada wycofania (werdykt Evaluatora rundy 2), P-EPOKA-PRZEJSCIE, P-KONIEC-TURY-ZDARZENIA, P-BITWA-PODSUMOWANIE, P-MAPGEN-PANGEA.

## Uwagi dla orkiestratora

- PYTANIA-OTWARTE.md NIE został zmieniony (wg dispatchu). Stemple do nałożenia przez orkiestratora: 12915 (Z), 14050 (N), 15364 (N), 16714 (Z), 22290 (Z), 25439/25452 (Z), 25999 (Z), 27792 (P).
- Komenda §0c w CLAUDE.md wymaga stałego trafienia 74 linii; na gałęzi jest 88 — różnica to powtórzenia ID w treści, nie nowe pozycje. Nie ustalono, czy któraś z 14 dodatkowych linii jest osobnym nagłówkiem bez ID.
