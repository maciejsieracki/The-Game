# R-CLAUDE-I18N-TEKSTY-UI-B-20261222 — Obrona, runda 5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-20261222
GOAL: część B tekstów UI frontend-v2 przez Fluent; PL dosłownie jak w pinie, EN jako szkic.

## ZMIANY/COMMIT
28d8e3485addbcd91135d75a8e1b6f755412205d (baza 621ee70b6), gałąź claude-wip/i18n-ui-b. Wszystkie pliki w allowliście.

Ustalenia Evaluatora r4:
1. k05b-podzial.ts: tooltip korupcji przez t('k05b-podzial-korupcja-tooltip').
2. 'Auto-korekta' w k04c, k04d, k08e-karty-a, k08e-magazyn: t('wyz-auto-korekta').
3. 'Sz' w k08d-religia i empireDetailPanel (3 miejsca): t('sz-skrot'), PL "Sz", EN "Hap.".
4. pozostale-literaly-r4.txt:334: usunięta spacja na końcu linii.
5. i18n-visible-text.test.mjs: pomijany tylko pierwszy argument replace/replaceAll; dodane 'korekta' i 'sz';
   nowy test tych przypadków; allow.json przegenerowany (ubyły 2 wpisy, nic nie przybyło).
   Sprawdzone: nowy skaner na źródłach z 621ee70b6 zgłasza pkt 1, 2 i 3.

Ta sama klasa błędu, znaleziona przeglądem słów z literałów w plikach z nakładką:
- "Las" w legendzie okolicy (k07a-fundament), dotąd ukryte we wpisie allow.json;
- nazwy epok rysowane bez valueLabel: sciencePicker (zakładki epok), techDiscoveryNotice (meta budynków),
  k06b-kolejki (nagłówek zablokowanych), unitRecruitCard, diplomacyAudience (otherEpochLabel);
- podgląd "Sparta · miasto-państwo" w diplomacyPanel.
Nowe klucze: locales/{pl,en}/ui-b4.ftl, sekcja "Round 5".

## TESTY
- typecheck: rc 0
- test:i18n: 7/7
- node --test (src i tools, bez i18n.test): 167/167
- npm run check: rc 0, trzy bramki niezgodnych=0; verify:repin-render3: OK
- odwrócenie nakładki: 14 zmienionych plików src identycznych bajtowo z 621ee70b6 i 29ee6af2d (28/28), PL bez zmian
- vite build: OK (index 749,07 kB, ostrzeżenie o rozmiarze jak wcześniej)
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0
- harnessy DOM wobec logów r4: kody i podsumowania identyczne; w logach różnią się katalogi tymczasowe i czasy,
  a w l2 mainMenu ma 0 różnic (w r4 była 1 w biegu równoległym). Harnessy czerwone wcześniej są czerwone nadal.
- mutate-level2 L1, L17 (diplomacyPanel): 2/2 wykryte, plik przywrócony
- git diff --check 29ee6af2d HEAD: rc 0
- NIE_ZMIERZONO: pozostałe mutacje mutate*, CI GitHub, natywny Tauri, widok EN w przeglądarce,
  cargo (brak zmian Rust).

## BLOKADY
brak

## Pozostaje po polsku w EN (poza tym tematem lub do decyzji)
- nazwy z danych silnika (jednostki, budynki, surowce, nacje), w tym podglądy zastępcze 'Koń','Sól','Złoto'
  i nazwy nacji w podglądzie dyplomacji;
- panele diagnostyczne ui/perfReport.ts i ui/sceneTimingReport.ts (nieprzekonwertowane);
- przegląd słów był ręczny, a bramka opiera się na słowniku: słowo bez polskich znaków, którego nie ma
  w pl.ftl, nadal może przejść niezauważone.

## RUNDY
5/5

## NASTĘPNY KROK
Evaluator r5, potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO
