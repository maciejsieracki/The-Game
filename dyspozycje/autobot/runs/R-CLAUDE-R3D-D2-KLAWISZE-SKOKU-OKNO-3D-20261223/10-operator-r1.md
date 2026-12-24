# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223 (D2-28)
GOAL: spacja, Esc i N naciśnięte w oknie mapy 3D dają ten sam skutek co w web i co ten sam klawisz w oknie main; zmiana miasta strzałkami działa albo ma wskazany brak źródła.

## ZMIANY/COMMIT

Commit kodu i tabeli: `bc0a3d2030` (baza `ca340254c7`, wip `6ae68425f2`). Raport jest w osobnym commicie nad nim.

Stan przed: okno map3d znało tylko Esc, który kasował zaznaczenie z pominięciem paneli main. Main miał spację i Esc listy armii. N i końca tury nie było w żadnym oknie.

Rozwiązanie: web ma jeden listener na stronę, więc port też ma jedno miejsce obsługi, w main.

- `public/map3d/input.js` dokłada `code` i `repeat` do spacji, Esc i N.
- `gpu3d/window_keys.rs` (nowy) oraz `Gpu3dHandle::take` w `mod.rs` przekazują taki klawisz tylko do main, zdarzeniem `map3d://key`. Do pętli renderowania wtedy nie trafia. Otwarta bitwa zatrzymuje wszystkie trzy, animacja ruchu tylko spację.
- `controller/mapWindowKeys.ts` (nowy) odtwarza klawisz jako zdarzenie DOM strony main. Obsługują go te same listenery co klawisz naciśnięty w main, więc kolejność paneli i reguły cyklu nie mają drugiej kopii.
- N w obu oknach: `get_state` (blokada bez pierwszego miasta) → `advance_turn` → `render_session` → `presentSession`. Drugi koniec tury w trakcie pierwszego jest odrzucany.
- Esc w obu oknach: najpierw otwarta lista armii. Dopiero gdy żaden panel go nie weźmie, main odsyła Esc do okna 3D, które kasuje zaznaczenie dotychczasową funkcją, bez przerywania animacji ruchu.
- `runtime.rs`: Esc sprawdza zaznaczenie w silniku, a nie w pokazanej klatce. Wcześniej ginął, gdy przyszedł zaraz po zaznaczeniu, przed odświeżeniem okna.

Kryteria:

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-klawisze-skoku.md` |
| 2 | PRAWDA | jedna funkcja `cycleUnit`/`nextArmy`; test „Space goes round the armies in one order” (naprzemiennie oba okna). Oblężenie i pustą kolejkę sprawdza dalej `main.cameraFocus.test.mjs` |
| 3 | PRAWDA | test „N ends the turn once and shows the new one” w obu oknach |
| 4 | PRAWDA | test „Escape closes the open list first, then drops the selection” w obu oknach |
| 5 | PRAWDA dla okna 3D | testy blokad w `window_keys.rs`, `runtime.rs` i `mapWindowKeys.test.mjs`; uwaga 1 dotyczy main |
| 6 | PRAWDA | test fixture liczy skutki obu stron; test Rust sprawdza, że klawisz ma jednego odbiorcę |
| 7 | PRAWDA z uwagą 2 | wspólny `testdata/map-keys.json`: zdarzenie DOM → `input.js` → payload → zdarzenie → prawdziwy `main.ts`; ten sam plik czyta test Rust |
| 8 | PRAWDA | 20 mutacji, 20 czerwonych; bramki zielone |

Autorepeat N działa jak w web: web go nie sprawdza, więc przytrzymane N kończy kolejne tury, a w trakcie końca tury jest odrzucane.

Zmiana miasta strzałkami: BRAK ŹRÓDŁA. `main.ts` nie montuje panelu miasta (dział miast, D2-35). Handler strzałek i skok kamery są gotowe, ale nic ich nie uruchamia.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 124 zaliczone, 0 błędów, 1 pominięty | 127 zaliczone, 0 błędów, 1 pominięty |
| `node --test` (wszystkie `*.test.mjs`) | 242/242 | 258/258 |
| `npx tsc --noEmit` | nie mierzono osobno | czysto |
| clippy z `gpu3d` i bez | nie mierzono osobno | tylko znane `incompatible_msrv` w `bridge.rs:34` |
| `cargo fmt --check`, `git diff --check` | nie mierzono osobno | czysto |

Pomiar PRZED dla Rust wykonany w osobnym, już usuniętym worktree na bazie wip. Przebieg PO jest na wersji z commita.

Mutacje frontu (14, wszystkie czerwone): `input.js` bez `code`/`repeat`; brak nasłuchu okna mapy; brak Esc/N w main; brak blokady równoległego końca tury; spacja w trakcie końca tury; brak blokady pierwszego miasta; brak odświeżenia widoku; fokus pola niezdjęty; brak blokady 2D; Esc nie czeka na okno 3D; litera B na klawiszu N; N bez `code`; zgubiony `repeat`; N w polu tekstowym.
Mutacje Rust (6, wszystkie czerwone): klawisz idzie też do pętli; brak blokad; klawisz przyjęty od main; Esc z main odrzucony; Esc patrzy na starą klatkę; pętla nie zgłasza animacji.

Próbne scalenie (`git merge-tree`):

- D2-34 `claude-wip/d2-klik-lewy` (`3034217943`): konflikt w `mod.rs` i `runtime.rs`. W `runtime.rs` tylko komentarz `map_input`. W `mod.rs` trzeba zostawić obie funkcje (`take` i `send_input`), w `take` wołać `self.send_input(input)`, a w `accept_input` zostawić wersję z `take`.
- D2-29 `claude-wip/d2-kamera-bitwy` (`e728272bce`): konflikt w `runtime.rs`, komentarz `map_input` i blok bitwy. Blok bitwy nie pochodzi z tego tematu (gałąź stoi na starszej bazie).
- D2-27 `claude-d2-klawisz-bitwa-fc` (`0f393136d0`): bez konfliktów.

## BLOKADY

Brak. Uwagi:

1. Spacja naciśnięta w main podczas animacji ruchu w oknie 3D nadal działa, choć web ją blokuje. Main nie wie o animacji. Tak było przed tematem; dane może dać kanał D2-30.
2. NIE_ZMIERZONO: natywne okno i samo wywołanie Tauri `emit_to`. Test sprawdza nazwę zdarzenia, treść i blokady do tego wywołania. Test z atrapą Tauri wymaga cechy `test` w `Cargo.toml`, poza allowlistą.
3. Podpowiedź, dlaczego N nic nie robi, trafia tylko do konsoli. W main nie ma komunikatów z web (`showHintMessage`).
4. Po N main buduje widok od nowa, jak po założeniu miasta, więc otwarta lista armii się zamyka.
5. `mapWindowKeys.test.mjs` nie jest jeszcze w CI: `.github/workflows/frontend-v2.yml` wymienia testy z nazwy i jest poza allowlistą. Pasuje do D2-31.
6. Zakres: `main_window_input_is_a_closed_list` dopuszcza teraz z main naciśnięcie Escape. Lista pozostałych klawiszy bez zmian.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
