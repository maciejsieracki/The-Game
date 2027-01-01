STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda. Runda 2: rozstrzygnięcie epoki 9 (dopisek D5) jako odstępstwo, potem wpięcie run-k04b-units w CI i bramkę.
ZMIANY/COMMIT: brak zmian kodu w commicie tematu. Eksperyment (wpis w tools/i18n-web-divergence.json, pozycja w tools/dom-harness/k-odstepstwa.mjs, krok w .github/workflows/frontend-v2.yml, wzorzec w tools/bramki-przed-push.map.json, usunięcie wyjątku z tools/dom-harness-ci-exceptions.json) został cofnięty po testach: worktree wrócił do stanu b7ccaf446a (git status czysty). Jedyny commit tej rundy: raport 14-operator-r2.md. Allowlista: katalog runu.
TESTY:
- PRZED (pin edb8fb56 = git archive gra/src gra/data): run-k04b-units rc=1, PRZYPADKI=98 OK=97 ROZNICA=1 (jedna różnica: appendRecruitMilitaryResourceStrip, epoka 9). Czas real 1,11 s / user 0,82 s.
- Eksperyment z dopiskiem D5 (wpis rejestru + wpis k-odstepstwa): run-k04b-units rc=0, PRZYPADKI=98 OK=98 ROZNICA=0. Czas real 0,98 s / user 0,81 s. Port nie zmieniony (k04b-stock.ts:100 „Epoka 9”).
- Eksperyment, pełny zestaw node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 332, pass 326, fail 1, skipped 5. Jedyna czerwień: tools/i18n-ticket-number.test.mjs:224 „K4: odstępstwo od webu jest jawne…” (szczegóły w BLOKADY).
- Eksperyment: node tools/check-dom-harness-ci.mjs rc=0 (harness files reached from CI: 62; run-*.mjs poza CI z wpisem: 19); node --test check-dom-harness-ci, k-odstepstwa (obie wersje): 34/34 pass; actionlint frontend-v2.yml rc=0; node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs: 84/84 pass; mutate-k04b-units --pin-dir: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0 rc=0 (pliki harnessu nie były zmieniane); git diff --check czysto.
- Po cofnięciu: run-k04b-units rc=1 ROZNICA=1 (stan jak PRZED); node --test tools/i18n-ticket-number.test.mjs: 8/8 pass. Stan końcowy gałęzi = stan sprzed rundy, bez regresji.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri. Pin tymczasowy w scratchpadzie, usunięty po testach.
BLOKADY:
- Niezmiennik K4 strażnika rejestru odrzuca wpis dla epoki 9. Miejsce: src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs:133-153 (divergenceViolations) i test :224. Dwa błędy:
  1. „wartość w locales (null) różni się od zadeklarowanej (Epoka 9)” (linia 141): K4 wymaga, aby value było wartością klucza w locales/pl. „Epoka 9” nie jest kluczem Fluent: składa się w kodzie z `${t('k01a-fundament-epoka')} ${input.epoch}` (k04b-stock.ts:100).
  2. „webValue nie zawiera numeru zgłoszenia ani skrótu P-A” (linia 152): dla rodzaju innego niż nazwa-z-kodu i diakrytyki K4 wymaga w webValue znacznika wycieku. „Epoka Epoka 9” go nie ma. Rodzaj nazwa-z-kodu też odpada: wymaga odesłania do „decyzja właściciela” (to zlecenie orkiestratora, nie decyzja właściciela) i nazwy z kodu w webValue (codeNamesIn).
  Nie ma uczciwego wpisu zgodnego z K4 bez zmiany strażnika. Nie obchodziłem go (np. sztucznym rodzajem albo dopisaniem znacznika do webValue), bo to zmieniłoby sens odstępstwa.
- Dlatego run-k04b-units nie został wpięty w CI ani bramkę: bez wpisu jest czerwony (ROZNICA=1), a z wpisem zawodzi test K4.
- Uwaga o zleceniu: dopisek r2 poleca wpis do i18n-web-divergence.json z uzasadnieniem „zlecenie orkiestratora”. Ten wariant wymaga zmiany strażnika K4, której dopisek nie przewiduje.
- Uwaga o trailerach commita: zgodnie z nagłówkiem sesji użyto Co-Authored-By: Claude Haiku 5.5 (a nie Claude <noreply@anthropic.com> z dispatchu).

RUNDY: 2/10 (runda 2 zużyta; rundy 3-10 bez zmian).

NASTĘPNY KROK: DECISION_REQUIRED dla właściciela (nie przez ten temat). Do wyboru:
  A. Rozszerzyć K4 (tools/i18n-ticket-number.test.mjs:133-153) o jawny rodzaj dla podwójnej etykiety numerycznej epoki, z wpisem w REJESTR-RUST.md:4233 i uzasadnieniem zgodnym z prawdą (zlecenie I18N-ERA-FORMA). Wymaga decyzji właściciela, bo dotyka strażnika K4.
  B. Dopuścić w tools/dom-harness/k-odstepstwa.mjs wpisy bez klucza rejestru (zmiana sprawdzTabele). Też poza zakresem tematu.
  C. Pozostawić run-k04b-units czerwony i poza CI z wyjątkiem (stan obecny). Dalsza runda nie ma wtedy wykonalnego kroku.
  Po wyborze A lub B: runda 3 tego samego ID, wpis rejestru/tabeli, run-k04b zielony, wpięcie w frontend-v2.yml (po linii dom-k04-units-b2), wzorzec w tools/bramki-przed-push.map.json (frontend-v2-harnesy-k i rozbieznosci), usunięcie wyjątku z dom-harness-ci-exceptions.json, potem Evaluator i Final Control.

DEPLOY/PUSH: NIE WYKONANO
