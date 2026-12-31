STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Obrona rundy 3 (zarzuty 1–4 z Evaluatora rundy 3) na bazie 5ef9d8330a: naprawa trafnych zarzutów (Prod. w EN, zrzut K1 w runie), odpowiedzi z dowodem, jawne decyzje właściciela dla zarzutów zależnych od intencji.

ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta, bez push.
- Allowlista tej rundy (commit obrony, `git add` konkretnych plików):
  - `locales/en/ui-city.ftl:11` — `k01a-fundament-prod = Production` (było `Prod.`, identyczne z PL `locales/pl/ui-city.ftl:11`).
  - `locales/en/ui-city2.ftl:559` — `k07b-p2-prod = Production` (było `Prod.`, identyczne z PL `locales/pl/ui-city2.ftl:579`; w tym samym pliku EN ma już `k07b-p2-produkcja = Production`, ftl:573).
  - `src-tauri/frontend-v2/src/main.cityPanel.test.mjs:771-772` (komentarz nad ENGINE_NAMES, opis wyjątków) i `:784` — `EN_SHARED_OK` bez wyjątku `|| text === 'Prod.'`.
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/19-d5-dump-K1-PRZED.json` — kopia zrzutu pomiaru K1 (PRZED), 108 482 B, z `/tmp/claude-0/s/978716030049/scratchpad/d5-dump.json`; zawiera 9 zakładek × 2 języki (pl: 157 unikalnych tekstów, en: 155).
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/20-obrona-r3.md` (ten raport).
- Nieśledzone `15-evaluator-r2.md` i `16-obrona-r2.md` nie są w tym commicie (nie należą do tej rundy).
- Bez zmian w src/ paneli, tools/, gra/. Bez zmian WERSJE.md.
- SHA commitu obrony: w polu `commit` wyniku.

ODPOWIEDZI NA ZARZUTY:

1. DO DECYZJI CZŁOWIEKA — zarzut dotyczy intencji właściciela, której wytwór nie rozstrzyga. Dowód z wytworu: `00-dispatch.md` K2 wymaga, aby „teksty z silnika tylko spisane z plik:linia dla właściciela”, czyli nazwy z silnika (Rzym, Wojownik, Zwiadowca, stolarnia) nie są tłumaczone przez frontend; `main.cityPanel.test.mjs:774-781` spisuje je z plik:linia (rust-port/engine/data/city-names-pools.json:120, units.json:3, units.json:299, buildings.json:3). Test `main.cityPanel.test.mjs:814-815` (`assert.deepEqual([...engineNames].sort(), [...ENGINE_NAMES].sort())`) wiąże zbiór wyjątków z tymi nazwami. Zielony test nie zamyka celu GOAL dla tych czterech nazw: pozostają po polsku w EN. Decyzja, czy tłumaczyć dane silnika, należy do właściciela (BLOKADA 1 poniżej).

2. PRZYJMUJĘ — zarzut trafny i dotyczył dwóch kluczy, nie jednego. Wyjątek `text === 'Prod.'` ukrywał polską wartość: `locales/en/ui-city.ftl:11` (k01a-fundament-prod) i `locales/en/ui-city2.ftl:559` (k07b-p2-prod, używany w zakładce produkcji `src-tauri/frontend-v2/src/ui/cityPanel/k07b-p2.ts:116,139`). Poprawka: obie wartości EN zmienione na `Production`; wyjątek usunięty z `main.cityPanel.test.mjs:784` (`const EN_SHARED_OK = (text) => /^[\d\s‹›×+\-·.:]*$/.test(text);`); komentarz (`:770-772`) przepisany, nie nazywa już „Prod.” angielskim skrótem. Dowód: przed poprawką test 19 czerwony, `shared` = `tab 0..8: Prod.` (9 zakładek, zrzut z biegu testu). Po poprawce `node --test src/main.cityPanel.test.mjs`: tests 27, pass 27, fail 0 (`r3-cp.log`); `node --test --test-name-pattern="EN panel repeats"`: pass 1.

3. PRZYJMUJĘ — zrzut zapisany w katalogu runu: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/19-d5-dump-K1-PRZED.json` (kopia bajt w bajt, 108 482 B). Zawartość sprawdzona: klucze `pl`, `en`, po 9 zakładek; unikalne teksty pl 157, en 155, zgodnie z 14-operator-r2.md. Uczciwie: nie zidentyfikowano w repo skryptu, który wygenerował ten zrzut (w raporcie 14-operator-r2.md opisano go jako „zrzut z testu montażu”, opcja „zrzuć tekst DOM”); odtwarzalnym źródłem tekstu jest funkcja `panelTexts()` w `main.cityPanel.test.mjs` (od ok. :757), która przechodzi drzewo DOM panelu. Zrzut jest PRZED poprawką z tej rundy (EN miał „Prod.”); po poprawce nie wykonano nowego zrzutu, więc liczby PO nie są podane.

4. DO DECYZJI CZŁOWIEKA — zarzut trafny co do faktu: pomiar i testy obejmują jeden fixture `CITY_WITH_UNITS` (`src-tauri/frontend-v2/src/cityPanel.fixture.mjs:11`; dane `src/gpu3d/testdata/city-panel.json`), bez stanu z budynkami i kolejką produkcji. Evaluator dopuszcza dwie drogi: kolejna runda z takim fixture albo jawna notatka w raporcie. W tej rundzie wybrano notatkę, bez nowego fixture: wynik K1/K2 dotyczy WYŁĄCZNIE stanu jednego miasta z fixture CITY_WITH_UNITS (9 zakładek, z otwartą kartą garnizonu). Wybór między kolejną rundą a akceptacją zakresu jednego stanu należy do właściciela (BLOKADA 2).

BLOKADY:
1. Nazwy z danych silnika zostają po polsku w EN: Rzym (rust-port/engine/data/city-names-pools.json:120; także civs.json:181), Wojownik (rust-port/engine/data/units.json:3, także title w jednostce `· 22/22 HP`), Zwiadowca (rust-port/engine/data/units.json:299, `· 10/10 HP`), stolarnia (rust-port/engine/data/buildings.json:3). Decyzja właściciela: tłumaczyć dane silnika czy nie. Dane silnika są poza allowlistą tego tematu. Cel tematu w tym punkcie NIE jest zamknięty. (Ustalenie Evaluatora 1.)
2. Pokrycie pomiaru: jeden stan (fixture CITY_WITH_UNITS, bez budynków i kolejki produkcji). Do decyzji: kolejna runda z fixture budynków i kolejki (`src-tauri/frontend-v2/src/cityPanel.fixture.mjs`, dane z `src/gpu3d/testdata/city-panel.json`) albo jawna akceptacja zakresu. (Ustalenie 4.)
3. Pomiar znacznikiem (`tools/dom-harness/i18n-dto-marker-entry.ts`) nie wykonany w tym temacie; pomiar K1 to zrzut DOM z testu montażu (zob. pkt 3 odpowiedzi).
4. Zakres K1 dla innych paneli (imperium, dyplomacja, nauka) nie zbadany w tej rundzie; spis zamontowanych paneli (plik:linia) nie był częścią zarzutów rundy 3.
5. Mutacja czerwieni z rundy 2 (raport 16-obrona-r2.md) nie została powtórzona po zmianie wyjątku w tej rundzie. Test 19 po poprawce nadal łapie polski tekst (przed poprawką czerwony), ale nowa mutacja nie była uruchomiona.
6. Prod.-test: nowy wygląd kolumny „Production” w EN nie był oglądany w przeglądarce ani w natywnej aplikacji Tauri (zgodnie z dispatchem bez natywnej aplikacji); możliwe przesunięcie układu zakładek do weryfikacji wizualnej.

TESTY (po poprawce, w `src-tauri/frontend-v2`):
- `node --test src/main.cityPanel.test.mjs`: tests 27, pass 27, fail 0 (log: scratchpad r3-cp.log).
- `npm run test:i18n`: exit 0.
- `npm run harness:i18n`: exit 0, WYNIK: PASS.
- `npm run harness:newgame`: exit 0, run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0.
- `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs`: tests 280, pass 275, fail 0, skipped 5 (w rundzie 2 raportowano 593 testów przy innym zestawie plików; ten zestaw odpowiada dzisiejszemu wywołaniu).
- KOD-EN (`tools/i18n/check-new-code-en.test.mjs`, z katalogu `tools/i18n`): pass 122, fail 0.
- `npm run typecheck`: exit 0. `npm run check`: exit 0.
- `git diff --check`: exit 0.
- Nie uruchamiano natywnej aplikacji Tauri, `npm run build`/`dev`, cargo (zmiany tylko w plikach tekstowych i testowym). CARGO_TARGET_DIR nie powstał.

RUNDY: 3/10 (obrona rundy 3; limit nieosiągnięty).

NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza commit obrony i punkty 2–3 (poprawki z dowodem), punkty 1 i 4 do decyzji właściciela (BLOKADY 1 i 2). Potem Final Control. Orkiestrator integruje; ta obrona nie integruje, nie pushuje, nie tworzy PR i nie merguje.

DEPLOY/PUSH: NIE WYKONANO
