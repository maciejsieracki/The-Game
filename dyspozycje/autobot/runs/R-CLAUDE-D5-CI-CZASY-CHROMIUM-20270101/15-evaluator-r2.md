STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-CHROMIUM-20270101 (poz. 232)
GOAL: Zmierzyć czas kroków Chromium w workflow frontend-v2 i zaproponować podział bez utraty testów. Tylko raport, bez zmiany workflow.
ZMIANY/COMMIT: Oceniany commit 9fd28ea9299e156126ceff71c9ab38ab26c56319 (gałąź claude-wip/d5-czch). Diff względem bazy f94577c20f: 7 plików, wyłącznie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, 20-, 21-, 22-*.tsv). Zakres = allowlista, OK. `git diff --check` na zakresie: czysty. Evaluator nie commitował i nie zmieniał kodu. Ten raport zapisany jako untracked w wt-czch (nie do commita przez Evaluatora).
TESTY:
- K1 (odczyt REST, bez rerunów): ponownie pobrałem listę przebiegów workflow 461483931 za okno 2026-12-20..2027-01-02 przez `gh api` (GET, paginacja). 482 przebiegi; conclusion: 388 success, 81 failure, 13 cancelled; event: 482 push. Zbiór ID identyczny z 20-dane-przebiegi-frontend-v2.tsv (diff pusty). Przebieg 53221978386 in_progress, created 2027-01-02T00:19:15Z (poza oknem, zgodnie z raportem).
- K1: 60 ID z 22-dane-joby-60-zielonych.tsv wszystkie mają success w 20-dane. Setup (checkout+setup-node+npm ci) mediana 43, max 61, min 18; n_setup_steps = 3 dla 60/60. Span mediana 837,5, max 1134. Zgodne z raportem.
- K2, Chromium (odtworzone z 21-dane-kroki-chromium.tsv, grupowanie po NAZWIE kroku, a nie po numerze, bo numery różnią się między przebiegami): gra (tile-yield, gpu3d, mapa 168x120, newgame) mediana 117, max 140; repin 296,5 / 325; Chromium łącznie (gra+repin, bez instalacji) 405 / 458; Playwright 22 / 213; poszczególne kroki (tile-yield n=51: 2/4; gpu3d 30/31; mapa 6/8; newgame 81/102; repin ui2c/3b/3c/3d n=58: 297,5/325; repin ui2a/2e/2g/3a/3e n=6: 83/89). Wszystkie zgodne z raportem.
- K2, kroki: z API (jobs 53212311461) lista kroków 1–31 i 61–63. Ręczne mapowanie z raportu pokrywa 4–31 (suma przydziałów A∪B∪C: 4–18, 19, 20–21, 22, 23–25, 26–28, 29–31), więc pokrycie 28/28 jest poprawne. Ale raport sam przyznaje, że sprawdzenie było ręczne, a K2 wymaga sprawdzenia poleceniem (patrz ustalenie 2).
- K2, wiersz „Reszta testów frontendu” (374 / 499): NIE odtwarzalny z danych w commicie. Pliki 21 i 22 nie zawierają czasów kroków niechromowych. Pobrałem timingi wszystkich kroków 60 zielonych przebiegów z API (GET jobs, read-only) i zsumowałem kroki poza setup/post/Playwright/Chromium: mediana 370, max 494 (min 291). Różnica 4/5 s wynika prawdopodobnie z innej definicji (np. skipped, krok 28 PNG upload); raport nie podaje definicji.
- K2, sumy: mediana Setup+Playwright+Chromium+Reszta = 43+22+117+296,5+374 = 852,5 vs span mediana 838. Różnica 14,5 s nie jest opisana; „Reszta” jest więc szacunkiem, nie bezpośrednim pomiarem.
- K2, propozycja (arytmetyka): A = 43+374 = 417; B = 43+22+117 = 182; C = 43+22+296,5 = 361,5 ≈ 362; suma 961; +123 vs 838; −50 % wall; wariant z pinami B 256, C 435,5 ≈ 436, suma 1109, +271 (+32 %). P2: A 417−84−50 = 283, B 182+134 = 316; wall 362. Arytmetyka zgodna. Uwaga: szacunek A/B/C zakłada, że kroki 14/17 w P2 mają wartości z jednego przebiegu (53212311461), nie mediany — raport to podaje, ale miesza dwie metodyki.
- Liczba „65 s na job” (43+22) zgodna z danymi; jednak 2 dodatkowe joby dają w P1 +130 s, a bilans wynosi +123 s — różnica nieopisana (wynika z niebycia addytywnym span-u; do wyjaśnienia jednym zdaniem).
- Bramka językowa: operator NIE uruchomił tools/i18n/check-new-code-en.mjs, mimo wymogu dispatchu („przed oddaniem”). Evaluator uruchomił: `node tools/i18n/check-new-code-en.mjs --base f94577c20f --head 9fd28ea9299e156126ceff71c9ab38ab26c56319` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 4`, exit 0. Wynik czysty.
- Bramki kodu (cargo/npm): nie dotyczą (zmiany tylko md/tsv); nie uruchamiano, zgodnie z zakresem.
BLOKADY:
- Wymóg dispatchu „podawaj też czas CPU (user)”: NIESPEŁNIONY (raport to deklaruje). Dispatch jednocześnie zakazuje rerunów, więc pomiar CPU jest niewykonalny w tym temacie. To wymaga decyzji właściciela (osobny temat z pomiarem lokalnym albo rezygnacja z tego kryterium), a nie zwykłej poprawki raportu.
- Zmiany w workflow/skryptach kontroli (punkty 1–4 „Ryzyka”) są poza zakresem tematu; poprawnie oznaczone jako osobny temat.
RUNDY: 2/10 (runda 2 ewaluacji; Final Control nie był jeszcze uruchomiony w tej rundzie)
NASTĘPNY KROK: Obrona r2 (operator) poprawia ustalenia 1–3 w raporcie tematu (bez zmiany kodu), ustalenie 4 zgłasza do decyzji właściciela. Potem ponowna ewaluacja.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (do naprawy przez Obronę, plik:linia w 14-operator-r2.md)

1. 14-operator-r2.md, tabela „Pomiar PRZED”, wiersz „Reszta testów frontendu (bez Chromium)” 374 / 499: wartość nieodtwarzalna z danych w commicie. Poprawka: dopisać plik z czasami wszystkich kroków per przebieg (dla 60 ID z 22-*.tsv) i polecenie/skrypt, albo podać definicję i wynik odtwarzalny (ewaluator uzyskał mediana 370, max 494 przy definicji „wszystkie kroki poza setup/post, Playwright i Chromium, tylko success/skipped”). Dodać definicję do sekcji „Konwencja sum”.

2. 14-operator-r2.md, sekcja „Propozycja podziału”, zdanie „Wynik polecenia grep z rundy 1 nie został zapisany… dlatego nie jest podstawą tego punktu” oraz „ręczne mapowanie 28/28”: K2 wymaga sprawdzenia poleceniem. Poprawka: dodać polecenie (np. `gh api repos/maciejsieracki/The-Game/actions/runs/53212311461/jobs` + porównanie numerów 4–31 z sumą przydziałów A∪B∪C, skrypt w katalogu runu) i jego wynik (oczekiwany: 28/28, brak brakujących i brak zgubionych kroków).

3. 14-operator-r2.md, sekcja TESTY, pozycja „Bramka tools/i18n/check-new-code-en.mjs: nie uruchamiano w tej rundzie”: dispatch wymaga jej uruchomienia przed oddaniem. Poprawka: uruchomić na zakresie f94577c20f..9fd28ea9299e156126ceff71c9ab38ab26c56319 (lub na commicie po poprawkach) i wpisać wynik (ewaluator: 0 hit, exit 0).

4. 14-operator-r2.md, BLOKADY, „Wymóg CPU user z dispatchu: NIESPEŁNIONY”: uczciwie zadeklarowane, ale wymaga decyzji właściciela, nie korekty raportu. Poprawka: w NASTĘPNY KROK i w sekcji „Wykluczenia” dodać jawne DECISION_REQUIRED dla tego kryterium (pomiar CPU w osobnym temacie po zgodzie albo rezygnacja z niego), zamiast ogólnego „propozycja w osobnym temacie”.

5. 14-operator-r2.md, sekcja „Propozycja podziału”, szacunki: (a) sumy median kroków nie są addytywne względem span-u (852,5 vs 838); (b) „+123 s” vs „2 joby × 65 s = 130 s” — różnica niewyjaśniona; (c) wariant P2 miesza wartości jednego przebiegu z medianami. Poprawka: jedno zdanie wyjaśnienia przy każdym z trzech punktów albo oznaczenie jako szacunek.

6. 21-dane-kroki-chromium.tsv, linia 1: brak nagłówka kolumn (run_id, job, conclusion_przebiegu, numer_kroku, nazwa, conclusion_kroku, start_utc, end_utc). Poprawka: dodać wiersz nagłówka albo opis kolumn w raporcie (nit; nie zmienia liczb).

## Co zweryfikowano niezależnie (bez zastrzeżeń)
- Zakres diffu = katalog runu; git diff --check czysty.
- Liczby 482 / 388 / 81 / 13, ID przebiegów, setup 43/61, span 837,5/1134, Chromium gra 117/140, repin 296,5/325, Chromium łącznie 405/458, Playwright 22/213, poszczególne kroki Chromium — wszystkie odtworzone.
- Lista kroków workflow (1–31) zgodna z mapowaniem w raporcie; brak przebiegów pull_request w oknie.
- Arytmetyka P1/P2 zgodna z wartościami wejściowymi (poza zastrzeżeniami z ustalenia 5).

## Ślady poleceń Evaluatora (odczyt)
- git fetch origin rust-port-wip/civ3-claude-20261220; git show claude-wip/d5-czch:… 00-dispatch.md
- git worktree add --detach .../eval--CZASY-CHROMIUM-20270101-r2 9fd28ea9299e156126ceff71c9ab38ab26c56319 (usunięty po ocenie)
- gh api (GET): runs, jobs, steps — bez rerunów
- node tools/i18n/check-new-code-en.mjs --base f94577c20f --head 9fd28ea9299e156126ceff71c9ab38ab26c56319 (exit 0, 0 hit)
- Brak Cargo, brak npm ci (nie potrzebne: zmiany tylko w tsv/md).
