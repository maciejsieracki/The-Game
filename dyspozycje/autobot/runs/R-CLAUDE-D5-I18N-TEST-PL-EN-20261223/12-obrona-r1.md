STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT: obrona r1 (Operator poprawia wg zarzutów Evaluatora r1). Baza wejściowa: 1ca4e65c0. Commit kodu: 00e8e34ce (gałąź claude-wip/d5-i18n-test-pl-en, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-test-pl-en). Commit tego raportu: patrz pole commit w StructuredOutput (ostatni commit gałęzi). Allowlista: tylko src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts, i18n-panels.mjs, i18n-panels.exceptions.json, mutate-i18n-panels.mjs oraz runs/R-CLAUDE-D5-I18N-TEST-PL-EN-20261223/12-obrona-r1.md. Brak zmian w src/, locales/, .github/, gra/, WERSJE.md, parity-v2, package.json (skrypty z rundy 1 bez zmian). Plik 11-evaluator-r1.md (untracked, należy do Evaluatora) nie został dodany do commita. git diff --check: EXIT 0.

TESTY (worktree, npm ci z rundy 1 zachowany; cargo nie uruchamiano):
- npm run typecheck: przed EXIT 0 / po EXIT 0.
- npm run check: przed EXIT 0 / po EXIT 0.
- npm run test:i18n: przed 7/7 pass / po 7/7 pass.
- node --test $(find src tools -name '*.test.mjs'): przed 209/209 pass / po 209/209 pass, 0 fail (diff nie dotyka plików *.test.mjs).
- npm run harness:i18n: po obronie WYNIK: PASS, EXIT 0. 6 scen; wiring main.ts sprawdzony statycznie 7/7; wyjątki użyte 22/22 (stale 22, untranslated 0); klucze en=4707 pl=4603, tylko en=104 (wszystkie w en/data.ftl), tylko pl=0; użyte literalnie w src/: 4463, brak w en: 0, brak w pl (bez data-*): 0. Czas: wall 842 ms, CPU 647 ms (budżet 60 s; runda 1: 907/668 ms; warunki wspólne z innymi tematami na tej maszynie).
- npm run harness:i18n:mutate: M1 CZERWONY (usunięty klucz en), M2 CZERWONY (podpis przełącznika), M3 CZERWONY (tekst PL na sztywno), M4 CZERWONY (nowe: usunięte main.ts:192 onLanguageChange(refreshTranslatedViews)), M5 CZERWONY (nowe: usunięte main.ts:189 refreshSessionView()). Wszystkie EXIT 1, oryginał nietknięty (mutacje na kopii w tmpdir).
- Pomiar detektora polskiego tekstu (skrypt pomocniczy poza repo, ta sama logika co runner, te same katalogi): przed poprawką 221 z 5020 fragmentów pl nie flagowanych; po poprawce 181 z 5020. Dowód na zarzucone słowa: tile-yield-labor „Praca” → flagged true; ng-sum-resources „Surowce” → flagged true. Uwaga: liczba 179/4978 z zarzutu i moje 221/5020 są liczone różnie (inna jednostka zliczania); porównanie przed/po wykonane tą samą metodą.

KRYTERIA (stan po obronie, do oceny Evaluatora r2):
- K1 NIE SPEŁNIONE w pełni. Objęte prawdziwymi modułami: ekran startowy (ui/languageSwitch.ts createLanguageSwitch; ui/foundFirstCityPanel.ts), sesja: ustawienia (createSettingsPanel), panel ogólny (ui/rivalsPanel.ts), pasek dolny HUD (ui/bottomBarHud.ts), lista miast w HUD (ui/cityListHud.ts). NIEOBJĘTE: realny panel miasta (src/ui/cityPanel/**, cityUxFrame.ts). Grupy przemianowane: „HUD” → „pasek dolny HUD”, „panel miasta” → „lista miast (HUD)”.
- K2 SPEŁNIONE w zakresie harnessu (jsdom): zmienione teksty EN w każdej scenie > 0; PL→EN→PL wraca do tych samych tekstów; 0 znaczników [klucz] i 0 ostrzeżeń translatora; 0 surowych id w DOM.
- K3 CZĘŚCIOWO: wyjątki stale (22) są jawne z powodem; dla scen z pustym appWiring nie znikają po naprawie w src/main.ts ani src/ui (patrz odpowiedź 2). Detektor PL jest ograniczony (patrz odpowiedź 4).
- K4 SPEŁNIONE dla kluczy LITERALNYCH (t/tryT/tx/i18nT z literałem). Klucze dynamiczne (szablony z ${…}, zmienne) NIE są sprawdzane.
- K5 SPEŁNIONE w zakresie tekstowym: 5 mutacji czerwieni harness (M1–M5). Odświeżenie aplikacji jest sprawdzane STATYCZNIE (tekst src/main.ts), nie w runtime; redraw modułu po zmianie języka odtwarza harness.
- K6 SPEŁNIONE: liczby przed/po podane wyżej.
- K7 SPEŁNIONE: 842 ms wall / 647 ms CPU (budżet 60 s). Wpięcie do CI nadal poza allowlistą (kandydat).

BLOKADY: brak blokad technicznych. Granice: harness działa w jsdom (wygląd nie jest przedmiotem). Wiring aplikacji nie jest uruchamiany (main.ts ciężki, wymaga Tauri); jest sprawdzany tekstowo. Realny panel miasta nieobjęty (K1). Wyjątki stale dla scen bez appWiring wymagają ręcznej zmiany w diffie.

RUNDY: 1/5 (obrona r1). Po niej Evaluator r2 i Final Control, ten sam TEMAT.

NASTĘPNY KROK: Evaluator r2 (ten sam TEMAT, ten sam ID) — weryfikacja M4/M5 i wiringu statycznego, decyzja o K1 (NIE SPEŁNIONE) oraz o K3/K5 w zakresie tekstowym.

DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EWALUATORA r1:

1. PRZYJMUJĘ — wiring mierzony statycznie (wariant a), flaga wyliczana z tego sprawdzenia (wariant b też).
   Dowód: i18n-panels.mjs: tabela WIRING (MAIN_SRC = odczyt src/main.ts; 7 wpięć, np. 'lang-subscribe' = /\bonLanguageChange\(refreshTranslatedViews\);/, 'lang-session-view' = /\brefreshSessionView\(\);/ w bloku refreshTranslatedViews). Scena wired = scene.appWiring.length > 0 && missingWiring.length === 0 (i18n-panels.mjs, pętla scen). Entry: i18n-panels-entry.ts — pole appWiring zamiast appRefresh/appRefreshEvidence. Wynik: „wpięcia main.ts sprawdzone statycznie: 7/7”. Mutacja M4 (usunięte src/main.ts:192): CZERWONY, „start-language-switch: brak wpięcia aplikacji w src/main.ts: main.ts: onLanguageChange(refreshTranslatedViews)”. Mutacja M5 (usunięte src/main.ts:189 refreshSessionView();): CZERWONY, „session-settings: brak wpięcia aplikacji w src/main.ts: refreshTranslatedViews -> refreshSessionView()”. Granica: to sprawdzenie tekstu źródła, nie uruchomienie aplikacji; wzorce dla main.ts:300–304 (session-settings-refresh, session-redraws) są w tabeli, ale mutacja tych linii nie była w zestawie.

2. PRZYJMUJĘ — wariant opisowy (dopuszczony w zarzucie). Dowód: i18n-panels.exceptions.json, pole _opis, zdanie „OGRANICZENIE: wpisy stale dla scen z pustym appWiring NIE znikają po naprawie wiringu w src/main.ts ani w src/ui …”. Sceny hud-bottom-bar i city-list mają appWiring: [] (i18n-panels-entry.ts). Wyjątek znika dopiero przy ręcznej zmianie appWiring w entry albo gdy moduł sam przestanie pokazywać polski tekst po EN. To samo w raporcie (K3).

3. PRZYJMUJĘ — wariant przemianowania; K1 NIE SPEŁNIONE dla panelu miasta. Dowód: i18n-panels-entry.ts, group: 'pasek dolny HUD' (scena hud-bottom-bar) i group: 'lista miast (HUD)' (scena city-list). Realny panel miasta (src/ui/cityPanel/**, cityUxFrame.ts) nie został objęty — wymagałby osobnych fixture'ów całego modułu i nie wchodzi w obronę. Zapisane w KRYTERIACH powyżej.

4. PRZYJMUJĘ — detektor poprawiony, twierdzenie skorygowane. Dowód: i18n-panels.mjs, stała IDENT_TOKEN = /[\p{L}\d]+(?:[-_][\p{L}\d]+)+/gu i wordsOf() zamienia tokeny-identyfikatory przed zbieraniem słów (EN i PL). Pomiar przed/po: 221 → 181 nieflagowanych z 5020 fragmentów pl; „Praca” i „Surowce” flagowane (true). Komentarz w runnerze (sekcja „Słowa polskie”) mówi wprost o ograniczeniu. Pozostałe nieflagowane to m.in. słowa identyczne w obu katalogach (np. „Fort”, „Start”, „Intro”, „Polski”); detektor z definicji ich nie wykryje. Twierdzenie „każdy polski tekst jest wykrywany” nie występuje już w raporcie ani w komentarzach.

5. PRZYJMUJĘ — zakres K4 zapisany: nagłówek runnera („ZAKRES K4: tylko klucze LITERALNE … dynamiczne … NIE są sprawdzane”), linia wyniku „klucze użyte w src/ (tylko LITERALNE …)”, oraz K4 w tym raporcie.

6. PRZYJMUJĘ — opis M2 poprawiony. Dowód: mutate-i18n-panels.mjs, tytuł M2: „przełącznik języka: refresh() bez podpisu (refresh wołane też przy konstrukcji)” oraz komentarz w nagłówku pliku („refresh() wołane jest też przy konstrukcji, więc znika podpis w całości”). Wynik M2 (CZERWONY) bez zmian.

KOMUNIKATY DO ORKIESTRATORA (poza zarzutami):
- Trailery commitu: użyto wariantu z przypomnienia atrybucji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session), a nie dosłownych linii z dispatchu (Co-Authored-By: Claude <noreply@anthropic.com>). Konflikt zgłaszam do decyzji orkiestratora; kod nie zależy od tego.
- Nie dodano plików 11-evaluator-r1.md (cudzy artefakt, untracked).
