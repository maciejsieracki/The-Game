STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: runda 2, obrona (Obrona r2). Baza: 542e00c12 (ocena Evaluatora r2). Commit obrony: HEAD gałęzi claude-wip/d5-odmiana-pl po tym commicie (pełny SHA w polu commit wyniku). Zmieniono:
  - src-tauri/frontend-v2/src/ui/formatPlI18n.ts: przywrócony do stanu bazy 1d80974c8 (blob bafab447fdd72cfb223ede38400073fa88b903ca, identyczny z bazą; git diff 1d80974c8 -- ten plik: pusty). Zmiana komentarza z rundy 2 cofnięta, bo plik był poza allowlistą (zarzut 1).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/14-operator-r2.md: sekcja K5 rozszerzona aneksem (zarzut 2): 55 kandydatów (było 48), pełny przegląd locales/pl, wykluczenia z uzasadnieniem, korekta zmiany formatPlI18n.ts.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/16-obrona-r2.md: ten raport.
  - NIE zmieniano: locales/** (poza fpl-*, zgodnie z K5), src/ poza przywróceniem formatPlI18n.ts, formatPlOdmiana.test.mjs, i18nValues.test.mjs (komentarz z r2 zostaje), tools/i18n-parity.exceptions.json, gra/, Rust, pliki pozycji 12 i 28.
  - Pliki 11-evaluator-r1.md i 15-evaluator-r2.md pozostają nieśledzone i nie są dodane do commita (jak w r1).

ODPOWIEDZI NA ZARZUTY EVALUATORA R2 (numer odpowiedzi = numer zarzutu):
1. PRZYJMUJĘ — zarzut trafny: zmiana wyłącznie komentarza w formatPlI18n.ts była poza allowlistą. Poprawka: git checkout 1d80974c8 -- src-tauri/frontend-v2/src/ui/formatPlI18n.ts. Dowód: `git rev-parse 1d80974c8:src-tauri/frontend-v2/src/ui/formatPlI18n.ts` = `git hash-object src-tauri/frontend-v2/src/ui/formatPlI18n.ts` = bafab447fdd72cfb223ede38400073fa88b903ca; `git diff 1d80974c8 -- src-tauri/frontend-v2/src/ui/formatPlI18n.ts` pusty. Dowód, że allowlista nie daje podstawy do zmiany: linia 7 pliku w bazie to `const count = (key: string, n: number): string => t(key, { n, shown: String(n) })`, czyli `n` jest typu number. Uzasadnienie odstępstwa zostaje w i18nValues.test.mjs:26–31 i w formatPlOdmiana.test.mjs. Residuum poza allowlistą, zgłoszone do decyzji: komentarz nagłówkowy formatPlI18n.ts:2 z bazy („PL output equals formatPl”) jest po K1 nieprawdziwy; nie ruszany, bo plik jest poza allowlistą.
2. PRZYJMUJĘ (kompletność listy) — zarzut trafny: przegląd K5 w r2 nie był wyczerpujący. Poprawka: pełny przegląd locales/pl i rozszerzenie listy do 55 kluczy w aneksie 14-operator-r2.md. Dowód metody: grep `\{ ?\$[A-Za-z0-9_]+ ?\} +[litera]` po locales/pl/*.ftl = 227 trafień; 15 wierszy selektorów wyłączono (12 fpl-* w ui-values.ftl, 3 probe units-count w common.ftl:4–6); pozostało 212, każdy przejrzany ręcznie. Wieloliniowe wartości: 0 (grep na wiersze-kontynuacje). Placeholder przyklejony do litery: 0. Selektory z liczbą poza fpl-* i probe: 0. Wszystkie cztery klucze wskazane przez Evaluatora są w tabeli: kcs-gainslots-obywatela-t-gainpeop (ui-city.ftl:100) = poz. 49; k08e-magazyn-gainslots-obywatela-t-gainpeop (ui-city3.ftl:508) = poz. 50; k06b-garnizon-borderr-pierscien-e-poza (ui-city2.ftl:254) = poz. 51; hd-duza-liczba-ludnosc-obywateli (ui-hud.ftl:61) = poz. 52; hd-duza-liczba-stock-wiernych (ui-hud.ftl:68) = poz. 53. Dodatkowo znalezione: edpl-prog-i-t-kultury (ui-empire.ftl:534, poz. 54), edpl-pracy-tax-podatku (ui-empire.ftl:95, poz. 55, tabela B), oraz „Podatku” w ui-empire.ftl:98 i 102 dopisane do pozycji 47 i 48. Ta część zarzutu jest przyjęta; część „2–4” nie jest przyjęta w pełnym brzmieniu (patrz zastrzeżenie niżej).
   Zastrzeżenie do zarzutu 2 (DO DECYZJI JĘZYKOWEJ, nie błąd w locales): zarzut uznaje „obywatela/t” (ui-city.ftl:100) za poprawne dla 2–4, a „obywateli” (ui-hud.ftl:61) za błędne dla 2–4. To ten sam rzeczownik męskoosobowy i ta sama kategoria liczby, więc obu ocen nie da się pogodzić bez konsultacji językowej. Dla 2–4 oznaczono pozycje 49, 50, 52 i 53 jako DO DECYZJI JĘZYKOWEJ i nie wpisano tam ani „poprawne”, ani „błędne”. Dla 1 i 5+ (poz. 49, 50) oraz dla 1 (poz. 52, 53) ocena jest jednoznaczna: błąd dziś. Dla poz. 51 (pierścień(e)) i 55 (Podatek/Podatku) ocena jest jednoznaczna.

DOWODY TEST/BRAMKI (na stanie po obronie r2; katalog node_modules istniał w worktree; CARGO nieuruchamiany, brak zmian w Rust; logi w /tmp/claude-0/s/978716030049/scratchpad/odmiana-r2-logs/):
  - npm run typecheck (tsc --noEmit): rc 0.
  - npm run check (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3/r4): rc 0; niezgodnych = 0.
  - npm run test:i18n: rc 0, bez fail.
  - npm run harness:i18n: rc 0, WYNIK: PASS (wall 1761 ms, CPU 1563 ms, budżet 60000 ms).
  - npm run harness:newgame: rc 0; run-repin-ui2f-baza: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0.
  - node --test formatPlOdmiana.test.mjs i18nValues.test.mjs: 13/13 pass, rc 0 (K1 i K2 z testem „against the base”).
  - node --test wszystkich 39 plików *.test.mjs w src i tools: tests 289, pass 289, fail 0, rc 0.
  - git diff --check: rc 0 (przed i po edycji dokumentów).
  - Czasy CPU/wall dla typecheck, check, test:i18n nie zostały zmierzone w tym przebiegu; wynik harness:i18n podany wyżej.
  - Mutacja: nie wykonywana w obronie r2, bo zmiana kodu to przywrócenie pliku do bazy, a testy K1/K2 nie zmieniły się. Mutację K1 (few → many) pokazał Evaluator r2 (formatPlOdmiana.test.mjs: rc 1, fail 4).

BLOKADY:
  - K5 w części „2–4” dla poz. 49, 50, 52, 53 wymaga konsultacji językowej (DO DECYZJI JĘZYKOWEJ).
  - K5 ogólnie: wszystkie 55 kluczy wymaga zmiany src/ (wywołania String(...), a dla 49/50 String(fmtDecPl(...)), które mogą dać ułamek). To jest poza dispatchem K5 i wymaga decyzji właściciela (osobna pozycja).
  - Pozycje 4, 7, 16, 20–21, 33, 37, 48, 54 mają otwarte pytania języka lub jednostki (zob. aneks w 14-operator-r2.md).
  - K6 (CI na gałęzi): NIE WYKONANO (po pushu przez dział).
  - Atrybucja commitu: dispatch wymagał `Co-Authored-By: Claude <noreply@anthropic.com>`. Instrukcja atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i linii Claude-Session. Zastosowano instrukcję sesji (zgodnie z poprzednimi rundami). Rozbieżność do decyzji orkiestratora.

RUNDY: 2/5 (Obrona, runda 2). Brak wyjścia poza limit.
NASTĘPNY KROK: Final Control (runda 2) na commicie obrony r2: weryfikacja przywrócenia formatPlI18n.ts do bazy (zarzut 1) i aneksu K5 do 55 kluczy z decyzjami językowymi (zarzut 2). Decyzja właściciela wymagana osobno: zmiana src/ dla K5 (55 kluczy) i rozstrzygnięcie pozycji językowych. Bez integracji i pusha przez tę rolę.
DEPLOY/PUSH: NIE WYKONANO
