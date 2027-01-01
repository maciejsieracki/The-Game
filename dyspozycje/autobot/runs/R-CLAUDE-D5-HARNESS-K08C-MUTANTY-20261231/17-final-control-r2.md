STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231
GOAL: Poz. 189: 19 przeżytych mutantów k08b-owned/k08b-purchase dopisać wektory do harnessu k08c-owned albo udowodnić równoważność (K1); przeżyte tylko udowodnione równoważne lub z nazwaną przeszkodą, run-k08c-owned-purchase-pin EXIT 0, praca bez regresu (K2); tools/*.test.mjs, npm run check, check-dom-harness-ci zielone (K3).
ZMIANY/COMMIT: stan oceniany: e4915b8084 (claude-wip/d5-mut), baza 220c2ad3ce, merge-base = 220c2ad3ce (zgodna). Zakres diff = allowlista: src-tauri/frontend-v2/tools/dom-harness/{mutate-k08c-literals.mjs, mutate-k08c-przezycia.json, prove-k08c-owned-39-rownowaznosc.mjs (nowy), run-k08c-owned-purchase-pin.mjs} + katalog runu. Brak zmian poza allowlistą. Nie commitowano, nie pushowano, gra/ nietknięte, bez PR, bez natywnego Tauri, bez cargo (tematu nie dotyczy zmiana Rust).
TESTY: zob. tabelę K1-K3 poniżej. Pin: 9b019a7d8 (gra/src/ui/cityPanel.ts przez git archive do katalogu scratchpad). Worktree FC usunięty, katalog pin usunięty.
BLOKADY: brak blokad technicznych. Jedno odstępstwo od litery K1 (owned:78, owned:80) dopuszczone dopiskiem r2 pkt 1 (wariant a); patrz Ustalenia.
RUNDY: 2/10
NASTĘPNY KROK: orkiestrator: odnotować w rejestrze tematu, że owned:78 i owned:80 są NIEZMIERZONE z nazwaną przeszkodą (dopisek r2 pkt 1), a nie ZABITE; opcjonalnie poprawić licznik nieZmierzone w mutate-k08c-literals.mjs (nit, bez wpływu na werdykt). Integracja tylko przez orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi
Brak zarzutów i brak odpowiedzi w zleceniu. Orzeczenia per zarzut: nie dotyczy.

## Tabela kryteriów końca (pomiar na e4915b8084)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każdy z 19 zabity nowym wektorem/asercją albo dowód równoważności | `node tools/dom-harness/mutate-k08c-literals.mjs --pin-dir <PIN> --batch owned`: 39 mutantów, ZABITA 36, PRZEZYLA 1, NIEZMIERZONO 2. Z 19 pozycji listy bazowej (k08b-owned/k08b-purchase): ZABITA 16 (owned:52,64,69,71,85,94,95; purchase:40,41,51,53,67,73,76,79,82), równoważny 1 (owned:39), NIEZMIERZONO 2 (owned:78, owned:80). | niespełnione literalnie dla 2 z 19 (owned:78, owned:80); dopuszczone przez dopisek r2 pkt 1 (wariant a) |
| K1, dowód równoważności owned:39 | `node tools/dom-harness/prove-k08c-owned-39-rownowaznosc.mjs` → `{"jsIdentyczne":true,"jsBajty":4073}`, EXIT 0 | spełnione |
| K2a: przeżyłe tylko udowodnione równoważne lub z nazwaną przeszkodą | jedyny PRZEZYLA = owned:39 (dowód EXIT 0); NIEZMIERZONO owned:78/:80 mają nazwane powody w mutate-k08c-przezycia.json (nieZmierzoneNazwaZnacznika) | spełnione |
| K2b: run-k08c-owned-purchase-pin EXIT 0 | `node tools/dom-harness/run-k08c-owned-purchase-pin.mjs --pin-dir <PIN> --tmp-dir <scratchpad>` → EXIT 0, „61/61 zgodnych” | spełnione |
| K2c: praca bez regresu | `node tools/dom-harness/run-k08c-praca-pin.mjs --pin-dir <PIN>` → EXIT 0, „26/26 zgodnych” | spełnione |
| K3a: tools/*.test.mjs | `for f in tools/*.test.mjs; do node --test "$f"` : 21 plików, 0 niezielonych | spełnione |
| K3b: npm run check | `npm ci` (60 pakietów) w worktree, `npm run check` → EXIT 0 (verify-pin-copies, verify-repin-*, verify-port-completeness: bez_wpisu=0, niezgodnych=0) | spełnione |
| K3c: check-dom-harness-ci | `node tools/check-dom-harness-ci.mjs` → EXIT 0 („ok; harness files reached from CI: 56”); `node tools/check-dom-harness-ci.test.mjs` → EXIT 0 | spełnione |
| K3d: różnica portu od weba spoza rejestru | pin-exec vs port: 61/61 zgodnych, brak różnic outerHTML; praca 26/26 | spełnione (nic do poprawy) |
| Higiena: diff check i czystość repo | `git diff --check 220c2ad3ce e4915b8084 -- src-tauri/frontend-v2/tools` → brak błędów; `git status` w worktree po mutacjach: czysto (pliki przywrócone) | spełnione |

Kryteria niemierzalne: brak. Kryterium „czas CPU” z dispatchu dotyczy pomiaru czasowego i nie jest kryterium końca; podano jedynie czas mutate owned: real 2m35s, user 33.8s.

## Ustalenia

Per zarzut: brak zarzutów.

1. owned:78 i owned:80 (k08b-owned.ts:78 el('details'), :80 el('summary')) nie są ani zabite, ani udowodnione równoważne. Mutanty nazw znaczników rzucają wyjątek w el() (EXIT 2), więc harness je nie mierzy. Dispatch r2 pkt 1 (wariant a) świadomie dopuszcza status NIEZMIERZONO z nazwaną przeszkodą, a jednocześnie litera K1 wymaga zabicia albo dowodu. To jest rozstrzygnięcie orkiestratora, nie decyzja tego Final Control. Jeśli właściciel chce literalnego K1, potrzebna jest kolejna runda (zmiana semantyki harnessu), nie poprawka w tej paczce. Zalecenie: zapisać jako zaakceptowane odstępstwo w rejestrze, nie jako 19/19 zabitych.
2. Nit (nie blokuje integracji): w mutate-k08c-literals.mjs pole podsumowania `nieZmierzone` raportuje 0, choć wyniki zawierają 2 NIEZMIERZONO (licznik nie jest zwiększany w gałęzi NZ). Poprawka: dodać inkrementację w gałęzi `if (NZ[idNz])`. Wpływu na werdykt nie ma.
3. Nit: komentarz w mutate-k08c-przezycia.json przy owned:78/:80 zawiera „Do decyzji orkiestratora”, mimo że dopisek r2 już rozstrzygnął wariant (a). Można zaktualizować tekst.
4. Nit: mutate-k08c-literals zwraca EXIT 1 przy NIEZMIERZONO (zgodnie z komentarzem skryptu). To nie jest błąd dla K2, ale orkiestrator nie powinien traktować EXIT 1 tego batcha jako regresji.

Zakres: diff mieści się w allowlistcie; nie ma zmian w gra/ ani w workflowach. Tezy dispatchu (18/19 → po r2 16/19 + 1 równoważny + 2 niezmierzone; dowód owned:39 przez esbuild) potwierdzone na stanie e4915b8084.

## Werdykt
PASS-WITH-NOTES, defenseNeeded=false. Uwagi 2-4 są kosmetyczne i nie wymagają poprawki przed integracją. Uwaga 1 to odstępstwo od litery K1 już rozstrzygnięte w dispatchu r2; odnotować w rejestrze. Brak ustaleń do naprawy w tej rundzie.
