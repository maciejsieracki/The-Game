STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT: Stan sprawdzony: 866161a6d401fd8fa47cd086ca27c8143fdbef4a (claude-wip/d5-i18n-test-pl-en). merge-base z 37787fad27d6fdc2a56a4b2d52eccaaa57c665c4 = baza. Zakres względem bazy (8 plików) mieści się w allowliście: tools/dom-harness/i18n-panels-entry.ts, i18n-panels.mjs, i18n-panels.exceptions.json, mutate-i18n-panels.mjs (nowe); src-tauri/frontend-v2/package.json (tylko dwa nowe skrypty harness:i18n, harness:i18n:mutate; jedyna inna zmiana to przecinek); runs/R-CLAUDE-D5-I18N-TEST-PL-EN-20261223/ (3 pliki). Poza allowlistą: 0 plików w src/, locales/, .github/, gra/. git diff --check base..HEAD: czysto. Worktree przeglądu utworzony świeży, po recenzji usunięty.
TESTY (powtórzone przez FC na świeżym worktree w HEAD 866161a6d):
- npm run harness:i18n: WYNIK PASS, exit 0, wall 1136 ms, CPU 812 ms (budżet 60000 ms). Scen 6: start-language-switch, session-settings, found-first-city, rivals (appRefresh tak), hud-bottom-bar, city-list (appRefresh NIE). Wpięcia main.ts sprawdzone statycznie 7/7. Wyjątki użyte 22 z 22 zadeklarowanych. Klucze en=4707, pl=4603; tylko en=104 (wszystkie w data.ftl, nagłówek pliku potwierdza zamiar), tylko pl=0. Literalne klucze użyte w src/: 4463; brak w en: 0; brak w pl (bez data-*): 0.
- npm run harness:i18n:mutate: M1 CZERWONY, M2 CZERWONY, M3 CZERWONY, M4 CZERWONY (brak wpięcia main.ts onLanguageChange(refreshTranslatedViews)), M5 CZERWONY (brak wpięcia refreshSessionView()). 5/5 czerwone; czas całej serii 12.3 s.
- npm run typecheck: zielony przed (base) i po (HEAD).
- npm run check: zielony przed i po.
- npm run test:i18n: 7/7 przed i po.
- node --test $(find src tools -name '*.test.mjs') (32 pliki): przed 209 pass / 0 fail; po 209 pass / 0 fail. Harness nie dodaje plików testowych, więc liczba testów się nie zmienia.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri (zgodnie z poleceniem).
BLOKADY: K1 NIE SPEŁNIONE. Kryterium K1 wymaga co najmniej: ekran startowy/nowa gra, HUD, panel miasta, karta/panel ogólny. Realny panel miasta (src/ui/cityPanel/**) nie jest objęty żadną sceną; objęta jest lista miast HUD (src/ui/cityListHud.ts), a nie panel miasta. Obrona sama to przyznaje („K1 NIE SPEŁNIONE dla panelu miasta”). Realne renderery istnieją i nadają się do zamontowania na fixturze, np. renderBuildList (src/ui/cityPanel/k06b-kolejki.ts:339), renderProd (src/ui/cityPanel/k07b-p1.ts:400), renderSpoleczenstwo (src/ui/cityPanel/k07b-p1.ts:111). Zadanie nie jest decyzją produktową: to wykonalne rozszerzenie zakresu w allowliście. Nie ma podstaw do DECISION_REQUIRED, chyba że właściciel sam zawęzi K1.
RUNDY: 1/5
NASTĘPNY KROK: Runda 2 (ta sama ID i gałąź). Operator: (1) objąć co najmniej jeden moduł z src/ui/cityPanel/ prawdziwym renderem w i18n-panels-entry.ts z appWiring zgodnym z main.ts (albo jawnie zapisać K1 jako NIE SPEŁNIONE, o ile właściciel zawęzi kryterium); (2) poprawić w raporcie liczby z odpowiedzi na zarzut 4 (patrz niżej); (3) dodać do raportu listę objętych i nieobjętych paneli, ponieważ K1 tego wymaga. Po zmianie: Evaluator i Final Control ponownie, z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

--- ORZECZENIA PER ZARZUT ---

1. NAPRAW. Wiring mierzony statycznie: tabela WIRING w i18n-panels.mjs:154–162 czyta src/main.ts; wired = appWiring.length>0 && missingWiring.length===0 (i18n-panels.mjs:199). Zweryfikowano: main.ts:192 to onLanguageChange(refreshTranslatedViews); (usunięcie daje czerwień, M4), main.ts:189 to refreshSessionView(); (usunięcie daje czerwień, M5). Granica: sprawdzenie tekstu źródła, nie uruchomienie main.ts. Zapisane w nagłówku runnera (linie 14–16) i w wyniku (linia 293).

2. NAPRAW. Wybrany wariant opisowy. i18n-panels.exceptions.json, pole _opis, zawiera zdanie OGRANICZENIE: wpisy stale dla scen z pustym appWiring nie znikają po naprawie wiringu w main.ts ani w src/ui. hud-bottom-bar i city-list mają appWiring: []. Nieużyty wyjątek czerwieni (i18n-panels.mjs:260–263). Zastrzeżenie: wyjątek nie jest powiązany z wiringiem w runtime, tylko z deklaracją appWiring w entry.

3. NAPRAW CZĘŚCIOWO. Przemianowanie wykonane: grupa „pasek dolny HUD” (entry:141) i „lista miast (HUD)” (entry:156). Nie usunięto jednak luki K1 dla panelu miasta. Patrz BLOKADY i NASTĘPNY KROK.

4. NAPRAW Z ZASTRZEŻENIEM. IDENT_TOKEN jest w i18n-panels.mjs:78 i w wordsOf (linia 82). Teza „każdy polski tekst jest wykrywany” została skorygowana w nagłówku (linie 89–90: „Wykrywanie jest ograniczone”). Zweryfikowano: „Praca” (pl/common.ftl:18) i „Surowce” (pl/newgame.ftl:197) są flagowane (true). Liczby nie są odtwarzalne: FC policzyło detektorem z harnessu 5262 niepustych fragmentów pl, z czego 423 niewykrytych (przy wyłączonym IDENT_TOKEN: 463). Odpowiedź podaje 5020 fragmentów i 181 niewykrytych (przed poprawką 221). Przy tej samej logice nie udało się odtworzyć ani mianownika, ani liczby. Raport musi podać dokładną komendę albo sposób liczenia, którym wyliczono 5020/181.

5. NAPRAW. Zakres K4 „tylko literalne” jest w nagłówku runnera (i18n-panels.mjs:12–13) i w linii wyniku (linia 300). Dynamiczne klucze (szablony, zmienne) nie są sprawdzane. Wzorzec: scanUsedKeys, linia 324.

6. NAPRAW. Opis M2 w mutate-i18n-panels.mjs (linie 11–12) jest poprawiony: refresh() wołane też przy konstrukcji (languageSwitch.ts:62). Wynik M2 czerwony (potwierdzone), usunięta linia to languageSwitch.ts:46.

--- USTALENIA DO NAPRAWY (defenseNeeded=true) ---
1. K1: objąć co najmniej jeden moduł z src/ui/cityPanel/ prawdziwym renderem (np. renderBuildList z k06b-kolejki.ts albo renderProd z k07b-p1.ts) w i18n-panels-entry.ts, z appWiring zgodnym z main.ts albo z jawnym wpisem NIE SPEŁNIONE, jeśli właściciel zawęzi kryterium. Dopisać scenę do listy objętych paneli w raporcie.
2. Raport, pkt 4: podać dokładny sposób liczenia niewykrytych fragmentów pl (mianownik i licznik) albo poprawić liczby. Obecne 5020/181 nie są odtwarzalne z detektora w repo (FC: 5262/423).
Pozostałe pkt 1, 2, 5, 6 są zamknięte. Nie wymagają zmian w kodzie.

--- UWAGI (nie blokują) ---
- Wiring jest sprawdzany tekstowo: komentarz lub martwy kod z tą samą sygnaturą przeszedłby test. Ograniczenie jest opisane w nagłówku. Harness nie dowodzi działania aplikacji w runtime.
- Detektor polskiego tekstu nie wykrywa polskich słów, które występują też w katalogu EN, a bez diakrytyki. Ograniczenie jest opisane w i18n-panels.mjs:89–90.
- Czas 1.1 s przy budżecie 60 s. Decyzja o wpięciu do CI pozostaje kandydatem (K7), frontend-v2.yml poza allowlistą.

--- WERDYKT ---
FAIL. Powód: K1 jest kryterium binarnym i nie jest spełnione; zadanie wymaga panelu miasta, a jego wykonanie jest technicznie możliwe w tym samym zakresie. Pozostałe kryteria K2–K7 są zielone i zmierzone ponownie: K2 (PL→EN→PL, zero brakujących kluczy i surowych id), K3 (lista wyjątków z powodami, 22/22 użyte), K4 (diff kluczy, data.ftl zamierzony), K5 (5/5 mutacji czerwonych), K6 (typecheck, check, test:i18n i node --test zielone; 209 przed i po), K7 (1.1 s).
