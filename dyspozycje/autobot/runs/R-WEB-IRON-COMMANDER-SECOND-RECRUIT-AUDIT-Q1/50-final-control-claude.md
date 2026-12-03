# 50-final-control-claude — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 (runda 1/5, Final Control)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnostyka, bez zmian kodu gry)
TEMAT: R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1
GOAL: odtworzyć w żywej grze „w Żelazie nie da się zwerbować drugiego generała (limit 3)": błąd gry albo NIE_ODTWORZONO z dowodem.
ZMIANY/COMMIT: kandydat 7ca01d3fb (integration_sha). Baza d6752ee5c jest jego przodkiem (git merge-base --is-ancestor: kod 0). Diff d6752ee5c..7ca01d3fb: 5 plików, +684, same nowe: gra/tools/iron-commander-second-recruit-live-audit.cjs, runs/<ID>/{10-operator-claude.md, 30-obrona-claude.md, live-results.json, V1-karta-generala-stolica.png}. Brak zmian w gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/ = allowlista dotrzymana. git diff --check d6752ee5c 7ca01d3fb: czysto.

## Własne bramki (worktree na 7ca01d3fb, npm ci --ignore-scripts w gra/)
- tsc --noEmit (5.9.x z node_modules): 0 błędów
- logic-test: 213/213
- tech-tree-test: 20 pass, 0 fail
- research-test: 33/33
- unit-replace-test: 21/21
- combat-test: 6/6
- unit-power-test: 6 pass, 0 fail
- Test tematu (harness live, własny build vite do /tmp, Chromium): przebieg 1 wywrócił się wyjątkiem w C() (tools/...audit.cjs:38, flaka harnessu, przyczyny nie badano); przebieg 2 przeszedł V1–V6, errs=[] wszędzie. Wyniki zgodne z raportem Operatora: V1 zakup #2 i #3 przyjęte, #4 odrzucony przy 1+2=3 (przycisk wyłączony); V2 po wczytaniu kolejka zachowana, zakup przyjęty; V3 oblężenie: „Miasto jest oblężone — rekrutacja zablokowana"; V4 stos 30: zakup przyjęty; V5 bez Koszar: brak karty; V6 po zabiciu: dwa zakupy przyjęte. V7 i poziomy maks. = NIE_ZMIERZONO. Pliki tymczasowe /tmp usunięte, live-results.json w worktree przywrócony (git checkout).

## Ocena zarzutów
1. V7 (generał w kolejce innego miasta) NIE_ZMIERZONO — ODDAL (uwaga). Potwierdzone: brak hooka w gra/src, a kod jest poza allowlistą. Zmierzenie wymaga osobnego tematu z hakiem testowym.
2. Poziom maksymalny ustawień NIE_ZMIERZONO — ODDAL (uwaga), z zastrzeżeniem: to odstępstwo od stałej zasady testowania, jawnie zapisane w raporcie i live-results.json (notMeasured), nie ukryte. Trudność/koszty ustawia wyłącznie kreator; gdy temat zostanie wznowiony, pomiar V1 na Trudny/x4 musi być zrobiony.
3. Era null (meEra/results.era) — ODDAL (uwaga). Potwierdzone własnym przebiegiem (era null, meEra undefined). Era 3 wynika wyłącznie z etykiety „/ 3" na karcie, czyli z tej samej funkcji limitu, którą testujemy; nie jest to niezależna weryfikacja. Raport Operatora to uczciwie nazywa.
4. Strona narodzin (canSpawnQueuedGeneral, main.ts 8396–8399) niezmierzona — ODDAL, ale to GŁÓWNY otwarty trop. Z kodu: w main.ts 4799 oblężenie i 4808 pełny stos odkładają jednostkę (requeue), nie gubią jej; 4859 przy braku miejsca w limicie degraduje wodza do zwykłej jednostki tego samego typu (nic nie ginie). Różnica epoki: etykieta karty bierze limit z jednej ścieżki, a narodziny z empireEpochForOwner(owner) — jeśli te dwie epoki kiedykolwiek się rozjadą (np. po wczytaniu, przy zmianie epoki), gracz zobaczy zakup przyjęty, a generał urodzi się jako zwykła jednostka. To hipoteza z lektury, NIE_ZMIERZONO.
5. V5 nie pokrywa osobno bramek siły roboczej i zapasu — ODDAL w części „siła robocza/zapas", ODRZUCONY w części „brak jednostki" (obrona trafna: bez Koszar brak karty, hint V5). Pozostaje NIE_ZMIERZONO: zakup przy zerowej sile roboczej i przy braku zapasu.
6. git diff --check bez wyniku w raporcie — ODRZUCONY: zarzut formalny, wynik czysty (potwierdzone w tej rundzie i w obronie).

Żaden zarzut nie dowodzi błędu gry ani wady wytworu w zakresie allowlisty; zarzuty 1–5 to luki pomiarowe wymagające hooka w gra/src (poza tą rundą). Zero zarzutów NAPRAW.

## Werdykt
PASS-WITH-NOTES. Przypadek właściciela: NIE_ODTWORZONO w wariantach V1–V6; limit 3 działa na żywo. To NIE jest dowód, że błędu nie ma: V7, narodziny przy pełnym stosie/oblężeniu, poziomy maksymalne, siła robocza i zapas pozostają niezmierzone.

BLOKADY: brak blokad technicznych. Niezmierzone: V7; poziom maks. (Trudny, x4, barbarzyńcy Trudny, rzeki 9, civ 14); era w harnessie; narodziny generała; zero siły roboczej/zapasu; „po zapisie" tylko dla jednego stanu.
RUNDY: 1/5 zużyta (Operator, Evaluator, Obrona, Final Control). Werdykt końcowy: PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora (dokumentacja/harness, bez deployu — nie dotyka gra/src). Wznowienie tematu: (a) zapis właściciela sprzed nieudanego zakupu albo pełny opis stanu; (b) osobny temat z hakiem testowym (zamówienie generała w innym mieście, odczyt epoki, poziomy kreatora) i pomiar strony narodzin przy 3/3, pełnym stosie i oblężeniu.

## UWAGI-DLA-ORKIESTRATORA
- Harness jest flaky (pierwszy przebieg padł w C(), drugi zielony); przy ponownym użyciu odpalić dwukrotnie albo dodać retry.
- Dług harnessu: bitwa „Wróg atakuje" w ?playtest=mapa po 2. turze blokuje endTurn.
- UI: przy 3/3 przycisk wyłączony bez tekstu przyczyny na karcie (disabledReason istnieje w main.ts ~8410–8423, ale nie jest widoczny). Kandydat na drobny R-WEB-*.
- Kandydat naprawy do rozważenia w temacie z hakiem: sprawdzić zgodność epoki użytej w etykiecie limitu karty i w generalMaySpawnForOwner (main.ts 8396).

DEPLOY/PUSH: NIE WYKONANO
