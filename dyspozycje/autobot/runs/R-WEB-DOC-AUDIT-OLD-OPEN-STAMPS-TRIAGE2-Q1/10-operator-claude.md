STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-DOC-AUDIT-OLD-OPEN-STAMPS-TRIAGE2-Q1
GOAL: dokończyć triaż starych stempli „STATUS: OTWARTE” niepokrytych przez TRIAGE r1; nadać werdykty z dowodem.
ZMIANY/COMMIT: dyspozycje/autobot/runs/R-WEB-DOC-AUDIT-OLD-OPEN-STAMPS-TRIAGE2-Q1/TRIAGE2.md, 10-operator-claude.md (rewizja 2). Kod gry bez zmian. PYTANIA-OTWARTE.md nie zmieniany. Baza rundy 2: d0c9f9a5d (origin/main 3f56bb51d, gałąź autobot-wip/TRIAGE2-r1).
TESTY: NIE WYKONANO (temat dokumentacyjny, bez cargo/npm). Dowody: odczyt rejestru i PYTANIA-OTWARTE.md z gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0 (eksport do katalogu roboczego poza repo), grep stempli: 88 linii (74 ocenianych + 14 WYŁ wg dispatchu), przeliczenie tabeli: 88 wierszy = Z 64 + P 7 + N 1 + O 1 + META 1 + WYŁ 14.

## Rewizja 2 (2026-12-09): naprawa wg FC r1

Naprawiono cztery punkty z FC r1 (FAIL: werdykty N wystawione bez przeczytania rejestru):

1. l. 13412 P-EPOKA-PRZEJSCIE-CZY-PER-CYWILIZACJA: N → Z. Dowód: PYTANIA-OTWARTE.md l. 13493, „ZAMKNIĘTE, BEZ ZMIAN KODU (audyt, 2026-08-12)”.
2. l. 28944 P-BITWA-PODSUMOWANIE-NIGDY-NIE-WIDOCZNE: N → Z. Dowód: PYTANIA-OTWARTE.md l. 32130 i REJESTR-PROSB-I-ZADAN.md l. 3073 („ZDEPLOYOWANE FALA 295, PASS-WITH-NOTES”, fix 8f45ae6d, który jest przodkiem origin/main). Commit wdrożeniowy 8589d294 nie występuje w lokalnym repo.
3. P-ZUZYCIE-OBYWATELE-NEED-ZERO-PREMIA-Q1 (pomocniczo, wiersz l. 16714): status sprawdzony — Z. Dowód: PYTANIA-OTWARTE.md l. 16831 „ZAMKNIĘTE — zastąpione decyzją R-EKONOMIA-SUROWCE-SKALA-5X-Q1”.
4. l. 21360 P-KONIEC-TURY-ZDARZENIA-NACHODZA-NA-SIEBIE: ustalony stan końcowy. Grep po PYTANIA-OTWARTE.md: blok zamknięty przez „STATUS: ZAMKNIĘTE — G1 i G2 domknięte” (l. 24678), z aktualizacjami: G2 przez 678b31e1 (przodek origin/main), G1 przez dda042bb (wg aktualizacji l. 24687 i rejestru). Werdykt rundy 4: PASS-WITH-NOTES (commit 5a786441c, przodek origin/main, wpis l. 24273). Nie znaleziono późniejszego FAIL ani ECHO odrzucającego. Wynik: Z. Zastrzeżenie: dda042bb nie występuje w lokalnym repo, więc G1 zweryfikowane tylko z rejestru i PO.md.
5. Przegląd wszystkich N i O:
   - N: zostały cztery (linie 17, 26, 40, 50). Trzy przeczytane do końca i zamknięte (pkt 1, 2, 4). Linia 26 P-MAPGEN-PANGEA-COASTRATIO-PROG: przeczytano blok PYTANIA-OTWARTE.md l. 12820–14762 do końca (l. 14689 „stary dług kalibracji, NIE regresja”; l. 14734 „odblokowanie tymczasowe SCALONE”; stempel l. 14756 „OTWARTE — niepilne”). Brak ECHO i brak ZAMKNIĘTE, więc pozostaje N (dług testowy #315, nie decyzja gry).
   - O: jedna (linia 59 P-BITWA-ATAK-DYSTANSOWY-TELEPORT-Q1). Przeczytano blok l. 31126 i późniejszą korektę w tabeli statusów PYTANIA-OTWARTE.md l. 161 („NIEAKTUALNE — mechanika cofnięta, KOREKTA 2026-08-21”). Werdykt O potwierdzony.
6. Sumy przeliczone i zweryfikowane skryptem na tabeli (88 wierszy): Z = 64 (56 + 8 z pogrubieniem), P = 7, N = 1, O = 1, META = 1, WYŁ = 14.

ADNOTACJA: poprzednie liczby z rewizji 1 (Z = 61, N = 4) są NIEAKTUALNE. Aktualne: Z = 64, P = 7, N = 1, O = 1, META = 1, WYŁ = 14 (razem 88 wierszy; 74 ocenione wg dispatchu).

Pokrycie łączne (TRIAGE r1 + TRIAGE2): 74 linie ocenione w mapie TRIAGE2; 14 wyłączonych wg dispatchu (Q44, Q53–Q72). Nieprzeliczone ponownie w rewizji 2: pozostałe Z z rewizji 1 (przeniesione z TRIAGE.md, nie weryfikowane na nowo w tej rundzie) — opisane w TRIAGE2.md.

BLOKADY: (a) jedyna pozycja N, linia 26 (P-MAPGEN-PANGEA-COASTRATIO-PROG), wymaga osobnej decyzji orkiestratora: dług testowy, nie stempel do zamknięcia tutaj. (b) Brak dowodu w przeglądarce dla pozycji Z (NIE ZMIERZONO). (c) Commity dda042bb i 8589d294 nie są w lokalnym repo; ich zamknięcia opierają się na rejestrze i PO.md.

RUNDY: 2/5 (runda 1: FC FAIL, naprawiona w rundzie 2).
NASTĘPNY KROK: FC r2 ma zweryfikować punkty 1–6 powyżej (w szczególności l. 21360 i ustalenie stanu G1 przez dda042bb). Orkiestrator nakłada stemple wg TRIAGE2.md „Stemple do nałożenia” (PYTANIA-OTWARTE.md NIE zmieniono).
DEPLOY/PUSH: NIE WYKONANO


## Rewizja 3 (2026-12-09): odpowiedź na zarzuty Evaluatora (ac6eb10f3)

- Punkt 4 rewizji 2 (l. 21360 → Z) COFNIĘTY: cytat PO.md l. 24678 dotyczy R-OBLEZENIE-REMIS, nie KONIEC-TURY. Właściwy dowód: PO.md l. 24273 (PASS-WITH-NOTES, 993adab48); dług N1 otwarty (clear zamiast flush, gra/src/ui/preBattle.ts:399), brak wpisu w rejestrze. Wiersz 40 = N.
- Zarzut 2 (dda042bb) PRZYJĘTY: commit nie istnieje w repo; wiersz 40 nie korzysta już z tego dowodu.
- Zarzut 3 (pokrycie Z z rewizji 1) PRZYJĘTY jako stan faktyczny; zostaje dla FC.
- Aktualne sumy: Z = 63 · P = 7 · N = 2 (26, 40) · O = 1 (59) · META = 1 · WYŁ = 14 (razem 88; 74 ocenione). Liczby z rewizji 2 (Z = 64, N = 1) są nieaktualne.
- BLOKADY: (a) N-1 linia 26 (dług testowy #315); (b) N-2 linia 40 (dług N1 + wpis w rejestrze); (c) commity dda042bb i 8589d294 nie występują w lokalnym repo; (d) brak dowodu w przeglądarce (NIE ZMIERZONO).
