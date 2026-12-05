# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — obrona Operatora (runda 3/5, odpowiedź na zarzuty 1–6 Evaluatora)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: dopełnić pomiar (ziarna, bisect presetów, tryb ręczny) i odpowiedzieć na każdy zarzut ACCEPT/REJECT z dowodem. Kod gry bez zmian (gra/src i gra/data identyczne z bazą 9664cb17f).
BAZA: 9664cb17f (origin/main). Kandydat obrony: c2c3b1ca9 + commit tej obrony (tylko ten raport).
MODEL: Operator Haiku (runda 3/5 — dispatch; uzasadnienie Sonnet wg dispatchu rundy 3 nie zmienione).

## Odpowiedzi na zarzuty

### Zarzut 1 — zakres pomiaru (jedno ziarno, powtórzenia identyczne, bisect tylko na bitwa_duza_pole) — PRZYJMUJĘ, WYKONANE

Powtórzenia w obrębie ziarna są identyczne (potwierdzone: HEAD, bitwa_duza_pole, ziarno 1 — 1148 kroków w r3 i ponownie 1148 w tej rundzie; ziarno 2 — 1116). Zatem jedynym realnym rozrzutem jest ziarno, i uzupełniłem pomiar o ziarna 2 i 3.

Macierz pomiarów w tej rundzie (AUTO, 1 przebieg na ziarno; trzy commity × trzy presety × trzy ziarna, tryb AUTO):

| commit | preset | ziarno 1 | ziarno 2 | ziarno 3 |
|---|---|---|---|---|
| HEAD c2c3b1ca9 | bitwa_duza_pole | 1148 kr.; do/bok/od 51,1/6,0/42,9 % | 1116 kr.; 52,0/6,5/41,5 % | 997 kr.; 61,8/6,9/31,3 % |
| HEAD c2c3b1ca9 | konnica | 3020 kr.; 54,7/7,7/37,6 % | 2892 kr.; 54,9/10,5/34,6 % | 2834 kr.; 56,7/11,3/31,9 % |
| HEAD c2c3b1ca9 | rzym_grecja | 4644 kr.; 58,8/8,1/33,0 % | 5013 kr.; 58,2/8,2/33,6 % | 5137 kr.; 61,9/7,4/30,8 % |
| 1c4d3b5e6 | bitwa_duza_pole | 1088 kr.; 58,8/7,0/34,2 % | 1113 kr.; 51,8/6,8/41,4 % | 1829 kr.; 67,4/5,2/27,4 % |
| 1c4d3b5e6 | konnica | 3404 kr.; 51,3/10,5/38,2 % | 3432 kr.; 48,9/7,9/43,1 % | 3346 kr.; 46,6/7,8/45,6 % |
| 1c4d3b5e6 | rzym_grecja | 5059 kr.; 59,6/9,3/31,1 % | 4980 kr.; 62,2/8,3/29,5 % | 5292 kr.; 55,1/8,5/36,4 % |
| a7382f5d8 | bitwa_duza_pole | 1780 kr.; 55,6/4,2/40,2 % | 1469 kr.; 44,9/2,1/53,1 % | 1610 kr.; 54,8/6,3/38,9 % |
| a7382f5d8 | konnica | 3609 kr.; 49,9/13,6/36,5 % | 3249 kr.; 42,5/13,4/44,1 % | 3396 kr.; 48,4/13,8/37,8 % |
| a7382f5d8 | rzym_grecja | 4731 kr.; 53,0/6,9/40,1 % | 4363 kr.; 63,1/4,9/32,1 % | 4614 kr.; 57,2/5,6/37,2 % |

Legenda: do/bok/od = udział kroków przed kontaktem zmniejszających / nie zmieniających (bok) / zwiększających odległość do najbliższego wroga, wszystkie jednostki (sonda `battle-sideways-probe.cjs`, pole `fwd/lat/bwd` przy `pre`). Surowe JSON: `scratchpad/r3d/out*/`, `scratchpad/r3d/bis/<sha>/`, `scratchpad/r3d/head-bitwa/`, `scratchpad/r3d/man/`.

Wniosek z macierzy: rozrzut między ziarnami (np. bitwa „od” 31–53 %) jest tego samego rzędu co rozrzut między commitami. Nie widać monotonicznego trendu w żadnym kierunku. Odpowiedź na zarzut 1: zakres rozszerzony do 3 ziaren × 3 presetów × 3 commitów; kryterium dispatchu (≥3 scenariusze × ≥5 powtórzeń) NIE jest spełnione co do „≥5 powtórzeń” — powtórzenia w ziarnie są identyczne, więc zamiast nich użyto ziaren (bez powtórek tego samego ziarna). To jest jawna odchyłka od litery dispatchu, uzasadniona zerową wariancją w ziarnie.

### Zarzut 2 — bisect po metryce „kroki w kontakcie”, presety konnica/rzym tylko na HEAD, commity pośrednie niemierzone — PRZYJMUJĘ, WYKONANE CZĘŚCIOWO

- Konnica i rzym_grecja zmierzone na a7382f5d8 i 1c4d3b5e6 (ziarna 1–3), patrz tabela wyżej. Wynik: NIE ma spójnego pogorszenia udziałów bok/od między tymi commitami; kierunki zależą od presetu (konnica: bok 13,6 % → 8,7 % (średnia 3 ziaren); rzym_grecja: bok 5,8 % → 8,7 %; bitwa: bok 4,2 % → 6,3 %).
- Etykietę „pierwszy zły commit” dla 1c4d3b5e6 WYCOFUJĘ w odniesieniu do metryki ruchu. Poprawne sformułowanie: 1c4d3b5e6 jest PIERWSZYM commitem z krokami po ciosie przez `_continueAfterStrike` (kroki w kontakcie 3 → 78); metryki udziału ruchu bocznego/cofania się nie pogarszają się w nim systematycznie.
- Commity pośrednie między a7382f5d8 a 1c4d3b5e6 (FALE 741, merge'e): NIE ZMIERZONO. Pozostaje otwarte, czy któryś z nich wprowadził kroki po ciosie (nie było to celem bisectu tej rundy).

### Zarzut 3 — metryka ruchu bocznego nie spada po usunięciu kroków po ciosie — PRZYJMUJĘ (wnioski skorygowane)

Zgadzam się z Evaluatorem: mutacja VA (reszta ruchu po ciosie przepada) obniża kroki wsteczne i oscylacje (w bitwa: osc 11,2 → 3,0 %, bwd 413 → 296), ale NIE obniża udziału ruchu bocznego (lat 58 → 61 w jego mutacji, udział 6,0 → 7,1 %). Dlatego w tej rundzie NIE nazywam tego mechanizmu „bieganiem na boki”. Poprawny opis zmierzony: jednostka po ciosie cofa się lub przesuwa w bok względem wroga, którego właśnie uderzyła, a w następnej turze wraca (oscylacja A→B→A). Ruch czysto boczny (w miejscu względem najbliższego wroga) to w całej bitwie 2–14 % kroków — sam w sobie nie wykazuje regresu (patrz macierz).

### Zarzut 4 — flagi ranged i etykieta „strzelcy (Hastati i łucznicy)” niezweryfikowane — PRZYJMUJĘ, ZWERYFIKOWANE (etykieta poprawna, wniosek o piechocie wycofany)

Sprawdzone w danych i kodzie:
- `gra/data/units.json` (wiersz Hastati, `Nazwa EN: Hastati`): `Zasięg ataku (hex): 2`, `Atak dystansowy: 4`, `missileAttack: 4`.
- `gra/src/battle/battleScene.ts:1444–1450` `attackRange()`: `reach >= 2` → zwraca reach (2); `isRanged()` (1454) = `attackRange >= 2` → Hastati są `ranged = true`.
- `gra/tools/battle-sideways-entry.ts` `roleOf()`: `ranged` → rola `lucznik`, nie `piechota`.

Wniosek: w presecie bitwa_duza_pole atakujący to 10 Hastati + 10 łuczników — WSZYSCY klasyfikowani jako strzelcy/ranged. Brak wiersza „piechota/atk” wynika z tego, że preset NIE zawiera atakującej piechoty walczącej w zwarciu. Moje zdanie z raportu r3 („piechotę atakującą reprezentują Hastati”) jest błędne co do klasyfikacji sondy i WYCOFUJĘ je. Pytanie r2 pkt 4 („piechota atakująca”) pozostaje NIE ZMIERZONE dla tego presetu; wymagany jest preset z piechotą melee po stronie atakującego (nie wybrany w tej rundzie).

### Zarzut 5 — bramki nie uruchomione — PRZYJMUJĘ JAWNIE (częściowo wykonane)

- `gra/src` i `gra/data` są IDENTYCZNE z bazą 9664cb17f (`git diff --stat 9664cb17f c2c3b1ca9 -- gra/src gra/data` = puste). Zmienione są wyłącznie `gra/tools/battle-sideways-*` i raporty. Bramki gry (logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, testy battle-*) dają na tym kodzie wyniki bazy; zarzut Evaluatora (potwierdził zielone: tsc rc=0, logic 213/0, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6, unit-power 6/0) przyjmuję jako dowód dla kodu, który jest identyczny z bazą.
- W tej rundzie NIE URUCHOMIONO: `tsc --noEmit` (w worktree `gra/node_modules` jest dowiązaniem do `wf_add298b1-deb-1/gra/node_modules`, który nie ma binarki `typescript` — wynik: `node_modules/.bin/tsc: No such file`), `ai-test`, `vite build`, testy `battle-*`. Nie zgłaszam ich jako zielonych.

### Zarzut 6 — tryb ręczny: 1 przebieg, bez scenariusza z rozkazem dla jednostek w kontakcie — PRZYJMUJĘ, CZĘŚCIOWO WYKONANE

- Dodano 2 przebiegi trybu ręcznego (`SW_MANUAL=1`, `bitwa_duza_pole`, ziarna 2 i 3, commit c2c3b1ca9): ziarno 2 — 1339 kr., 17 tur, do/bok/od 56,1/6,8/37,1 %; ziarno 3 — 1323 kr., 18 tur, 55,7/7,5/36,8 %. Zgodne z trybem AUTO na tym presecie (rząd wielkości, bok 6,8–7,5 %).
- Uwaga harnessu (NIE ZMIERZONO jako zjawisko gry): pierwsze uruchomienie ręczne (ziarno 2) zakończyło się błędem Vite „Failed to resolve import ./game/peace-tail-payment” i timeoutem 400 s; powtórzenie na tym samym commicie przebiegło czysto. Przyczynę uznaję za artefakt środowiska (wspólny cache `node_modules/.vite` przez dowiązanie do innego worktree), a nie za błąd gry.
- Scenariusz z rozkazem gracza `attackMove` dla jednostek w kontakcie: NIE ZMIERZONO (nie zbudowany w tej rundzie).

## Podsumowanie zmierzonego stanu (zmienia wnioski r2/r3 tylko w zakresie wymienionym wyżej)

1. Metryka r2 („od celu 57,7 %”, „osc 20,7 %”) pozostaje nieważna (poprawka planera i złamanych z r3 bez zmian).
2. Na 3 ziarnach i 3 commitach nie widać commitu-regresu w udziałach bok/od dla konnicy, rzym_grecja i bitwy. Rozrzut ziaren ≈ rozrzut commitów.
3. Jedyna zmiana strukturalna w historii, którą widać w danych, to kroki po ciosie przez `_continueAfterStrike` (battleScene.ts:9349–9381, od 1c4d3b5e6, zamierzone decyzją właściciela 2026-11-15) — i to one generują zjawisko „cofnij i wróć”.
4. Bez zmiany kodu gry: o zachowaniu po ciosie rozstrzyga właściciel (DECISION_REQUIRED z r3 bez zmian: A / B / C jak w 10-operator-claude.md §DECISION_REQUIRED).

## DECISION_REQUIRED (bez rekomendacji; jedno zdanie skutku dla gracza na wariant)

- A: po ciosie jednostka stoi i walczy dalej z tym samym wrogiem; niewykorzystany ruch przepada — linia nie rozsypuje się bokiem, ale jednostki nie dochodzą do następnego wroga w tej samej turze.
- B: po ciosie jednostka idzie dalej tylko wtedy, gdy trafiony wróg padł albo się załamał — ruch po ciosie zostaje tylko u zwycięzców starcia, co zmienia przebieg i wynik bitew (w jednym pomiarze zmienił się zwycięzca).
- C: zostawić zasadę z 2026-11-15 bez zmian — jednostki dalej przemieszczają się po ciosie ku następnemu wrogowi, także bokiem i do tyłu.

## ZMIANY/COMMIT

- Kod gry: BRAK zmian (gra/src, gra/data identyczne z 9664cb17f).
- Narzędzia: BRAK nowych zmian w tej rundzie (sonda i entry bez zmian względem c2c3b1ca9).
- Raport: ten plik (`30-obrona-claude.md`). Raport `10-operator-claude.md` NIE zmieniony; w tym pliku są wycofania i korekty do niego (zarzuty 2, 3, 4).

## TESTY

- Pomiary: wg tabeli wyżej (wszystkie przebiegi AUTO i ręczne z tej rundy zakończone bez timeoutu, z wyjątkiem opisanego powyżej artefaktu harnessu; 0 błędów strony w przebiegach zapisanych w JSON).
- Odtwarzalność: HEAD, bitwa_duza_pole, ziarno 1 — 1148 kroków w r3 i w tej rundzie (identycznie).
- Bramki: tsc/ai-test/vite build/battle-* NIE URUCHOMIONO w tej rundzie (patrz zarzut 5).

## BLOKADY

- Decyzja właściciela (DECISION_REQUIRED, A/B/C) — brak zmiany kodu bez niej.
- Presety z piechotą melee w ataku, scenariusz z rozkazem gracza dla jednostek w kontakcie, commity pośrednie 1c4d3b5e6 ↔ a7382f5d8: NIE ZMIERZONO.
- `gra/node_modules` w worktree to dowiązanie do sąsiedniego worktree bez binarki `typescript` (narzędzia gry nieuruchamialne w tym worktree bez instalacji).

## RUNDY

3/5 (obrona w tej samej rundzie). Ostatni werdykt: DECISION_REQUIRED.

## NASTĘPNY KROK

Orkiestrator przekazuje właścicielowi pytanie A/B/C (sformułowanie wg ZASAD PYTAŃ ABC, bez nazw plików). Po odpowiedzi literą: runda 4 z poprawką `_continueAfterStrike` (battleScene.ts:9349–9381) + test czerwony→zielony na prawdziwej scenie + pełne bramki. Bez odpowiedzi — temat pozostaje DECISION_REQUIRED.

UWAGI-DLA-ORKIESTRATORA
- Dane surowe: `scratchpad/r3d/` (poza repo). Probe i agg bez zmian w repo.
- Zakaz nowych sesji/zadań nie został złamany; nic nie wypchnięto; nie integrowano.

DEPLOY/PUSH: NIE WYKONANO
