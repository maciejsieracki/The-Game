STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101
GOAL: Poz. 208: bramka verify-k08b-copies zielona bez osłabiania (każdy blok wobec pinu, z którego pochodzi; kontrola negatywna czerwieni; harnessy K08B i testy narzędzi zielone; git diff --check czysto; bramka języka 0 trafień).

ZMIANY/COMMIT: ocenione: d54fa14f3f18323b41d23a2bff3a1511fa6ac864 (gałąź claude-wip/d5-k8bv). Baza z dispatchu 135d908b04431ca15ee67f983f851058ea9f39e0 jest przodkiem (merge-base = baza). Zakres 135d908b..d54fa14, 7 plików:
- src-tauri/frontend-v2/tools/dom-harness/gen-k08b-port.mjs (allowlista tools/**)
- src-tauri/frontend-v2/tools/dom-harness/k08b-subs.mjs (tools/**)
- src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs (tools/**)
- dyspozycje/autobot/runs/R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101/{00-dispatch,10-operator-r1,12-obrona-r1,16-obrona-r2}.md (katalog runu)
Poza allowlistą: brak. Kopie src-tauri/frontend-v2/src/ui/cityPanel/k08b-*.ts NIE zmienione, gra/, src/controller, Rust nietknięte (git diff --name-only pusty poza powyższym). 013fcbc30a to commit dispatchu, zmienia wyłącznie 00-dispatch.md.

TESTY (pomiary na d54fa14, worktree tymczasowy; worktree i pliki scratch usunięte; cargo nie uruchamiano, nie był wymagany):

Kryteria końca (z 00-dispatch.md; w żadnej rundzie nie dopisano dodatkowych kryteriów, 00-dispatch.md ma K1-K3 bez zmian od 013fcbc30a):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: odtworzyć czerwień przed zmianą (komenda, liczby) | worktree 135d908b, `node tools/dom-harness/verify-k08b-copies.mjs --pin-dir <pin edb8fb56> --batch rail` → 24 różnic; `--batch owned` → 16 różnic (FAIL-y COVER/TEXT) | spełnione |
| K1: ustalić z historii który pin i które różnice są zamierzone | blok markerów `// pin 9b019a7d8` w k08b-*.ts jest w bazie (nie zmieniany w d54fa14); fd0740bcd4 „Integracja D5-37” wprowadziła marker 9b019a7d8; `git diff --numstat edb8fb56 9b019a7d8 -- gra/src/ui/cityPanel.ts` = 487+/139-; w pinie 9b019a7d8 wszystkie bloki zgodne (patrz K2). Liczba 487/139 potwierdzona; ocena „zamierzone” oparta na tym, że kopie są zgodne z 9b, a nie z edb8 | spełnione |
| K2: bramka zielona | d54fa14, `--pin-dir <9b019a7d8> --batch rail|title|owned|purchase` → verify-k08b-copies: OK ×4 | spełnione |
| K2: każdy blok wobec pinu, z którego pochodzi | marker bloku musi być równy K08B_PIN (`PIN:` FAIL); wszystkie markery k08b-*.ts = 9b019a7d8 (zweryfikowane grep-em) | spełnione |
| K2: kontrola negatywna czerwieni (zmiana kopii) | kopia k08b-rail.ts z dopisanym `/*X*/` w pierwszym bloku, `--port <kopia>` → FAIL TEXT, „1 różnic”, exit 1; kopia z markerem edb8fb56 → FAIL PIN ×N, exit 1; nietknięta kopia przez `--port` → OK | spełnione |
| K2: bez ręcznej edycji generowanego kodu i bez zmiany zachowania portu | `git diff 135d908b..d54fa14 --name-only` nie zawiera k08b-*.ts ani gra/; zmiana gwarantuje tylko PIN-check, bramka dla prawidłowego pinu daje ten sam wynik co w bazie (baza z --pin-dir 9b019a7d8: OK ×4) | spełnione |
| K2: bez osłabiania | d54fa14 nie usuwa żadnego sprawdzenia; dochodzi sprawdzenie `PIN:`; regex markera zawężony do hex 7–40 z wymuszeniem równości z K08B_PIN (w bazie: lista trzech pinów, bez wymuszenia batch pin) | spełnione |
| K2: src/controller, Rust i gra/ nietykalne | `git diff --name-only 135d908b..d54fa14` bez tych ścieżek | spełnione |
| K3: harnessy K08B zielone jak przed zmianą | d54fa14: run-k08b-rail → 87 porównań, 0 różnic (exit 0); run-k08b-title → 34/34 (exit 0); run-k08b-title-pin → 65/65 (exit 0). Baza 135d908b: identyczne wyniki (87/0, 34/34, 65/65). Pin-dir = 9b019a7d8 (commit = CI pin repin-ui3-9b019a7d) | spełnione |
| K3: node --test narzędzi zielone | d54fa14, `node --test $(find tools -name '*.test.mjs')` (37 plików): tests 362, pass 357, fail 0, skipped 5, cancelled 0, exit 0 | spełnione |
| K3: git diff --check czysto | `git diff --check 135d908b04 d54fa14` → brak wyjścia, rc=0 | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 135d908b04 --head HEAD --mode error` → new-code-en: 0 hit(s), 0 warning(s), 15 in-scope added line(s) in 3 file(s), mode=error, rc=0 | spełnione |

Kryteria niemierzalne: brak. Dodatkowo (poza K1-K3, informacyjnie): mutate-k08b-rail → 23 mutacje, 22 zabite, 1 równoważna, 0 nieoczekiwanych; mutate-k08b-title → 11/11 zabite.

Weryfikacja zarzutów (bez odpowiedzi autora, każdy traktowany jako PRZYJMUJĘ; oceniono fakty):

1. NAPRAW (już wykonane w d54fa14). Zarzut prawdziwy: 10-operator-r1.md:15 i :43 podają 013fcbc30a jako bazę. Korekta jest w 10-operator-r1.md:5 (nota: 013fcbc30a to commit dispatchu, potomek 135d908b, bez zmian kodu); nota obejmuje pozostałe wystąpienia 013fcbc30a w raporcie. Potwierdzone: `git show --stat 013fcbc30a` zmienia tylko 00-dispatch.md.

2. DO DECYZJI CZŁOWIEKA (orkiestratora); nie blokuje K1-K3. Fakty zgodne z zarzutem: stare „pin edb8fb56” w prozie/nagłówkach: k08b-subs.mjs:6 (proza), :53, :58, :84, :89 (BATCH.header); gen-k08b-port.mjs:4, :44, :50, :70, :75; nagłówki k08b-owned.ts:2,7; k08b-purchase.ts:2,7; k08b-rail.ts:2,8; k08b-title.ts:3,8; k08b-deps.ts:2. k08b-subs.mjs:13 celowo (komentarz K08B_PIN). Bramka tych linii nie czyta (markery to wyłącznie linie `// pin <pin> gra/src/ui/cityPanel.ts:A-B`). Naprawa nie jest trywialna: regeneracja nie odtwarza plików bajt w bajt (generator nie nakłada i18n-overlay; mój przebieg gen do scratch różnił się w importach `t`/`valueLabel` i w tekstach `t(...)`, rail/title/owned/purchase), więc ręczna edycja nagłówka to edycja generowanego kodu (zakaz z K2), a zmiana polskich linii trafia do bramki języka (operator: 21 trafień w pierwszej wersji commita). Rekomendacja: osobny temat dokumentacyjny albo decyzja, że nagłówki zostają.

3. DO DECYZJI CZŁOWIEKA (orkiestratora); nie blokuje K1-K3. Potwierdzone: `grep -rn verify-k08b .github` = 0 trafień; workflow frontend-v2.yml linie 295-297 uruchamiają tylko run-k08b-rail/title/title-pin (pin repin-ui3-9b019a7d = 9b019a7d8). package.json nie ma skryptu k08b. Podpięcie do CI wymaga zmiany workflow, czyli poza allowlistą tematu; decyzja o rozszerzeniu allowlisty albo osobnym temacie CI.

4. ODDAL (informacyjnie; brak zmiany kodu). Potwierdzone: w worktree wt-k8bv są nieśledzone 11-evaluator-r1.md, 14-operator-r2.md oraz 15-evaluator-r2.md (ten trzeci nie jest wymieniony w zarzucie). Żaden z nich nie jest w d54fa14 ani w diffie 135d908b..d54fa14. Uwaga przy integracji: nie dodawać ich przez `git add -A` (zakaz); jeśli mają wejść, to osobną decyzją.

Uwaga do wyniku K1 (nie zarzut, informacja dla orkiestratora): w bazie bramka NIE ma zakodowanego pinu; wymaga --pin-dir. Przy --pin-dir 9b019a7d8 baza jest już zielona (OK ×4); czerwień (24/16) pojawia się wyłącznie przy --pin-dir edb8fb56. Zmiana w d54fa14 nie zmienia wyniku dla prawidłowego pinu; dodaje jawny błąd PIN dla markerów z innym pinem. Opis „bramka oczekuje edb8fb56” w dispatchu jest więc prawdziwy tylko w sensie użycia --pin-dir, nie zakodowanej stałej.

BLOKADY: brak. Nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano cargo, nie wykonywano push/merge/PR; gra/ nietknięte.

RUNDY: 2/10 (zgodnie z zadaniem)
Werdykt rundy 1 (operator/evaluator/obrona) nie był przedmiotem tego przeglądu.

NASTĘPNY KROK: integracja orkiestratora może przyjąć d54fa14 jako zamknięcie K1-K3 tematu; decyzje orkiestratora w zarzutach 2 i 3 (dokumentacja nagłówków; podpięcie bramki do CI) przed lub poza tym tematem. Integracja wymaga osobnej bramki przed READY_FOR_DEPLOY zgodnie z procesem.

DEPLOY/PUSH: NIE WYKONANO

Werdykt: defenseNeeded = false (brak ustaleń blokujących; uwagi 2-4 nie wymagają poprawki przed integracją tego tematu).
