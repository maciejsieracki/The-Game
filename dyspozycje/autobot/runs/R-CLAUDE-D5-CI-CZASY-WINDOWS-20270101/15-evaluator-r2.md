STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: czasy jobów Windows z CI na rust-port-wip/civ3-claude-20261220 przed i po poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine); uczciwy wniosek o zysku. Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: Ocena commita 336468c280 (gałąź claude-wip/d5-cwin). Zakres diffu względem bazy ace58ef724: wyłącznie katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md), zgodnie z allowlistą. Zero zmian w gra/ i w kodzie. Ten raport (15-evaluator-r2.md) jest niescommitowany; nie commitowano, nie pushowano.
TESTY:
- Worktree do oceny: /tmp/claude-0/s/978716030049/scratchpad/eval-I-CZASY-WINDOWS-20270101-r2 (detached 336468c280), usunięty po ocenie.
- git diff --check ace58ef7..336468c280: czysto (rc=0).
- tools/i18n/check-new-code-en.mjs --base ace58ef7 --head HEAD: 0 hit(s), 0 warning(s), 0 in-scope added lines. Bramka 0 trafień.
- Zakres allowlisty: diff obejmuje tylko katalog runu; OK.
- Fakty z .github/workflows/rust-engine.yml (git show): CARGO_BUILD_JOBS: 4 w dbd30bd5e7:198, 570ef9bed:199, f5e532ecae:199, ace58ef724:199; pozostałe 2 (linie 48, 293/294, 351/352) bez zmian. Potwierdzone, zgodne z Operatorem.
- Ancestry: dbd30bd5e7 jest przodkiem 570ef9bed (potwierdzone); 6a3be04a5 (run 53120218299) NIE jest potomkiem dbd30bd5e7 (potwierdzone), więc liczy się jako PRZED.
- gh run list (rust-engine.yml, gałąź wip, limit 200): 124 runy, failure 43, success 42, cancelled 39; run_attempt = 1 dla 124/124. Zgodne z raportem.
- gh api jobs dla 124 runów (odczyt): 88 rekordów failed job, w tym 46 runów z failed jobem; runy bez jobów: 53024056486, 53014496656, 50950391761 (wszystkie cancelled). Zgodne z liczbą 88 i z trzema runami bez jobów.
- Job windows-slow ("Slow engine targets ..., native Windows"): PRZED success 811 (53073416824), 851 (53120218299), 868 (53095596848), 909 (53088221780); mediana 859,5 s. PO success 1384 s (53128574601). Czerwone: 1395 (53110145066), 1463 (53102623723). Zgodne z raportem. Stosunek 1384/859,5 = +61 %, poprawnie.
- Krok "Slow engine targets" w jobie parity, run 53067112124: 02:15:06Z-02:31:47Z = 1001 s; zgodne z listą wartości (n=9, mediana 920) w raporcie Operatora, której nie przeliczałem w pełni.
- Job parity ("Native Windows parity, tests, clippy and benchmarks"): PO success 53128574601 (570ef9bed) 3559 s — zgodne.
- Job parity PRZED: wszystkie successful joby tego nazwania poza 53128574601 (43 joby, w tym 6a3be04a5) dają: mediana 3921,0 s, min 2396 s, max 5033 s, średnia 3810 s. Raport Operatora podaje n=26, medianę 3940,5 s, max 4904 s, średnią 3770 s — NIE DA SIĘ odtworzyć z API, a filtr doboru 26 prób nie jest opisany. Wniosek (brak dowodu zysku) nie zmienia się, ale liczby w K1c i K2 pkt 1 są błędne.
- Nie zweryfikowano przeze mnie: liczb kroków (Checkout, All engine targets, itd.), sygnatur czerwonych z plik:linia (K1f), przyczyn 14 jobów Format check i 2 Clippy, liczby vCPU. Nie weryfikowano logów; przyjęte jako dane Operatora, bez potwierdzenia.

BLOKADY:
- Nieustalone przyczyny: 36 anulowanych runów (z jobami; przyczyna nie wynika z API/logów), 14 jobów Windows Format check (exit 1 bez wiersza Diff), 2 runy Clippy; to pokrywa się z deklaracją Operatora i jest jawne.
- Liczba vCPU runnera nie potwierdzona z logu.
- Czas CPU (user) niemierzony.
- n=1 po zmianie; brak rozstrzygnięcia zysku.

RUNDY: 2/10 (Evaluator runda 2; poprzednio Operator r1, Obrona r1)
NASTĘPNY KROK: Obrona runda 2 (Operator) poprawia ustalenia 1-2 w 14-operator-r2.md (plik:linia poniżej), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (dla Obrony, w zakresie tematu):
1. 14-operator-r2.md, sekcja K1c (tabela, wiersz "PRZED (CARGO_BUILD_JOBS 2)"): n=26, mediana 3940,5 s, min 2396 s, max 4904 s, średnia 3770 s. Z API (43 successful joby tej nazwy przed zmianą, bez 53128574601): n=43, mediana 3921,0 s, min 2396 s, max 5033 s, średnia 3810 s. Poprawka: przeliczyć z wyszczególnionym filtrem doboru (jeśli 26 to podzbiór, nazwać kryterium i run ID) albo podać n=43 i wartości z API; to samo w K1c kroki (mediana PRZED n=26) i w K2 pkt 1 (mediana 3940,5, różnica -9,7 %; przy medianie 3921,0 różnica to -9,2 %).
2. 14-operator-r2.md, sekcja K1f, zdanie "Poziom jobu, 88 rekordów failed job w 82 przebiegach niezielonych": 88 rekordów jest poprawne, ale runów z failed jobem jest 46 (82 to liczba wszystkich runów niezielonych, w tym 36 anulowanych bez failed jobów). Poprawka: doprecyzować "88 rekordów failed job w 46 przebiegach; 82 przebiegi niezielone, w tym 36 bez failed jobu".
3. (nit) 14-operator-r2.md, K1f, sekcja "Czerwone, przyczyna z logu": dispatch wymaga przyczyny plik:linia dla każdego czerwonego; przy 14 jobach Format check i 2 Clippy raport wprost pisze "nie ustalono" — to jest uczciwe, ale Obrona powinna zachować tę deklarację bez zmian.
