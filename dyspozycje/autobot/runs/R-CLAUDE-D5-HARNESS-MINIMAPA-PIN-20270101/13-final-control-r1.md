STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-MINIMAPA-PIN-20270101
GOAL: Poz. 206 — harness DOM (tools/dom-harness/run.mjs) przełączony z pinu web edb8fb56 na 07d2fbd72; dwie różnice wywołań canvas w minimapHud.ts zamknięte, mutanty nadal czerwienieją.
ZMIANY/COMMIT: Zmierzono stan 6e73c0be02303867527eb6f4b75dc23096ac8c33 (gałąź claude-wip/d5-mmap). Baza: 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b (merge-base potwierdzony, jest przodkiem HEAD). Zakres względem bazy: 4 pliki — dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-MINIMAPA-PIN-20270101/{00-dispatch,10-operator-r1,12-obrona-r1}.md (katalog runu) oraz src-tauri/frontend-v2/tools/dom-harness/run.mjs (jedyny plik kodu). Poza allowlistą: brak. gra/ nietknięte, brak zmian w minimapHud.ts, mutate.mjs, .github/. Commity: 29eb690b56, 7b8c24fc9a, 306c6e675f, 6e73c0be02. Nie commitowano ani nie zmieniano kodu przez Final Control. Worktree fc-SS-MINIMAPA-PIN-20270101-r1 usunięty.
TESTY: (szczegóły w tabeli K1 poniżej)
BLOKADY: brak blokad tematu. Zarzut 3 (pozostałe przypięcia do edb8fb56) to zakres innego tematu, nie blokada tego.
RUNDY: 1/10
NASTĘPNY KROK: Orkiestrator: integracja zgodnie z obiegiem (bez deployu/pushu tej sesji). Opcjonalnie: osobny temat na przepięcie pozostałych harnessów i CI do 07d2fbd72 (zarzut 3) oraz poprawka komunikatu commita 7b8c24fc9a (zarzut 1, bez przepisywania historii — nieblokujące).
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1: dispatch + dopiski rund; dopisków rund brak, 00-dispatch ma 23 linie)

Kryteria z dispatchu, zmierzone ponownie na 6e73c0be02303867527eb6f4b75dc23096ac8c33 w świeżym worktree (po `npm ci` w src-tauri/frontend-v2, pin 07d2fbd72 wyciągnięty przez `git archive`):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1. Odtworzenie 2 różnic przed zmianą na pinie edb8fb56 | `node tools/dom-harness/run.mjs --pin-dir <edb8 gra/src+gra/data>` ze skryptem run.mjs z bazy 92c0d6b7 (`git show`): EXIT=1, `RÓŻNICA createMinimapHud(data)` i `RÓŻNICA createMinimapHud(data+layers)`, różnic=2 | spełnione |
| K1 (uzupełnienie) | ten sam pin z run.mjs z HEAD: EXIT=1, te same 2 różnice (createMinimapHud(data), createMinimapHud(data+layers)) | spełnione |
| K2. Harness na pinie 07d2fbd72 zielony | `node tools/dom-harness/run.mjs --pin-dir <07d2 gra/src+gra/data>`: EXIT=0, `modułów=15 przypadków=3865 różnic=0 jsdomErrors=0` | spełnione |
| K2. Bez osłabiania asercji | `git diff 92c0d6b7..HEAD -- run.mjs`: wyłącznie rejestrator canvas (WeakMap per element -> lista per kontekst 2D, reset na scenariusz) i komunikaty/komentarze; żadna asercja/throw/exit nie usunięta | spełnione |
| K2. Mutanty/kontrole negatywne czerwienieją | `node tools/dom-harness/mutate.mjs --pin-dir <07d2>`: EXIT=0, `mutacji=14 niewykrytych=0`, M1–M14 każda EXIT=1 WYKRYTA (M8 jasność mgły: EXIT=1, różnic=2). Pliki przywrócone bajtowo | spełnione |
| K3. Pin i krok CI zgodne ze strażnikami | `node --test tools/dom-harness/*.test.mjs tools/*.test.mjs` (w src-tauri/frontend-v2): tests 339, pass 334, fail 0 (5 skipped); w tym check-dom-harness-ci i check-frontend-ci-paths zielone. CI nie wywołuje run.mjs po nazwie (grep .github/workflows: brak dom-harness/run.mjs), więc brak kroku CI do przypięcia w tym temacie | spełnione |
| K3. node --test narzędzi zielone | jw.; oraz `node --test tools/i18n/check-new-code-en.test.mjs` (root): pass 126, fail 0 | spełnione |
| K3. git diff --check czysto | `git diff --check 92c0d6b7 HEAD`: rc=0, brak wyjścia | spełnione |
| K3. bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --mode error --base 92c0d6b7 --own-branch claude-wip/d5-mmap` (z src-tauri/frontend-v2): `new-code-en: 0 hit(s); 0 warning(s); 12 in-scope added line(s) in 1 file(s)`, rc=0 | spełnione |
| Cargo (dispatch: CARGO_TARGET_DIR, usunięcie po bramce) | nie uruchamiano: zmiana dotyczy wyłącznie JS w tools/dom-harness; brak artefaktów cargo do usunięcia | nie dotyczy (nie uruchomiono) |
| Natywna aplikacja Tauri | nie uruchamiano (zakaz z dispatchu) | nie dotyczy |
| Dowód, że zmiana harnessu wykrywa to, co ma wykrywać | `mutate.mjs` z run.mjs z bazy 92c0d6b7 na pinie 07d2fbd72: M8 EXIT=0 NIEWYKRYTA (mutacji niewykrytych=1). Z run.mjs z HEAD: M8 wykryta | spełnione (dowodzi wartości zmiany) |

Kryteriów nieczmierzalnych brak.

## Orzeczenia per zarzut

1. Komunikat commita 7b8c24fc9a mówi „Po zmianie mutate.mjs na 07d2fbd72”, a mutate.mjs nie jest w diffie. Teza o zmianie mutate.mjs jest fałszywa; diff zawiera tylko run.mjs. Zweryfikowane: mutate.mjs nie zawiera stałej pinu (przyjmuje --pin-dir), uruchomiony z pinem 07d2fbd72 daje 14/14 wykrytych, więc wynik „14/14” jest prawdziwy, a kod poprawny. Werdykt: ODDAL (nieblokujące; bez przepisywania historii). Uwaga do raportu/integracji: opis commita nie odpowiada diffowi.
2. Rejestrator canvas per kontekst 2D zamiast per element (WeakMap). Zweryfikowane: obie strony (pin i v2) używają tego samego rejestratora i resetu canvasLogs przed każdą stroną; zmiana dokłada logi dla kanwy poza DOM. Dowód: bazowy run.mjs nie wykrywa M8 (EXIT=0), nowy wykrywa; przy zielonym pinie różnic=0. Żadna asercja nie została osłabiona. Werdykt: ODDAL (zarzut nie wymaga poprawki; zmiana jest ściślejsza).
3. Inne harnessy i skrypty CI nadal przypięte do edb8fb56. Zweryfikowane grepem: .github/workflows/frontend-v2.yml (linie 229, 243, 268 — komentarze i pin-manifest), .github/scripts/web-pins.tsv (linia 8: pin-manifest edb8fb56), package.json (harness:newgame:edb8fb56, harness:newgame:edb8fb56:mutate). To prawda, poza zakresem allowlisty tego tematu (dispatch: .github/** tylko pin/krok tego harnessu, a ten harness nie ma kroku CI). Werdykt: ODDAL dla tego tematu; przepięcie pozostałych przypięć to osobny temat (rekomendacja do dyspozycji orkiestratora, nie do decyzji człowieka).

Odpowiedzi na zarzuty: brak (zgodnie z dispatchem każdy zarzut liczy się jako PRZYJMUJĘ; przyjęto wszystkie trzy).

## Ustalenia

Brak ustaleń blokujących integrację. Jedna uwaga nieblokująca: komunikat commita 7b8c24fc9a zawiera nieprawdziwe zdanie o zmianie mutate.mjs (zarzut 1).

## Uwagi procesowe

- Nie czytano katalogu raportów poza plikami wymienionymi w dispatchu jako wejście (00-dispatch.md z gałęzi); w trakcie przypadkowo pojawiły się trafienia grep z innych runów w scratchpadzie, nie były używane jako dowód.
- Worktree FC usunięty; pliki pinów tymczasowe usunięte.
