# R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222 — Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222
GOAL: naprawić wyłącznie ustalenia Evaluatora r5 (identyfikatory zależne od języka, nazwy epok), PL bajt w bajt bez zmian.

ZMIANY/COMMIT: oceniany c9e8d94845d190bb17fc5a132f951987076fca85 (rodzic 28d8e3485), 18 plików, +497/-35. Diff source, locales i tools przeczytany, test i18nValues.test.mjs przeczytany w całości. Brak zmian w gra/, rust-port/, src-tauri/src i .github. Evaluator niczego nie poprawiał ani nie commitował.

## Kryteria z dispatchu (zmierzone samodzielnie)
- P1 klucze pól danych: unitAdapter.ts (7 miejsc) i k05b-jednostki.ts (5 miejsc) mają literały PL, etykiety dalej przez t()/tx(). Spełnione.
- P1 bottomBarHud.ts: class="wykonaj" literałem, klucz bbhd-wykonaj usunięty z pl i en. Spełnione.
- P1 empireDetailPanel.ts: data-racje-key="poziom". Spełnione.
- P2 valueLabel() w 4 wskazanych miejscach. Spełnione. Wartości u źródła to Kamień/Brąz/Żelazo (web pin 07d2fbd72), wszystkie są w mapie valueLabel.
- Test: statyczny zakaz (tools/i18n-keys.mjs + i18n-overlay.test.mjs) oraz render PL/EN (5 testów). Na kodzie bazy 28d8e3485 (cofnięte src i locales, potem przywrócone) wszystkie 5 testów renderu i test zakazu statycznego padają. Oba pliki są na liście CI frontend-v2.yml.
- Codemod: bezpośrednie postaci z r5 (argument extra(), class, data-*, classList, porównanie, klucz obiektu, const) zostają literałem albo codemod przerywa.
- Usunięte dodatkowo uar-budynek, uar-historia, edpl-poziom: brak innych odwołań w repo (także w Rust).

## TESTY (własny świeży worktree na c9e8d9484, node 22.23.5)
- typecheck rc 0; test:i18n rc 0
- node --test (src i tools bez i18n.test.mjs): 175/175
- npm run check rc 0 (pin 426 plików, ui2, ui3: niezgodnych=0)
- verify:repin-render3 rc 0; vite build rc 0
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0
- git diff --check 28d8e3485 HEAD: czysto
- Sonda EN (8 harnessów, class/id/data-*/name/for): różnice tylko w l2, 129 rekordów, wszystkie wyłącznie data-lock-hint (tekst tooltipa, czytany tylko do wyświetlenia w buildModeHud.ts). Struktura elementów PL i EN identyczna we wszystkich rekordach. Potwierdza liczby Operatora.
  Uwaga do sondy: pierwszy bieg cycles EN dał fałszywe 3173 różnice (6494 rekordów zamiast 6395) po przerwaniu mojego wcześniejszego przebiegu limitem czasu; czysty powtórzony bieg: 6395/6395, 0 różnic.
- PL: liczby różnic harnessów wobec pinu web (main 2, l1a 205, c4 0, l2 471, cycles 2731, hud 842, cityux 0, ui2e-cycles 0) zgodne z raportem Operatora; main, l1a, l2, cycles, hud takie same jak w logach rund części B (scratchpad/uib).
- Niezależny skan przepływu (przez zmienne, pola, parametry, return) na całym src: brak rzeczywistego użycia tłumaczenia jako identyfikatora; trafienia to przelewanie typów i fallbacki z danymi.

## UWAGI (nie wymagają Obrony)
1. Reguła statyczna i codemod śledzą tylko bezpośrednie użycia i const. Zmierzone: `let k = 'Klasa'; d[k]` codemod konwertuje bez błędu; `['x', t('a')].join(' ')` i `let k = t('a'); data[k]` reguła przepuszcza. W obecnym src takich miejsc nie ma, a widoki z r5 chroni test renderu. Operator opisał to ograniczenie.
2. tools/i18n-codemod.mjs to nie "test/guard" (allowlista tools), ale zmiana wynika wprost z wymogu "Codemod nie może tego odtworzyć".
3. i18n-visible-text.test.mjs: niedomknięty atrybut data-* jest teraz pomijany do końca literału (dotyczy też data-lock-hint, którego wartość jest rysowana). Dziś żaden taki literał nie ma tekstu po otwarciu atrybutu.
4. W EN nazwy z danych (np. «Inżynieria») zostają po polsku: poza zakresem.

NIE_ZMIERZONO: natywne Tauri, widok EN w prawdziwej przeglądarce, przebieg CI na GitHubie, harnessy mutacyjne (sprawdzone tylko, że ich wzorce nie dotykają zmienionych linii), cargo (brak zmian Rust).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control (Obrona niepotrzebna)
DEPLOY/PUSH: NIE WYKONANO
