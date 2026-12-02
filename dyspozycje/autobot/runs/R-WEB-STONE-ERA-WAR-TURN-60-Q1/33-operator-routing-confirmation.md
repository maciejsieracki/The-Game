# AutoBot Operator — odzyskana wojna epoki Kamienia T60

- **ID:** `R-WEB-STONE-ERA-WAR-TURN-60-Q1`
- **Routing podpisujący:** AutoBot Operator — jawnie `gpt-6-luna / high`
- **Werdykt Operatora:** PASS
- **Kandydat przyjęty do dalszych bramek:** `543510f3f2b6bb011de99e39ed10c419381c3ae1`
- **Produkt:** `4e65dbcc1f3141556d8abe7bacbed3612de5f78b`
- **Baza produktu:** `a063997827f7bed2082529a408fa369f571c8442`
- **Zatwierdzony materiał:** `3938b2896b7a1b6fbd4ff37155335dcc9636f379`
- **Rzeczywisty GitHub readback:** `main=a063997827f7bed2082529a408fa369f571c8442`, `codex/civ-stone-war-60-restored=543510f3f2b6bb011de99e39ed10c419381c3ae1`, `codex/civ-stone-war-60=3938b2896b7a1b6fbd4ff37155335dcc9636f379`.

## Zgodność i integralność

Przeczytano `docs/decyzje/R-PROC-AUTOBOT.md`, raport Operatora 31 i Evaluatora 32 oraz zatwierdzony Final Control 30. Wejście robocze spełnia guard: `HEAD` jest kandydatem `543510f3...`, drzewo czyste przed uruchomieniem i po testach. Produkt jest potomkiem wskazanej bazy main; raport Evaluatora jest potomkiem produktu. `git diff --check` czysty. Rzeczywisty zdalny GitHub został odczytany przez jawny URL uzyskany z `/workspace/The-Game`.

Parametry produktu odczytane z JSON: Stone `60`, Bronze `0`, Iron `0`, globalny próg deklaracji R1 `40`; opis parametru zgodny z regułą. Patch-ID produktu dla `gra/` i zatwierdzonego patcha: `6ad08e1a8de2d831fdc24f07d68d52cf44ba7e85` po obu stronach.

## Celowane testy progu

Uruchomione ponownie w `gra/` z pełnego checkoutu; wszystkie zakończyły się kodem 0:

| Test | Wynik |
|---|---:|
| `node tools/stone-war-turn-60-test.cjs` | 17/17 |
| `node tools/era-war-delays-test.cjs` | 56/56 |
| `node tools/era-war-start-at-entry-test.cjs` | 35/35 |
| `node tools/wojna-wymuszona-prog-tury-gracz-test.cjs` | 15/15 |
| `node tools/era-war-bronze-player-target-test.cjs` | 45/45 |
| `node tools/forced-war-stone-test.cjs` | 34/34 |
| `node tools/forced-war-reguly-multi-turn-simulation-test.cjs` | 53/53 |
| `./node_modules/.bin/tsc --noEmit` | PASS, exit 0 |

Suma testów: **255/255**. Potwierdzono granicę T59/T60, brak wpływu progu Stone na R1 gracza w Brązie/Żelazie, progi sąsiednich epok oraz zachowanie aktywnej i oczekującej wojny przy odtworzeniu zapisu.

## Uwaga i blokady

Pozostaje nieblokująca rozbieżność komentarza K5 w `gra/tools/forced-war-reguly-multi-turn-simulation-test.cjs`: proza mówi o 25 turach Brązu, podczas gdy aktualne dane i asercje wymagają progu 0 / startu przy wejściu. Test przeszedł 53/53, więc to uwaga dokumentacyjna; nie zmieniałem pliku z powodu zakresu i zakazu edycji worktree. Brak innych blokad dla niezależnego Final Control. Brak zmian w worktree, pushu ani publikacji.
