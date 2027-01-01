STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231
GOAL: Poz. 189: 19 przeżytych mutantów k08b-owned/k08b-purchase zabić nowymi wektorami harnessu albo udowodnić równoważność (K1); mutate-k08c-literals --batch owned z przeżyciami tylko udowodnionymi lub nazwanymi, run-k08c-owned-purchase-pin EXIT 0, praca bez regresu (K2); tools/*.test.mjs, npm run check, check-dom-harness-ci zielone (K3).
ZMIANY/COMMIT: ocena commita 3a596209d63e7eef4a86d77dd0984687c45b784f (gałąź claude-wip/d5-mut, baza 220c2ad3ce). Zakres diffu = allowlista: 5 plików w src-tauri/frontend-v2/tools/dom-harness/ (run-k08c-owned-purchase-pin.mjs, mutate-k08c-literals.mjs, mutate-k08c-przezycia.json, prove-k08c-owned-39-rownowaznosc.mjs nowy) + katalog runu (10-operator-r1.md). Port (src/ui/cityPanel/*) i gra/ NIETKNIĘTE (potwierdzone diffem). git diff --check: czysto. Ocena w worktree --detach 3a596209d6 (eval-SS-K08C-MUTANTY-20261231-r1, usunięty po ocenie).
TESTY:
  Pin: operator użył web 9b019a7d8 (nie 07d2fbd72 z dispatchu). Ocena potwierdza: markery portu (`// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9504-9575` itd.) i kotwice harnessu pasują do 9b019a7d8; pin 07d2fbd72 daje EXIT 2 (błąd kotwic) — patrz ustalenie 2.
  - run-k08c-owned-purchase-pin --pin-dir <9b019a7d8>: EXIT 0, 61/61 zgodnych (real 3.9 s, user 0.78 s).
  - run-k08c-praca-pin: EXIT 0, 26/26 zgodnych.
  - verify-k08c-copies --pin-dir <9b019a7d8>: OK, fails 0.
  - prove-k08c-owned-39-rownowaznosc.mjs: EXIT 0, jsIdentyczne true, 4073 B.
  - mutate-k08c-literals --batch owned (baza 220c2ad3ce, stare narzędzie): mutacji 39, zabite 20, przeżyte 19 (wszystkie z powodem), nieZmierzone 0 — zgodne z PRZED operatora.
  - mutate-k08c-literals --batch owned (3a596209d6, ocena): mutacji 39, zabite 38, przeżyte 1 (k08b-owned.ts:39, równoważny), nieZmierzone 0 — zgodne z PO operatora.
  - mutate-k08c-literals --batch praca: mutacji 56, zabite 55, przeżyte 1 (k08c-praca.ts:46, uzasadniony), nieZmierzone 0.
  - Dodatkowa weryfikacja zabójstwa mutanta runtime (zamiana gałęzi detailSide 'right'/'left' w k08b-owned.ts:39, poza literałem): FAIL hover.ownedRow.right, 60/61, EXIT 1 — zgodnie z deklaracją operatora.
  - Dodatkowa weryfikacja mutantów nazwy znacznika na nowym harnessie: details~ w k08b-owned.ts:78 i summary~ w k08b-owned.ts:80 → harness EXIT 2 „InvalidCharacterError: … did not match the Name production” (NIE_ZMIERZONE wg R4, nie ZABITE). Na bazie 220c2ad3ce ta sama mutacja przy 78 dawała EXIT 0 tylko dlatego, że ścieżka built>0 była nieosiągalna.
  - npm ci (frontend-v2, 60 pakietów): EXIT 0.
  - npm run check: EXIT 0.
  - node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 328, pass 323, fail 0, EXIT 0.
  - check-dom-harness-ci.mjs: ok (56 plików osiągalnych z CI).
  - Cargo/Tauri: nie uruchamiane (zmiany tylko w JS/MJS tools; brak CARGO_TARGET_DIR do usunięcia).
BLOKADY: brak blokad środowiska. Zakres harnessu nie obejmuje poprawności reguł gry (atrapy K06B, services, port K01B są stałymi testowymi) — operator to deklaruje, zgadzam się, nie jest to wada kryterium K1–K3.
RUNDY: 1/10 (ocena rundy 1; brak poprzednich ocen w tym temacie).
NASTĘPNY KROK: Obrona (runda 2) usuwa ustalenie 1 (rozliczenie mutantów nazwy znacznika k08b-owned.ts:78/:80) i dokumentuje ustalenie 2 (pin); po tym ponowna ocena tego samego ID. Final Control dopiero po PASS.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (defenseNeeded=true):

1. Mutanty nazwy znacznika k08b-owned.ts:78 (`el('details', …)`) i :80 (`el('summary', …)`) — są to dwa z 19 pierwotnych przeżyć (K1 wymaga ich zabicia albo dowodu równoważności). Operator zmienił narzędzie: dopisał 'details' i 'summary' do TAGI w mutate-k08c-literals.mjs (linia 35), więc te linie mierzą teraz inny literał (' bld-group-empty' i 'bld-group-h'), który jest ZABITY. Oryginalny mutant nazwy znacznika nie jest ani zabity, ani zmierzony: na nowym harnessie daje EXIT 2 (NIE_ZMIERZONE wg R4). Liczba „39 mutantów / 38 zabitych” ukrywa tę podmianę; raport ujawnia ją tylko w BLOKADY 1 i nie mapuje jej na oryginalne ID.
   Oczekiwana poprawka (wybrać jedną, jawnie): (a) w 10-operator/11-evaluator i w mutate-k08c-przezycia.json zapisać owned:78 i owned:80 jako NIEZMIERZONE (EXIT 2, nazwa znacznika, R4) z uzasadnieniem i zaktualizować liczby; ID 78/80 nie liczyć jako ZABITE; albo (b) zmienić harness tak, by różnica wyjątku w porcie przy zgodnym pinie liczyła się jako ZABITA (decyzja semantyki narzędzia, zgodna z R4 tylko po jawnym zaakceptowaniu). Dopóki nie ma (a) albo (b), K1 dla tych dwóch ID nie jest spełnione.

2. Pin w dispatchu (00-dispatch.md: „pin 07d2fbd72”, sekcja GRANICE i GOAL) nie zgadza się z portem i harnessem. Markery w k08b-owned.ts/k08b-purchase.ts i kotwice harnessu wskazują 9b019a7d8; run-k08c-owned-purchase-pin z --pin-dir 07d2fbd72 kończy się EXIT 2. Operator użył 9b019a7d8 i to ujawnił, więc to nie jest ukryte odstępstwo — ale dispatch i raport nadal podają różne piny.
   Oczekiwana poprawka: w raporcie (11-evaluator lub kolejny raport Obrony) wpisać pin 9b019a7d8 jako pin tematu i zaznaczyć, że dispatch 07d2fbd72 jest nieaktualny; orkiestrator poprawia pin w dispatchu przy następnej rundzie. Nie zmieniać kodu portu pod 07d2fbd72.

Uwagi niefunkcjonalne (bez defenseNeeded):
- Operator słusznie nazwał owned:39 równoważnym (literał w adnotacji typu, usuwany przez esbuild); dowód jest poprawny dla typów. Runtime'owa wersja tego samego miejsca jest zabijana (FAIL hover.ownedRow.right).
- Mutant k08c-praca.ts:46 (token CSS '~') — uzasadnienie CSS zaakceptowane (praca bez zmian w porcie).
- Heurystyka „pierwszy literał w linii” trafia w adnotacje typów (owned:39) i w nazwy znaczników; operator proponuje w przyszłości pomijać adnotacje typów. Nie blokuje tematu.
