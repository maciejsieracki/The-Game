STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: zmierzyć na żywo kanały zapisu w oknie ataku AI, zapis poza oknem, tryb domyślny i zgodność po wczytaniu; rozstrzygnąć, czy FALA 955 jest poprawna.
ZMIANY/COMMIT: kandydat 30a703a29 (baza dc4149b70; `git merge-base --is-ancestor` rc=0, baza jest przodkiem). `git diff --stat dc4149b70 30a703a29`: 11 plików, +483 (gra/tools/save-block-live-verify-q1.cjs, runs/<ID>/10-operator, 30-obrona, 8 JSON w wyniki/). gra/src i gra/data: 0 zmienionych plików. Allowlista: zgodna. `grep Escape` w harnessie: tylko komentarz (linia 310); buildingCostPace: 'wysoki' (linia 42).
TESTY: Własne bramki (tsc, 5 referencyjnych, testy tematu) NIE URUCHOMIONE: w worktree brak gra/node_modules, a kandydat nie zmienia gra/src ani gra/data, więc wynik bramek byłby identyczny jak na bazie (wniosek z diffu, NIE_ZMIERZONO). Ocena opiera się na analizie kandydata, raportu obrony i JSON-ów; pomiarów żywych nie powtarzałem.
OCENA ZARZUTÓW (bez etykiet ról):
 1. Brak tabeli: usunięty (tabela jest), ale potwierdza luki w wymaganych punktach (patrz nowy zarzut).
 2. Fałszywe twierdzenie o harnessie: wycofane z dowodem. OK. Harness autosave-retry-ai-window-live.cjs nadal nieuruchomiony.
 3. Escape: usunięty z harnessu, zweryfikowane grepem. OK.
 4. Sprzeczność notka/saved=true: wyjaśnienie (round-trip w oknie wczytuje stan i kasuje okno) spójne z dwoma identycznymi przebiegami kontrolnymi; przyjmuję.
 5. buildingCostPace: poprawione na 'wysoki'. OK.
 6. Czysta kontrola: dodana (8/8 tur zgodnych w 3 wariantach, kontrola deterministyczna). OK.
 7. Toast poza oknem: wychwycony tylko w 2 z 7 przebiegów; Menu->Zapisz poza oknem nie zmierzony czysto. Zarzut trwa.
 NOWY ZARZUT FC (NAPRAW): dispatch w punkcie (2) wymaga zapisu ręcznego w turze BEZ okna oraz autozapisu EOT, a w punkcie (3) trybu domyślnego w każdej turze (ziarna 4242 i 777). Obrona sama deklaruje NIE_ZMIERZONO: tura bez okna (ręczny i autozapis EOT), ziarno 777 tryb domyślny, Menu->Zapisz po bitwie, harness autosave-retry nieuruchomiony. To brak wymaganego kryterium binarnego (luki w tabeli), a nie uwaga do odłożenia.
CO ZMIERZONE I WIARYGODNE: w oknie ataku (ziarna 4242 i 777, tryb manualny) Ctrl+S, Menu->Zapisz i przycisk Zapisz odrzucone z notką; po bitwie Ctrl+S i round-trip działają (saved=true); zgodność tur 4-11 z kontrolą 8/8 w trzech wariantach; w trybie domyślnym (4242) flaga awaiting bywa ustawiona bez okna przedbitewnego, a zapis w tej turze blokuje scena bitwy.
BLOKADY: (1) tura bez okna: zapis ręczny i autozapis EOT NIE_ZMIERZONO; (2) ziarno 777 tryb domyślny NIE_ZMIERZONO; (3) Menu->Zapisz po bitwie bez rozróżnialnego komunikatu (weryfikować stanem slotu zamiast toastem); (4) harness autosave-retry-ai-window-live.cjs (b1c46eb82) nieużyty. Rozstrzygnięcie FALI 955: w zmierzonych punktach brak dowodu błędu, całościowo nierozstrzygnięte.
RUNDY: runda 3 Operatora w kolejce (po rundzie 1 Operatora i rundzie 2 obrony). Werdykt FC: FAIL, powrót do Operatora z tym samym ID.
NASTĘPNY KROK: Operator: dopisać do harnessu i zmierzyć (a) turę bez okna: Ctrl+S, Menu->Zapisz oraz autozapis EOT (po jednym na turę), (b) ziarno 777 tryb domyślny, wszystkie kanały, (c) Menu->Zapisz po bitwie weryfikowane stanem slotu. Wszystko przy maksimum ustawień. Potem werdykt OK/błąd dla FALI 955.
UWAGI-DLA-ORKIESTRATORA: brak nowych znalezisk poza zadaniem BATTLE-SAVE-MSG (#284). Uwaga procesowa: w worktree FC brak node_modules, bramki wymagają osobnego npm ci (wolne 9,1 GB).
DEPLOY/PUSH: NIE WYKONANO
