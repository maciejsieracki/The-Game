# Evaluator — R-WEB-AUTO-RATIONS-AI-PARITY-Q1 (dispatch 2c0a2460)

**Werdykt: PASS-WITH-NOTES. Zarzuty kodowe: []**
Oceniany commit: `51eb271899fd9ea39315ff80cab531d20286b47a`. WIP clean; kandydat zawiera kod `7e7916f3` i wcześniejsze raporty 10/11/20. Rzeczywiste `origin/main` zweryfikowane przez `git ls-remote https://github.com/maciejsieracki/The-Game.git refs/heads/main`: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4` (FALA 950).

## Dowody live z raportu 12

JSON i screenshot po wczytaniu potwierdzają produkcyjną ścieżkę: gra uruchomiona, panel Spichlerza i checkbox obsłużone w UI, produkcyjne `endTurn()` przeszło turę 1→2, a następnie menu pauzy „Zapisz grę” → dialog slotu → menu pauzy „Wczytaj grę”. Po loadzie gra pozostaje w turze 2, opcja nadal jest zaznaczona, IndexedDB ma `thegame-saves`/`thegame-fsa`, `pageerror` = 0. To jest rzeczywisty menu round-trip, a nie sam test kodu serializacji.

Ograniczenie scenariusza jest istotne i jawnie odnotowane: startowy zapas 0, produkcja miasta 12, koszt racji 12, wojsko 0; po turze zapas nadal 0. Live bieg więc **nie** dowodzi pokrywania niedoboru zapasami ani niebanalnej zgodności prognozy z wynikiem. Podgląd po pierwszej turze i wynik oba dają 0, czyli tylko przypadek trywialny.

## Pokrycie komponentowe / ścieżki

Raport 20 dokumentuje rerun 304/304: flow balance 22, live recalc/preview 65, Chromium panel/hot-seat 91, kryterium kosztu armii 18, równy wzrost 60, clamp bilansu 22, default ration 26. Raport 12 ponownie wykonał TypeScript i 213 asercji: 22+65+18+60+22+26; 91 Chromium jest z wcześniejszego rerun Evaluatora (20), nie twierdzę, że powtórzono je w biegu live. Zestaw obejmuje syntetyczne/live-recalc przypadki deficytu i kosztu armii; save/load test z PR141 jest ograniczony egzekucją źródłową i nie jest dowodem nowego pola. Nowe pole ma za to osobny prawdziwy menu round-trip z JSON/screenshot.

Kryteria dispatchu rozdzielają testy celowane, pełną grę i zapis z menu. Wszystkie są obecne; dispatch nie wymaga, by pełna gra sama wymuszała ujemny bilans, jeśli deficyt i wykorzystanie puli są pokryte testami komponentowymi. Zatem **żywy deficyt nie jest warunkiem przed Final Control**. Final Control powinien zachować tę notę i sprawdzić, czy 304 dowody oraz raport live są dostępne/zgodne; jeśli wymaga silniejszego dowodu end-to-end dla interakcji preview→tick, może dodać taki bieg jako notę/bramkę, ale luki nie stanowią obecnie zarzutu implementacyjnego.

## Baza T60

`0cdf93d0f` jest przodkiem zarówno bazy `a0639978`, jak i WIP? Sprawdzenie wykazuje `a0639978` ancestor of `0cdf93d0f` i WIP. Baza T60 (`a0639978..0cdf93d0f`) zmienia osobny próg wojny Kamienia w `main.ts`, `forced-war-stone.ts`, parametry i testy wojny; te hunks nie zmieniają Auto-Racji. Kandydat zmienia dodatkowo `empire-food.ts`, `main.ts` (oddzielne bloki), panel UI i testy. Read-only `merge-tree 0cdf93d0f 51eb2718` nie zgłasza konfliktu w `gra/src/main.ts`; konflikt treści występuje w `dyspozycje/REJESTR-PROSB-I-ZADAN.md` (oba wpisy dopisują na końcu). Nie zmieniałem WIP ani nie robiłem merge/rebase. Bieg 12 wykonano na kodzie WIP sprzed T60, nie na zintegrowanej bazie.

## Powtórzyć po przejściu na aktualną bazę

Na gałęzi zintegrowanej z `0cdf93d0f`: `npm run typecheck`; cały zestaw 304 celowanych asercji (wszystkie siedem testów wyżej, w tym 91 Chromium); `git diff --check`; ponowna próba produkcyjnego menu round-trip na zbudowanym bundle tej bazy (start → toggle on → turn → save/load → potwierdź tura/opcja); oraz bramki T60: `stone-war-turn-60-test.cjs`, `forced-war-stone-test.cjs` i `wojna-wymuszona-prog-tury-gracz-test.cjs` (plus główne testy ery/wojny wymienione w runie T60, jeśli zakres release obejmuje je). Pełny live deficyt nie jest konieczny przed FC; po integracji warto wykonać, jeśli potrzebne jest potwierdzenie cross-check preview→realny deficyt w pojedynczej grze.
