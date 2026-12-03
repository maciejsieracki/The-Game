# 50-final-control-claude — R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnostyka na żywej grze; bez zmian logiki gry)
TEMAT: R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2
GOAL: zmierzyć na żywo stronę narodzin 2. generała w Żelazie; znaleźć scenariusz, w którym nie rodzi się mimo limitu 3, albo NIE_ODTWORZONO z tabelą.
ZMIANY/COMMIT: kandydat beb028ab8, baza 108246343613a9e4519b89226d21f4dd3304b286. `git merge-base --is-ancestor` baza -> kandydat: OK. `git diff --stat`: 19 plików, +1708, wyłącznie gra/tools/iron-commander-birth-live-measure.cjs + runs/R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2/** (raporty, live-results.json, 15 PNG). Zmian w gra/src i gra/data: 0 (allowlista zachowana). Mój commit: tylko ten raport.

## Własne bramki (surowe wyniki, kandydat beb028ab8, npm ci --ignore-scripts OK)
- npx tsc --noEmit: 0 błędów (EXIT 0)
- logic-test 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6 pass / 0 fail (wszystkie = punkty odniesienia §6)
- vite build do /tmp: EXIT 0 (25 s)
- Własny przebieg live (Chromium headless, ?playtest=mapa&civTest=1, era 3, Praca 100, zasoby 1 000 000), warianty a1, a3, a4, e1; errs=0, brak fatal:
  - a3 (stos 500 PRZED zakupem): zakup odrzucony, toast „Armia nie może mieć więcej niż 500 jednostek (limit bitwy).”, kolejka 0 — POTWIERDZONE.
  - a4 (stos 500 PO zakupie): zakup przyjęty, kolejka 1 i alive 1 przez t2–t5 (unitsOnCapitalHex=500) — POTWIERDZONE; brak wpisu w logu o czekaniu.
  - e1: #2 i #3 przyjęte, #4 odrzucony (btnDisabled); t2 alive 2 q 1, t3 alive 3 q 0 — POTWIERDZONE.
  - a1: w moim przebiegu alive 2 już w t2 (u Obrony t3) — potwierdza niedeterminizm t2–t3 raportowany jako zakres.
- Pliki wynikowe repo przywrócone po moim przebiegu (git checkout), katalogi /tmp usunięte, Chromium zabity.

## Ocena zarzutów Evaluatora i odpowiedzi obrony
1. Stos 30 nie jest pełnym stosem (limit 500): NAPRAW wykonana — dodane a3/a4 z realnym stosem 500, odtworzone przeze mnie. Zamknięte.
2. b1 oblężenie niewiarygodne: NAPRAW wykonana — b1 usunięty, NIE_ZMIERZONO; b2 (bramka zakupu) zgodny. Zamknięte.
3. Brak zrzutów / martwa opcja --shot: NAPRAW wykonana — 15 PNG w shots/, opcja usunięta. Uwaga: obrona obejrzała 2 z 15; treść pozostałych nieweryfikowana wizualnie (liczby w JSON są dowodem, zrzuty pomocnicze) — nit.
4. Niedeterminizm / mieszanie przebiegów: NAPRAW wykonana (FRESH, zakres t2–t3), potwierdzone moim przebiegiem. Zamknięte.
5. Pętla tur urywa się: ODDAL (uwaga) — liczba tur podana per wariant; przyczyna blokady końca tury po narodzinach nie zbadana, nie blokuje wniosku.
6. c1: ODDAL — NIE_ZMIERZONO, rozstrzygnięte kodem (attemptGeneralPurchase tylko stolica).
7. Toast bannerem: ODDAL (nit) — dowód to accepted/btnDisabled.

## Werdykt merytoryczny
Przy limicie 3 każdy zmierzony wariant (a1, a2, d1, e1, f1, g1) rodzi 2. i 3. generała jako generała; kolejka przeżywa zapis/wczytanie. Zakup odrzucany tylko przy limicie generałów, oblężonej stolicy i stosie 500 na stolicy. Jedyny scenariusz „zamówiony generał się nie pojawia”: stos 500 na heksie stolicy (a4) — bramka recStackFree<=0, zamierzona (R-WEB-ARMY-STACK-LIMIT-Q1), ale BEZ komunikatu dla gracza. Zgłoszenie właściciela pozostaje NIE_ODTWORZONO co do pewnej przyczyny; warunek wznowienia: stan stosu na heksie stolicy w chwili zgłoszenia / zapis gry.

## BLOKADY
Brak blokujących. NIE_ZMIERZONO: b1 (oblężenie po zakupie, brak realnego oblegającego), c1, poziomy trudności/kosztów/rzek (brak haka w biegu); 13 z 15 zrzutów nieobejrzanych wizualnie.

## UWAGI-DLA-ORKIESTRATORA
1. Kandydat tematu UX (decyzja właściciela wg ZASAD ABC, język gry): gdy stos na stolicy ma 500 jednostek, opłacony generał czeka bez żadnego komunikatu; ponadto przycisk „Rekrutuj” jest aktywny mimo odmowy. Najbardziej prawdopodobne wyjaśnienie zgłoszenia „nie da się zwerbować”.
2. Etykieta „Epoka brązu” w nagłówku przy „Wódz 1/3” — niezbadane.
3. Blokada końca tury po narodzinach (toast „Konnica — osobno, wróciła na (48,31), ruch zwrócony”) — przyczyna nieznana; kandydat do osobnej obserwacji.
4. Nie integrować kodu gry: kandydat zawiera tylko harness i artefakty runu; integracja = dokumentacja/harness, bez deployu.

RUNDY: 3/5 (runda 1 Operator, runda 2 Obrona, Final Control). Ostatni werdykt Evaluatora: FAIL (r1), obrona poprawiła 1–5.
NASTĘPNY KROK: integracja orkiestratora (tylko harness + artefakty), rejestr; ewentualne pytanie ABC o komunikat „czeka na miejsce w stosie”.
DEPLOY/PUSH: NIE WYKONANO
