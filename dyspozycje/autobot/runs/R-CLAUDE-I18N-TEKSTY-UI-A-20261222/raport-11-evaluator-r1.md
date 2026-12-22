# R-CLAUDE-I18N-TEKSTY-UI-A-20261222 — Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-A-20261222
GOAL: część A wyciągania tekstów UI frontend-v2 do Fluent (PL dosłownie z weba, pin 07d2fbd72; szkic EN) oraz uwagi FC z WYBOR-JEZYKA.

## ZMIANY/COMMIT
Oceniany: 00dddbc8efb8842a937193e94e5e67cc7ededad9 (baza d7d82c584), 31 plików. Wszystkie w allowliście
(frontend-v2/src, frontend-v2/tools, locales, frontend-v2.yml). Brak zmian w gra/ i w Rust. Evaluator nie commitował.

## TESTY (własny świeży worktree; "baza" = git archive d7d82c584)
- typecheck rc 0; test:i18n 7/7; node --test src+tools 154/154; npm run check rc 0 (niezgodnych=0); vite build OK
  (index 261,34 kB, newGameFlow 82,80 kB); git diff --check rc 0.
- harness:newgame: baza i commit identycznie (oczekiwane=124, known_bug=6, nieoczekiwane=0, nieaktualne=0).
- harness:repin-ui3b: baza i commit 37 różnic, wyjściowy JSON identyczny.
- run-newgame-rust-path: 23 przypadki, 0 niespełnionych. harness:mapa-duza: rc 0.
- Mutacje harness:newgame: M01-M12 i M20-M34 wykryte (12/12 i 15/15). M13-M19: NIE_ZMIERZONO w biegu
  (wzorce występują dokładnie raz). Wzorce repin-ui3b: wszystkie 1x; mutate-newgame N19-N22 = 0x na bazie i po (zastane).
- Własne porównanie PL baza vs commit (jsdom): kreator 188 stanów, 0 różnic (tekst, title, aria-label, placeholder);
  widok sesji/start, 7 scenariuszy w tym błędy, save/load, kliknięcia heksów: 0 różnic.
- Parametry onStart i localStorage: baza == PL == EN (tłumaczenie nie przecieka do wartości dla Rust).
- EN: widok sesji bez polskich napisów UI; kreator: tylko dane katalogu/silnika (cywilizacje, macierz, podgląd,
  podpowiedzi liczby cywilizacji/miast). Brak "[klucz]". Przełączenie PL->EN->PL w sesji = świeży render.
  Ponowne otwarcie kreatora po zmianie języka: opisy trudności w nowym języku.
- Komunikaty newgame.ftl bez znacznika "# port": każdy fragment występuje w 07d2fbd72:gra/src/ui/newGameFlow.ts (0 braków).
- main.language.test: 5 własnych zepsuć main.ts, każde daje FAIL.
- Rust: civ_i18n osadza tylko common.ftl i menu.ftl, nowe pliki nie wpływają na testy Rust. cargo: nie uruchamiane (brak zmian Rust).
- Workflow GitHub: NIE_ZMIERZONO (bez pusha); kroki testowe przechodzą lokalnie (node 22.23.5).

## Kryteria z dispatchu
Teksty PL/EN zakresu A, lista B w raporcie, test wpięcia języka w main.ts, languageSetting.test.mjs w CI,
sekcja Ustawienia otwarta po przebudowie widoku: spełnione.

## Uwagi (nie wymagają Obrony)
1. Lista B Operatora liczy tylko literały z polskimi znakami. Poza nią zostają napisy UI bez diakrytyków:
   ui/mapUnitHudSkin.ts:17 ('Zamknij'), ui/naukaLabel.ts:3 ('Nauka'), ui/power-labels.ts:9 ('Moc'). Dopisać do B.
2. W EN ścieżki błędów w widoku sesji pokazują polskie komunikaty z controller/foundFirstCity.ts, saveLoad.ts,
   fieldPower.ts przez { $message }. Zgłoszone przez Operatora, te pliki są na liście B. Musi wejść do zakresu B.
3. tools/repin-ui3-manifest.json: onlyPort dla newGameFlow.ts urosło 292 -> 697 linii; dowód parytetu PL opiera się
   teraz głównie na harness:newgame. Do I18N-MANIFEST-2 (ECHO F1).
4. "Panel miasta" z dispatchu rozumiany jako panel pierwszego miasta; ui/cityPanel/* nie jest wpięty w main.ts (B).
5. Zastane, nie z tego commita: tytuł "Brak zapisu" przycisku Wczytaj zostaje po udanym zapisie (saveLoadPanel.ts).

## BLOKADY
brak

## RUNDY
1/5

## NASTĘPNY KROK
Final Control.

## DEPLOY/PUSH: NIE WYKONANO
