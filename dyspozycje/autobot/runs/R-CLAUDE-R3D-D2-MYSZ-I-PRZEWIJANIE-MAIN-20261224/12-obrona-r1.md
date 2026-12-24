# Raport Obrony, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224
GOAL: Mysz z kilkoma przyciskami i klawisze kamery w bitwie zachowują się jak w web: puszczenie dowolnego przycisku kończy przeciąganie mapy, a klawisze kamery bitwy nie przewijają okna main.

Jedyny zarzut Evaluatora był trafny i jest naprawiony. Zmieniła się tylko dokumentacja, kod gry jest ten sam.

## Odpowiedzi

1. PRZYJMUJĘ — wiersz „reszta | nie” był nieścisły. Porównałem tabelę ze wszystkimi słuchaczami klawiszy bitwy w web (`battleScene.ts:3502-3518`) i rozpisałem je osobno w `tabela-web.md:80-85`:
   - I (`battleScene.ts:10901-10907`) i M (`:10936-10940`): RÓŻNICA bez skutku, bo te klawisze niczego nie przewijają.
   - Spacja w trybie ręcznym (`:17423-17428`): BRAK ŹRÓDŁA, bo silnik nie ma trybu ręcznego. W walce AUTO web jej nie blokuje (`:17427`), port też nie.
   - Dwa klawisze, których zarzut nie wymieniał: R (`:17415-17419`) i Ctrl/Meta+M (`:11715-11720`). Oba BRAK ŹRÓDŁA z tego samego powodu.
   - PageUp/PageDown, Home, End, Tab i pozostałe: bitwa ich nie blokuje.

   Wiersz 87 podaje zakres tabeli: skróty całej gry z `main.ts` nie zależą od bitwy i są poza tematem.

## ZMIANY/COMMIT

`6a9f62f703474474a4b0d260465f31e9f7c5f828`, baza `f7a18cd62c`: tylko `tabela-web.md`. Ten raport jest w osobnym, następnym commicie. Raportu Evaluatora (`11-evaluator-r1.md`) nie commitowałem; leży w worktree jako plik nieśledzony.

## TESTY

| Bramka | Wynik |
|---|---|
| `git diff --check` | czyste |
| `tools/bramki-przed-push.mjs --base 28eaa2b11a` | kod 0; tylko szybkie bramki |
| testy frontu dotyczące klawiszy, sygnału bitwy i przycisków myszy | 19 z 19 zielonych |

Pełnych testów frontu, `cargo test` i clippy nie powtarzałem, bo kod się nie zmienił. Ich ostatnie wyniki na `f7a18cd62c` są w raporcie Evaluatora.

NIE_ZMIERZONO: natywna aplikacja i fizyczna mysz, jak w poprzednich raportach.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
