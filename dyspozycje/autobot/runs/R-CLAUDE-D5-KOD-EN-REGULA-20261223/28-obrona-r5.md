# 28-obrona-r5 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
BAZA OCENIANA: cad0f1ac1ad5347505ebe1e5bb178eae821482d1 (ocena Ewaluatora R5)
POPRAWKA OBRONY: c451cfee9 (kod lintu, test, korekta 26-operator-r5.md); ten raport w commicie następnym (SHA w polu commit wyniku)
WORKTREE: /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula, gałąź claude-wip/d5-kod-en-regula

## ZARZUTY I ODPOWIEDZI

### 1. [Obrona] liczby K8 w 26-operator-r5.md, sekcja 3: PRZYJMUJĘ

Zarzut był trafny: liczby generatora (23 350 / 729 / 827 963) były oznaczone „zweryfikowane”, a różnicy 2 trafień i 246 linii raport nie wyjaśniał.

Ustalenia (populacja 1 522 commity, pin b8c8bdfc7, klon `scratchpad/k7-full`):
- Zestawienie per (commit, plik) generatora z pełnym zrzutem wszystkich trafień z polskimi znakami (23 350 wierszy; kopia generatora z dodatkowym zapisem w `scratchpad/k8-cmp/gen-all.jsonl`) i trafień lintu z `cad0f1ac` (23 348; `scratchpad/k8-cmp/lint-hits.tsv`): jedyna różnica to commit **`04e786472`** (R-RUSTPORT-P4-371-T0-BRIDGE-CONTRACT-ROOT r1), plik **`rust-port/engine/tests/bridge_contract.rs`**: generator 2 trafienia, lint 0. Są to linie 178 (`"epoch": "Epoka Brązu"`) i 181 (`"mapSize": "Mały"`) w nowym pliku, sprawdzone `git show 04e786472:rust-port/engine/tests/bridge_contract.rs`.
- Przyczyna różnicy w liczeniu linii: `git show --stat -M 04e786472` pokazuje `rename {tests => rust-port/engine/tests}/bridge_contract.rs (61%)`. Plik przychodzi spoza zakresu lintu (`tests/`). Lint liczy z pełnego `git diff -M` i dodane linie to tylko zmienione linie: 135 w tym commicie. Generator liczy diff zawężony do ścieżek zakresu, w którym plik jest nowy: 381 linii. Różnica 381 − 135 = 246 jest dokładnie różnicą sum: 827 963 − 827 717 = 246. Żaden inny commit nie różni się liczbą linii.
- Lint nie zgłasza niezmienionych linii przeniesionych (K4: „linie tylko przeniesione”). Zachowanie lintu jest zgodne z K4, generator tu zawyża. Liczby lintu są miarodajne.

Poprawka w `26-operator-r5.md` (sekcja 3, commit c451cfee9):
- nagłówek sekcji: „suma lintu ZWERYFIKOWANA; generator wyjaśniony w korekcie obrony R5 (pkt 1)”;
- wiersze tabeli dla generatora (23 350; 827 963) oznaczone jako generator, z odniesieniem do `04e786472`; nowy wiersz „Linie w zakresie, lint” = 827 717 (zweryfikowane);
- nowy punkt „Korekta (obrona R5, zarzut 1 Ewaluatora)” z commitem, plikiem, przyczyną i wnioskiem: miarodajne K8 = 23 348 trafień / 728 commitów / 827 717 linii; liczby generatora „nieuzgodnione z lintem” o 2 / 1 / 246, wyjaśnione;
- „Wartość 852 858 (przed)” nie była sprawdzona względem lintu (zaznaczone w tabeli).
- Obie linie `04e786472` nie wchodzą do wejścia K8 (`scan-hits`, tylko linie z rdzeniem słownika; w `gen.jsonl` dla tego commita są 3 wiersze, wszystkie `pl:false`), więc próba 20 i kandydaci K8 się nie zmieniają.

Nota pomocnicza (nie wpływa na wyniki): mój skrypt pomocniczy `scratchpad/k8-cmp/compare.mjs` (diff zawężony do ścieżek z parserem lintu) dał dodatkowe rozbieżności w `d56ccdc4f` (20 trafień vs 17 w lincie) i `56d469583` (28 vs 27). Nie badałem ich przyczyny. W obu commitach generator i lint zgadzają się per plik (zestawienie per (commit, plik) wyżej, jedyna różnica to `04e786472`), więc nie wchodzą do liczb raportu.

### 2. [nit, nie blokuje] pusty zakres dla base potomnego względem head: PRZYJMUJĘ

Wybrano wariant „udokumentować i zanotować”, bez zmiany kodu wyjścia. Powód: po cofnięciu historii (wymuszony push) nowy head nie wnosi nowych linii, więc exit 0 z zerem trafień jest poprawny. Cichy sukces, o który chodzi w K3, eliminuje nota w wyniku.

Dowody:
- `tools/i18n/check-new-code-en.mjs:24–27` (nagłówek): opis zachowania „Base ahead of head”, exit 0, zero linii, nota „base ... is ahead of head”.
- `tools/i18n/check-new-code-en.mjs:319–325`: `if (mergeBase === headSha && anchor !== headSha)` dopisuje do `notes` tekst „base ... is ahead of head ...; empty range, no lines are linted (history was rewound, or base and head are swapped)”. Warunek `anchor !== headSha` wyklucza base równy head (brak noty).
- Test `tools/i18n/check-new-code-en.test.mjs:273–286` „K4 base ahead of head (rewound push): exit 0, empty range, note says base is ahead”: exitCode 0, hits 0, inScopeAddedLines 0, mergeBase = first, `notes[0]` pasuje do `/is ahead of head/`; drugi przypadek base = head: `notes.length === 0`.
- Ręczny przebieg CLI na prawdziwym repo: `node tools/i18n/check-new-code-en.mjs --repo /home/user/The-Game --base HEAD --head HEAD~1` → `note: base 5aa0efdb9441 is ahead of head cbcd5b88ae8a; empty range, ...`, `new-code-en: 0 hit(s); 0 in-scope added line(s) ...`, exit 0.
- Mutacja: wyłączenie warunku (`if (false)`) → test „ahead” czerwony (`# fail 1`). Plik przywrócony z kopii, `cmp` bez różnic.

Decyzja „exit 2 zamiast exit 0” (błąd dla base potomnego) jest zmianą kontraktu wyjścia. Nie wdrożono jej, bo cofnięcie historii jest poprawnym przypadkiem push. Gdyby właściciel chciał błędu, to jedna zmiana w tym samym miejscu, ale to decyzja, nie poprawka. Oznaczam jako notę, nie jako DO DECYZJI.

## TESTY (po poprawce, commit c451cfee9)

- `node --test tools/i18n/check-new-code-en.test.mjs`: tests 48, pass 48, fail 0 (wcześniej 47).
- `node --test --test-name-pattern="ahead" ...`: pass 1, fail 0. Mutacja z punktu 2: fail 1 (przywrócono, cmp OK).
- `git diff --check`: rc 0.
- Zakres commita: 3 pliki (dwa w `tools/i18n/`, `26-operator-r5.md`) plus ten raport. Bez `gra/`, bez workflow, bez kodu Rust/TS.
- actionlint: nie uruchamiano ponownie, bo `.github/workflows/code-language.yml` się nie zmienił.
- Cargo i npm: nie dotyczy (nie uruchamiano; brak katalogu `.target`).
- Pomiar K8 (zestawienie per commit/plik): skrypty w `scratchpad/k8-cmp/` (poza repo, nie w commicie).

## BLOKADY

- Brak blokad technicznych.
- Decyzje właściciela, bez zmian (poza zakresem obrony, opisane w 26 i 27): populacja K8 (1 522 vs pełna historia), zakres `*_vectors/`, literały testów z polskim tekstem, słownik K8, tryb `error`. Nie wdrożono ich.
- Atrybucja commitów: zastosowano linie z aktualnej instrukcji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: ...`), a nie wariant `Claude <noreply@anthropic.com>` z dispatchu. Instrukcja sesji ma pierwszeństwo nad tekstem dispatchu.
- Pliki `15/17/21/23/27-*.md` w katalogu runs są nieśledzone (cudze wytwory poprzednich etapów); nie dodawano ich do commita.

## RUNDY

5/5. Obrona ostatniej rundy. Status PASS-WITH-NOTES. Kolejny FAIL oznacza LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Final Control (runda 5): sprawdzić korektę K8 w 26-operator-r5.md sekcja 3 względem `scratchpad/k8-cmp/` i notę `base ahead of head` (test 273–286). Integracja dopiero po Final Control; orkiestrator decyduje o populacji K8 i trybie `error` jako o decyzjach właściciela.

DEPLOY/PUSH: NIE WYKONANO
