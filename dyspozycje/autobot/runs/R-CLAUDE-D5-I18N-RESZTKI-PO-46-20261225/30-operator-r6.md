# 30 — Operator r6 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi; runda 6 domyka czerwony `harness:newgame` (CI 52713346354).

## ZMIANY/COMMIT

Commit poprawki: `d2d19bf3e9f07309893b63181c57488c2b1b7ba1` (ten raport idzie osobnym commitem po nim).
Zakres rundy (`git diff 734153cc29 d2d19bf3e9`): dopisek rundy 6 w `00-dispatch.md` (commity działu) oraz mój jeden plik:
`src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json` (+17 linii).

- Nowa kategoria `POPRAWKA_DIAKRYTYKI` (`desc`, `ref`, `bug: false`). Żadna z dotychczasowych kategorii nie opisywała tej różnicy, a harness uznaje wpis z nieznaną kategorią za nieoczekiwany.
- Nowy wpis: scenariusz `k4-siatka-dodatkowe`, `DOM`, `body`, id `d376d23c8211b307`, widoki 1280x720 i 360x640, `web="Latwy" | port="Łatwy"`.

Kod gry i teksty bez zmian. `gra/` bez zmian.

## TESTY

Stan przed poprawką (`npm run harness:newgame`): rc 1, oczekiwane=139, known_bug=6, nieoczekiwane=1 (`#d376d23c8211b307`, ten sam odcisk co w CI), nieaktualne=0.

Stan po poprawce:

| Bramka | Wynik | Czas (real / user) |
|---|---|---|
| `harness:newgame` (Chromium 159 lokalny) | rc 0; oczekiwane=140, known_bug=6, nieoczekiwane=0, nieaktualne=0 | ok. 60 s |
| `typecheck` | rc 0 | 6,6 s / 8,1 s |
| `typecheck:harness` | rc 0 | 4,6 s / 5,5 s |
| `check` | rc 0, niezgodnych=0 | 21,7 s / 20,2 s |
| `harness:i18n` | PASS, 4531 kluczy, brak w en: 0, brak w pl: 0 | 3,9 s / 3,7 s |
| `harness:i18n:mutate` | rc 0 | 137 s / 108 s |
| `harness:newgame-rust-path` (pin edb8fb56) | rc 0, przypadków 24, niespełnionych 0 | 2,4 s / 2,5 s |
| testy node (87 plików, bez check-frontend-ci-paths) | rc 0; 835 testów, pass 830, fail 0, skipped 5 | 295 s / 330 s (równolegle z mutacjami) |
| `check-frontend-ci-paths.test.mjs` | pass 11, fail 0 | — |
| KOD-EN (`check-new-code-en.mjs --mode error`) | rc 0, 0 trafień, 6 ostrzeżeń | — |
| `git diff --check 3f310b473` | rc 0 | — |
| `harness:newgame:mutate` | 31 z 32 mutacji WYKRYTYCH; M24 „BŁĄD mutacji” (uwaga 1); kodu wyjścia brak | proces zatrzymany limitem czasu zadania w tle po wypisaniu M32 |

Nie uruchomiono:
- `cargo test` w `rust-port/i18n`: w tej rundzie klucze i teksty się nie zmieniły.
- `bridge-contract-cjs` (z planu `--pelne`, bo zakres od `3f310b473` obejmuje `locales/`): to nie jest bramka frontendu, a runda nie zmienia `locales/`. Sprawdzi go CI.
- Aplikacji Tauri nie uruchamiano.

## Uwagi

1. `harness:newgame:mutate`, mutacja M24 (`tools/dom-harness/mutate-repin-ui2f.mjs:65`): wzorzec `t('ng-civ-style', { value: c.styl })` występuje 0 razy, bo `newGameFlow.ts:1577` ma `{ value: civDisplayStyle(c.styl) }`. Wzorca nie ma już w bazie tematu `099b82819`, więc nie wynika to z tego tematu. `frontend-v2.yml` nie uruchamia tych mutacji. Poza zakresem rundy, nie zmieniałem; propozycja na osobny temat.
2. Gałąź wip na origin poszła dalej (`3d22f35f97`). Zakres liczony od scalenia z `3f310b473`, zgodnie z dopiskiem; nowego wip nie scalałem.
3. Linia `Co-Authored-By` w commitach ma nazwę modelu (`Claude Sonnet 5.6`) zgodnie z instrukcją atrybucji sesji.

## BLOKADY

Brak. Ustalenia do decyzji z Final Control r5 pozostają bez zmian (nie należą do zakresu rundy 6).

## RUNDY

6/6 (jedna runda ponad limit 5 za zgodą właściciela z 2026-12-30; rundy 7 nie będzie).

## NASTĘPNY KROK

Evaluator, potem Final Control i integracja przez orkiestratora. Czerwony przebieg CI potwierdzi dopiero nowy przebieg po integracji.

## DEPLOY/PUSH: NIE WYKONANO
