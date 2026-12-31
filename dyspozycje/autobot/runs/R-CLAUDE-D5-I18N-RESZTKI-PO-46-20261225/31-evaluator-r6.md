# 31 — Evaluator r6 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: gracz EN i PL widzi w wymienionych miejscach poprawne zdanie po złożeniu tekstu z danymi; runda 6 domyka czerwony `harness:newgame` (CI 52713346354).

## ZMIANY/COMMIT

Oceniany commit: `1f2cac69720ba391c557a02efb93409a461ffd2a`. Niczego nie poprawiałem i nie commitowałem.

Zakres rundy (`git diff 734153cc29 1f2cac69`, od scalenia z wip `3f310b473`), 3 pliki, +89 linii:
- `00-dispatch.md`: dopisek rundy 6 (commity działu);
- `30-operator-r6.md`: raport;
- `src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json`: kategoria `POPRAWKA_DIAKRYTYKI` i jeden wpis.

Zakres zgodny z dopiskiem. Kod gry i teksty bez zmian. Cały temat (`git diff 3f310b473 1f2cac69` poza `dyspozycje/`, 31 plików) różni się listą plików od stanu z Final Control r5 (`e5fad4d3f..79b2f21bd3`) tylko o ten JSON. `src/ui`, `locales` i pliki repin są bajtowo takie jak w `79b2f21bd3`. `gra/` i `WERSJE.md` bez zmian.

Wpis ma te same pola co pozostałe 145 (`scenario`, `kind`, `part`, `id`, `viewports`, `category`, `note`). `ref` sprawdzony: `'Latwy'` to linia 2236 przy `86d510c66` i linia 2250 przy `07d2fbd72` w `gra/src/ui/newGameFlow.ts`.

## TESTY (własny świeży worktree, usunięty po pomiarach)

| Pomiar | Wynik |
|---|---|
| `harness:newgame` (Chromium 159 lokalny) | rc 0; oczekiwane=140, known_bug=6, nieoczekiwane=0, nieaktualne=0; real 61,8 s, user 26,0 s |
| to samo z JSON z `734153cc29` | rc 1; oczekiwane=139, nieoczekiwane=1 (`#d376d23c8211b307`) |
| mutacja `ng-sum-easy = Latwy` | rc 1; nieaktualne=1 (nowy wpis) |
| mutacja `ng-sum-easy = Łatwo` | rc 1; nieoczekiwane=1, nieaktualne=1 |
| `bramki-przed-push.mjs --pelne --base 3f310b473` | rc 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, mutate), newgame-rust-path, frontend-ci-sciezki-testy, testy-node (194 s / user 347 s), bridge-contract-cjs (1067 s), i18n-testy; czerwone: brak; całość real 23 m 28 s, user 28 m 26 s |
| repin `ui2c`, `ui3b`, `ui3d` (web `9b019a7d8`), `ui3c` (overlay `86d510c66` + `9b019a7d8`) | wszystkie rc 0, różnic=0 |
| R5: `i18n-resztki-46.test.mjs` | baza 28/28; T1: 4 czerwone; T2a (`k05b-jednostki`): 1; T2b (`empireOverlayHud`): 1; T3: 1. Pliki przywrócone kopią |

R1 i R3 (tabele PRZED/PO i ocena siedmiu tekstów EN): wartości i kod nie zmieniły się od Final Control r5, więc jego tabele nadal obowiązują. Nie przepisywałem ich i nie oceniałem tekstów od nowa.

`CARGO_TARGET_DIR` prywatny w moim worktree, usunięty po bramce. Aplikacji Tauri nie uruchamiałem. Nie uruchamiałem części tylko dla CI (`harness:mapa-duza`, gpu3d, Windows, MSRV) ani `harness:newgame:mutate`.

Porównanie z raportem Operatora: liczby `harness:newgame` przed i po poprawce zgadzają się. Bramki frontendu zielone jak w raporcie (bramka nie wypisuje liczby testów przy zielonym wyniku, więc 835/830/5 nie porównywałem). `cargo test` w `rust-port/i18n` i `bridge-contract-cjs`, których Operator nie uruchomił, są zielone. Uwaga Operatora o M24 potwierdzona statycznie: wzorca mutacji nie ma ani w bazie `099b82819`, ani w HEAD.

## Uwagi (bez naprawy w tym temacie)

1. `locales/pl/newgame.ftl:212` `ng-sum-barbarians = Barbarzyncy`: wiersz podsumowania to teraz „Barbarzyncy: Łatwy”. Etykieta jest zgodna z webem i nie ma jej na liście T4, więc nie jest wadą tej rundy. Proponowany osobny temat o polskich znakach w podsumowaniu kreatora.
2. `tools/dom-harness/mutate-repin-ui2f.mjs:65` (M24): nieaktualny wzorzec sprzed tematu. Osobny temat.
3. Final Control r5, ustalenie 1 (klucze `iar-epoka`, `war-epoka`, `tdne-epoka`, `k04b-stock-epoka` poza literalną allowlistą): dopisek rundy 6 tego nie rozstrzyga. Dział lub orkiestrator powinien to odnotować przy integracji. Ustalenia 2 i 3 (forma liczbowa i podwójna etykieta w nieosiągalnych fallbackach) pozostają notami.
4. Wip na origin jest dziś na `cfc5afdebb`. Próbne scalenie (`git merge-tree`) z `1f2cac69` przechodzi bez konfliktów. Bramek na scalonym stanie nie uruchamiałem.

## BLOKADY

Brak.

## RUNDY

6/6 (jedna ponad limit 5 za zgodą właściciela zapisaną w dispatchu; rundy 7 nie będzie).

## NASTĘPNY KROK

Final Control, potem integracja przez orkiestratora. Zielony CI potwierdzi dopiero przebieg po integracji.

## DEPLOY/PUSH: NIE WYKONANO
