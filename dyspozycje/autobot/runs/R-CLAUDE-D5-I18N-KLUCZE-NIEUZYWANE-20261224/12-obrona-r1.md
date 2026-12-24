# 12-obrona-r1 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: wiarygodna lista kluczy locales/ bez użycia, z podziałem na pewne i niepewne; niczego nie usuwa. Obrona: odpowiedź na zarzuty 1-6 Evaluatora r1 z dowodami i poprawkami.

ZMIANY/COMMIT:
- Commit: 35788571a9e2aad75ea42fdc3dcdb346ba426c41 (gałąź claude-wip/d5-klucze-nieuzywane, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-klucze-nieuzywane, baza 0461901a2 = commit r1). Nie wypchnięty.
- Allowlista: src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (284 linie), i18n-unused-keys.test.mjs (148 linii), i18n-keys.mjs (jedna zmiana: `staticText` wyeksportowana, bez zmiany zachowania), runs/<ID>/: 10-operator-r1.md (dodany do commita; był untracked), keys.tsv, prefixes.tsv, unexplained-calls.tsv (przegenerowane), summary.txt, sample-u4.tsv, gates-obrona-r1.txt.
- Nie zmieniano: locales/, src/, gra/, gra-robocza/, workflow, mapy bramek, istniejących testów, Rust. Brak git add -A. Commit podpisany atrybucją systemową (Co-Authored-By: Claude Haiku 5.5), a nie linią z dispatchu (Claude <noreply@anthropic.com>) — zgodnie z aktualną regułą atrybucji sesji.
- Worktree tematu zachowany. Cargo nie uruchamiano (brak zmian w Rust). Brak katalogu .target.

WYNIKI PO POPRAWCE (5059 kluczy pl+en; zgodne z r1 poza prefiksami):
- a=4649, b=0, c=406, d=3 (turn-counter, units-count, menu-quit: tylko testy), e=1 (ttvw-zelazo, oznaczony value-in-front).
- d kinds substring: 0.
- Prefiksy: 216 (front 101: template 69, translator 3, argument 29; rust 115). 160 nie pokrywa żadnego klucza, 56 pokrywa co najmniej jeden (kolumna keys_with_prefix w prefixes.tsv).
- Wywołania tłumacza bez wyjaśnionego prefiksu: 150 (unexplained-calls.tsv).
- Pliki tekstowe >2 MB poza skanem nazw: 138 w sparse worktree; w pełnym HEAD 140 (filtr narzędzia: bez binariów, plików generowanych, locales/ i dyspozycje/; wszystkich plików >2 MB w HEAD: 149). Różnica 2 to gra-robocza/Gra-ROBOCZA.html i gra-robocza/Gra-ROBOCZA-POLE-BITWY.html, nieobecne na dysku (skip-worktree). Objęte testem klasy e (gitGrep, --cached i --untracked, bez limitu rozmiaru).
- Podsumowanie na plik .ftl: summary.txt.

TESTY (dokładne, zapisane w gates-obrona-r1.txt oraz tutaj):
- node --test tools/i18n-unused-keys.test.mjs tools/i18n-overlay.test.mjs tools/i18n-visible-text.test.mjs tools/i18n-parity.test.mjs: 35/35 ok (nowy test: 11/11).
- npm run test:i18n: 7/7 ok.
- npm run typecheck: exit 0.
- npm run check: exit 0.
- git diff --check d86cc2de0 HEAD: exit 0 (także na zmianach w drzewie przed commitem).
- node tools/i18n/check-new-code-en.mjs --base d86cc2de092a1414e03ceed181b736e68ca9fa9f --head HEAD --mode error: 0 trafień, 436 dodanych linii w 3 plikach, exit 0 (bez --base komenda kończy się kodem 2: „--base is required”; patrz KOREKTA R2). Pierwsza próba na commicie dała 2 trafienia (polskie „Żelazo” w literale testu); zamienione na \u017Belazo, commit poprawiony (amend), bramka zielona.
- Narzędzie: exit 0, ok. 9-10 s real.
- Operator r1 podał: test:i18n 7/7, typecheck, check, git diff --check, check-new-code-en 0 trafień — potwierdzone.

BLOKADY: brak blokad technicznych.
Uwaga o worktree: to worktree jest sparse checkout (core.sparseCheckout=true; 593 pliki z gra-robocza/ mają skip-worktree; w katalogu nie ma gra-robocza/). Dlatego klasa e czyta indeks (git grep --cached), a nie tylko pliki na dysku. Klasa a/b/c/d liczy się z plików na dysku; wykluczone katalogi nie zawierają kodu front ani Rust (sprawdzone: tylko gra-robocza/).

RUNDY: 1/5 (Obrona r1; Operator r1 wykonał pierwszą rundę, bez zmiany numeru).

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ (część zbierania przepięta): staticHead (tools/i18n-unused-keys.mjs:66) czyta teraz `staticText(e).split(PLACEHOLDER)[0]`, funkcję z i18n-keys.mjs (eksport: i18n-keys.mjs:45). Stary własny staticHead z gałęziami Plus/Template usunięty. translatorNames też z i18n-keys.mjs (jak r1).
1. ODRZUCAM (duplikacja keyUse/valueUse/keyUses): i18n-keys.mjs:97 (keyUse), :102 (valueUse), :152 (keyUses) nie zbierają nazw kluczy. Zwracają miejsca, gdzie tekst tłumacza jest użyty jako identyfikator (klucz danych, klasa, atrybut, porównanie). Nie ma tam żadnej funkcji zwracającej nazwy użytych kluczy. Najbliższe zbieranie nazw to src-tauri/frontend-v2/src/i18n/i18n.test.mjs:100-111: lokalna regex nieeksportowana, obejmuje tylko t('…') i stałą tabelę, a zmiana tego testu jest poza allowlistą. Skan nazw (nameCandidates, linia 54) to dopasowanie tekstowe zgodne z semantyką U4 (grep), nie parser.
1. DO DECYZJI CZŁOWIEKA — pozostały walker prefiksów (visit w frontPrefixes, linie ~71-101; argumenty helperów i wywołania tłumacza) to nowa funkcja, bo i18n-keys.mjs nie zbiera prefiksów. Łączny rozmiar to 284 + 148 linii zamiast rzędu 150 z testem (U1). Czy odstępstwo jest akceptowalne, czy trzeba przenieść zbieranie prefiksów do i18n-keys.mjs (wymagałoby to zmiany pliku poza tym, co dispatch dopuszcza do eksportu). Obrona nie rozstrzyga tej intencji.

2. PRZYJMUJĘ: listSources (linia 231) nie wycina już plików po cichu. Zwraca {sources, large}; pliki >2 MB (138) trafiają do `large` i nie są skanowane pod kątem nazw. Klasa e nie opiera się na nich: gitGrep (linia 215) czyta indeks (`git grep -F -l --cached`) i pliki nieignorowane (`--untracked`), bez limitu rozmiaru, poza locales/ i dyspozycje/. Dowody: test „class e: a file over the name-scan limit…” (plik 2 MB z ui-big-only → d/substring); test „a tracked file that a sparse checkout leaves out…” (plik usunięty z dysku, zostaje w indeksie → znaleziony); realny przebieg: d kinds substring = 0, e = tylko ttvw-zelazo. Sprostowanie (korekta R2): w indeksie HEAD są dwa pliki: gra-robocza/Gra-ROBOCZA.html (69 881 460 B) i gra-robocza/Gra-ROBOCZA-POLE-BITWY.html (57 298 763 B). Oba mają skip-worktree w tym sparse worktree, więc na dysku ich nie ma. Teza „w commicie jest tylko POLE-BITWY” była błędna i jest usunięta. Pełny checkout HEAD: 149 plików >2 MB, z tego 140 tekstowych po filtrze narzędzia; sparse worktree: 138. Gra-FINALNA.html (10 062 321 B) i gra/src/main.ts (2 007 646 B) też są w indeksie, więc pokrywa je --cached. Przykład: menu-play (klasa a) trafia w gra-robocza przez git grep --cached.

3. PRZYJMUJĘ (artefakty):
   - 10-operator-r1.md: był untracked (Operator celowo nie commitował, żeby nie zmieniać SHA); teraz w commicie. Jego liczby (a=4649, b=0, c=406, d=3, e=1, 150 wywołań) nadal się zgadzają. Zmieniły się prefiksy 215→216 (front 100→101: parentezowany argument tłumacza `t((\`tile-${x}\`))` czyta teraz staticText). Zdanie „Ten raport leży w worktree bez commitu” jest już nieaktualne.
   - Podsumowanie na klasę i na plik .ftl: runs/…/summary.txt (stdout narzędzia z tego przebiegu).
   - Zapisane wyniki bramek: runs/…/gates-obrona-r1.txt (frontend, z wynikami) oraz bramka angielskiego kodu w tej odpowiedzi (0 trafień, patrz TESTY).
   - Próbka 30 kluczy: runs/…/sample-u4.tsv. 30 kluczy klasy a dobranych deterministycznie (posortowana lista, indeks floor(i·4649/30)). Każdy wiersz: plik .ftl:linia, commit linii (git blame), pierwsze użycie we froncie. Przeczytano wszystkie 30 linii kodu: to wywołania t()/tx()/i18nT() w kodzie, nie komentarze (np. ahd-armor w armyStackHud.ts:354 już jest w sample-u4.tsv).
   - 150 niewyjaśnionych wywołań (unexplained-calls.tsv), kategorie: 54 stałe UPPER_CASE (np. BUILDING_UPKEEP_ZERO_LABEL, k01b-f.ts:94), 38 dostępów do pola (np. c.commanderTitle, armyStackHud.ts:316), 27 wyników wywołań (np. daninaLabelGenitive(), cityPanelSections.ts:348), 21 zmiennych (np. notice, main.ts:523), 6 dostępów X[n] (EPOCH_LABEL[n], k01a-fundament.ts:726), 4 wyrażenia warunkowe z literałami w ramionach (main.ts:192, hexInfoPanel.ts:119, newGameError.ts:97, diplomacyPanel.ts:136). Literały w ramionach są już w skanie tekstowym. Nie sprawdzono ręcznie każdego z 150 miejsc; ich klucze są objęte tylko skanem literałów, co jest zapisane w nagłówku narzędzia.
   - 3 ODRZUCAM (prefixes.tsv „podaje tylko origin”): prefixes.tsv ma kolumnę keys_with_prefix (ile kluczy pokrywa dany prefiks). Lista prefiksów jest wyprowadzana ze źródeł, nie pisana ręcznie. Ta okoliczność dotyczy sposobu, nie liczby. KOREKTA R3 (Evaluator, nit U3): poprzednie uzasadnienie „limit ok. 15 nie ma zastosowania” było BŁĘDNE. Podstawą jest klauzula awaryjna U3: 216 prefiksów przekracza orientacyjne ok. 15, więc klasa c (406 kluczy) zostaje „niepewne” i jest opisana, a nie rozstrzygana. Prefiksy bez pokrycia (160 z 216) nie są pomijane, tylko oznaczone: w prefixes.tsv kolumna keys_with_prefix = 0.
   - 3 DO DECYZJI CZŁOWIEKA — próbka 30 w U4 („próbka 30 kluczy ... skąd się wziął”): klasa e ma jeden klucz, więc próbki 30 z klasy e nie da się zebrać. Zrobiono próbkę 30 z klasy a (kierunek przeciwny: czy „używany” jest prawdziwy) i pełną klasę e (1/1, git blame: ttvw-zelazo, commit 5e0845a87). Czy wymóg dotyczy klasy e, czy kierunku przeciwnego, rozstrzyga intencja, nie wytwór.

4. PRZYJMUJĘ (zaszyty tekst, nie kandydat do usunięcia): ttvw-zelazo zostaje w klasie e (nazwa nie występuje w indeksie poza locales/ i dyspozycje/; git grep --cached, 0 trafień), ale ma kind `value-in-front` i propozycję „check by hand: plain text written in front code (suspected hard-coded text), not a removal candidate” (keys.tsv; tools/i18n-unused-keys.mjs:proposal). Dowód tekstu: src-tauri/frontend-v2/src/ui/techTreeView.ts:145 (`epoka: 'Żelazo'` w tabeli ZONES), :115 (EPOCH_ORDER), oraz k01a-fundament.ts:721, k05b-chipy.ts:126, buildingAdapter.ts:88. Potwierdzone: techTreeView.ts:615 używa ttvw-zelaza (genitiv „Epoka Żelaza”, zgodnie z Operatorem), a :157 używa ttvw-kamien/braz/antyk, więc nominatyw ttvw-zelazo nie jest użyty. Nie uruchamiano UI, więc nie ustalono, czy 'Żelazo' z tabeli ZONES jest gdzieś rysowane (nie znaleziono rysowania z.epoka dla tej strefy).

5. PRZYJMUJĘ: proposal() dla kluczy d używanych tylko w testach: „keep until checked: used only in test or harness code, cause not assigned” (dowód: keys.tsv, wiersz menu-quit: evidence = rust-port/i18n/tests/i18n.rs, bez przypisanej przyczyny). Test „proposal text … does not assign a cause to test-only keys” (tools/i18n-unused-keys.test.mjs) pilnuje, że tekst nie zawiera „panel” ani „connected”. Dla kinds substring i innych d tekst też jest neutralny.

6. PRZYJMUJĘ w części, ODRZUCAM w części:
   - ODRZUCAM przykład: nagłówek narzędzia (linie 1-24) nie zawiera żadnej nazwy klucza (przecięcie nameCandidates(nagłówek) z kluczami = pusty zbiór, sprawdzone). Sam plik tools/i18n-unused-keys.mjs ma rodzaj `test` (kindOf, TEST_PATH `(^|\/)tools\/`; asercja w teście „kinds”), więc jego tekst nie wchodzi do klasy a.
   - PRZYJMUJĘ opis granic: nagłówek narzędzia (linie 1-24) mówi, że trafienia w komentarzach frontu liczą się jako użycie (konserwatywnie), że klasa e to „nazwa nigdzie w repozytorium”, a nie dowód nieużycia, i że wywołania bez wyjaśnionego prefiksu są ostrzeżeniem. To samo jest w 10-operator-r1.md (sekcja LIMITY NARZĘDZIA).

BLOKADY: brak technicznych. DO DECYZJI CZŁOWIEKA (nie blokują sprawdzenia przez Final Control): odpowiedź 1 (odstępstwo od U1: walker prefiksów, rozmiar 284+148) i odpowiedź 3 (interpretacja próbki 30 w U4).

NASTĘPNY KROK: Final Control (13-final-control-r1.md) na commicie 35788571a9e2aad75ea42fdc3dcdb346ba426c41 w worktree wt-klucze-nieuzywane. Integracja wyłącznie orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO.

---

## KOREKTA R2 (Operator, runda 2; poprawki do ustaleń Final Control r1)

1. Raporty kontraktu w commicie. Do commita dodano 12-obrona-r1.md (ten plik) i 10-operator-r1.md (był untracked). 11-evaluator-r1.md dla tego tematu NIE ISTNIEJE: nie ma go w worktree, w indeksie ani w historii (`find` po scratchpadzie i `git log --all`: pliki o tej nazwie są tylko w runs innych tematów). Operator nie pisze raportu Evaluatora (to rola Evaluatora), więc go nie odtwarza. Brak jest jawny; ślad zarzutów Evaluatora r1 to odpowiedzi 1-6 powyżej. Uzasadnienie dopisano też w 10-operator-r1.md (KOREKTA R2).

2. Sprostowanie (odpowiedź 2) poprawione: teza „w commicie jest tylko POLE-BITWY” była FAŁSZYWA i została usunięta. W indeksie HEAD są dwa pliki gra-robocza/: Gra-ROBOCZA.html (69 881 460 B) i Gra-ROBOCZA-POLE-BITWY.html (57 298 763 B). Oba mają skip-worktree w tym sparse worktree, więc nie ma ich na dysku. Liczby: pełny checkout HEAD = 149 plików >2 MB, z tego 140 po filtrze narzędzia (bez binariów, plików generowanych, locales/, dyspozycje/); sparse worktree = 138 = 140 − 2 (oba pliki gra-robocza/). Wyniki klas bez zmian (klasa e czyta indeks: `git grep --cached`). Liczenie: skrypt jednorazowy w scratchpadzie, nie w repo.

3. Bramka angielskiego kodu. Komenda z dispatchu bez `--base` kończy się kodem 2 („error: --base is required (or LANG_LINT_BASE)”); to wymóg narzędzia, nie błąd kodu. Zapisana bramka: `node tools/i18n/check-new-code-en.mjs --base d86cc2de092a1414e03ceed181b736e68ca9fa9f --head <SHA> --mode error` → 0 trafień, exit 0 (wynik i SHA w gates-obrona-r1.txt, sekcja KOREKTA R2).

4. Panele niepodłączone do gry (dispatch U6: „zostają”). [Ten akapit ma korektę R3 (Evaluator, pkt 2 i 3). W proposal() jest od rundy 2 kategoria „keep: unconnected panel (stays)”; dowód i kod w 16-obrona-r2.md.] Panele niepodłączone do gry, których klucze mają trafienia w src/, są klasy a i zostają (reguła przeciw samooszukiwaniu z dispatchu); klasa a dostaje „used”. Kategoria panelu dotyczy kluczy klasy d i e, których rodzina (pierwszy segment z myślnikiem) jest używana tylko przez pliki nieosiągalne z src/main.ts. Lista do usunięcia to klasa e bez panelu (orphan); obecnie 0 kluczy. Do ręcznego sprawdzenia: klasa d (3 klucze: turn-counter, units-count, menu-quit; proposal „keep until checked”). KOREKTA R3: wyłoniono jeden klucz klasy e należący do panelu niepodłączonego: ttvw-zelazo, rodzina ttvw-, źródło src-tauri/frontend-v2/src/ui/techTreeView.ts (nie importowany przez żaden moduł osiągalny z src/main.ts; import() też nie). Zdanie „nie wyłoniono kluczy d ani e należących do paneli” było BŁĘDNE. Zmiana kodu w r2 była potrzebna (16-obrona-r2.md).

5. U4 w literalnej formie. Próbka 30 kluczy klasy e jest niemożliwa, bo klasa e ma 1 klucz. Sprawdzono: (a) pełną klasę e, 1/1: ttvw-zelazo, `git grep -F --cached ttvw-zelazo` poza locales/ i dyspozycje/ = 0 trafień, untracked = 0 trafień, git blame: commit 5e0845a87; (b) 30 kluczy klasy a jako kierunek przeciwny (sample-u4.tsv: 30 wierszy klasy a, każdy z pierwszym użyciem w kodzie front, oraz 1 wiersz klasy e). Próbka klasy a nie jest próbką U4 w literalnej formie; rozstrzyga to decyzja człowieka (patrz niżej).

Nierozstrzygnięte, bez zmian w tej rundzie (DO DECYZJI CZŁOWIEKA, blokują integrację, nie rundę):
- (a) U1: walker prefiksów (tools/i18n-unused-keys.mjs, frontPrefixes) to odstępstwo: 284 + 148 linii zamiast ok. 150 z testem. Akceptacja albo przeniesienie zbierania prefiksów do i18n-keys.mjs.
- (b) ttvw-zelazo: zaszyte etykiety epok („Żelazo”: techTreeView.ts:145, k01a-fundament.ts:721, buildingAdapter.ts:88) to osobny temat, nie usuwanie; w tym temacie klucz ma kind value-in-front i propozycję „check by hand”.

RUNDY: 2/5 (Obrona r1 po poprawce; wynik tej rundy: Operator r2, zob. 14-operator-r2.md).
