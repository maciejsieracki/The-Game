# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223
GOAL: Po każdej zmianie stanu gry wywołanej w oknie 3D minimapa, lista armii i pozostałe zamontowane panele okna main pokazują nowy stan silnika bez działania gracza w main, jak w web.

Wszystkie kryteria spełnione, bez wad do naprawy w zakresie tematu. Obrona nie jest potrzebna. Aplikacji natywnej nie uruchamiałem (NIE_ZMIERZONO).

## ZMIANY/COMMIT

Oceniany commit: `274fbb1a49f7cfaa169ebbd8234aa0d1a48d93c9`, baza `dedd60e834`. Przeczytałem cały diff kodu: 12 plików, wszystkie na allowliście; bez `lib.rs`, `scene.rs`, `ui/**`, silnika i `gra/`. Niczego nie poprawiałem ani nie commitowałem.

## Kryteria

| # | Wynik | Co sprawdziłem |
|---|---|---|
| 1 | PRAWDA | Tabela jest. Sprawdziłem ok. 17 odnośników do web i 13 do portu: trafne, poza przesunięciem o jedną linię (uwaga 4) |
| 2 | PRAWDA | Zdarzenie powstaje tylko po `ClickEffect::Changed` i po przyjętym `ClearSelection`. Wyłączenie go, wysyłanie zawsze i zła generacja czerwienią testy |
| 3 | PRAWDA | Kod zmienia dane w tych samych elementach; test na otwartej liście i wybranym heksie. Usunięcie przywracania przewinięcia, rysowania surowych danych i panelu heksu czerwieni test. Trybów minimapy port nie ma |
| 4 | PRAWDA | Przycisk zamienia się w nazwę miasta. Próba z obu okien daje jedno miasto; drugie odrzuca atrapa silnika w teście Node |
| 5 | PRAWDA | Mutacje łączenia odczytów, sprawdzania sesji, starej odpowiedzi oraz zajętości (założenie, koniec tury) czerwienią testy |
| 6 | PRAWDA | Komendy main nie dają zdarzenia, a odświeżenie nic nie wysyła do okna 3D |
| 7 | PRAWDA | Testy D2-43 i D2-28 zielone, okno wyboru przeżywa odświeżenie |
| 8 | PRAWDA, z luką | Pomiar niżej; rysowanie canvasu niezmierzone |
| 9 | PRAWDA | Wspólny fixture gra na prawdziwym silniku i wejściu okna (Rust) oraz w prawdziwym `main.ts` (Node); mutacje niżej |

## TESTY (własny świeży worktree)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 173 zielone, 0 czerwonych, 3 pominięte |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | czyste |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test`, wszystkie `*.test.mjs` | 371 zielonych, 1 pominięty (pomiar), 372 razem |
| `tsc --noEmit`, `npm run check` | czyste |
| `git merge-tree` z `d2-bitwa-f` (`fe4514cf1f`) i `d2-wyciek-resize` (`d72480c13d`) | bez konfliktów |

Liczby zgadzają się z raportem Operatora.

**Mutacje Rust:** 6 z 6 czerwone.

**Mutacje frontu:** 12 z 15 czerwonych. Trzy zielone nie są wadami:
- `cityPanel?.remove()` w `main.ts`: gałąź nieosiągalna po założeniu miasta, bo panel zwraca wtedy akapit z nazwą;
- `cityPanel = next` w `main.ts`: późniejsze użycia i tak blokuje `foundAvailability`;
- `unitHexes` w `refresh` (`cameraFocusPanels.ts`): wybór z listy i Spacja czytają stan same przed skokiem kamery.

**Koszt, mój pomiar.** Ten kontener, 4 rdzenie, równolegle inne tematy. Silnik w debug:

| Mapa | `get_state` | `render_session` z JSON |
|---|---|---|
| Standardowa | 59-67 ms | 248-253 ms |
| Super Huge 672x476 | 824-960 ms | 4781-4931 ms |

Main na Super Huge: 277-435 ms (jsdom, 9 prób). Wyniki debug na Super Huge są o ok. 10% wyższe niż u Operatora. Wartości release (ok. 2,4 s na Super Huge, ok. 0,12 s na standardowej) podaję za Operatorem, sam ich nie mierzyłem.

## Uwagi (poza zakresem albo drobne)

1. **Super Huge:** ok. 2,4 s pracy silnika po każdym rozkazie, także po samym zaznaczeniu. Komendy są synchroniczne, a przyczyna leży w `lib.rs` i silniku, poza allowlistą. Potrzebny osobny temat, jak proponuje Operator.
2. **Lista armii zostaje otwarta po kliknięciu w mapę, web ją zamyka.** To wynika wprost z kryterium 3 i jest opisane w tabeli. Ewentualna zmiana należy do orkiestratora.
3. **Nieudany odczyt nie jest ponawiany:** panele zostają stare do następnego zdarzenia. Test potwierdza, że następne zdarzenie działa.
4. **Tabela:** `lead = group[0]` jest w web w linii 8241, nie 8242.
5. **Bez testu** pozostają samo `emit_to` w `mod.rs` i wywołanie `send_to_main` po `tick_frame`. Tego drugiego nie używa jeszcze żaden rozkaz; D2-8 powinien dodać test, gdy je podłączy.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
