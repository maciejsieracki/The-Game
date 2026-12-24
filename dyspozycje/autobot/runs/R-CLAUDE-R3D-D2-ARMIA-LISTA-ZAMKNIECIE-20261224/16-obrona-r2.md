STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224 (D2-47)
GOAL: Klik w mapę okna 3D zamyka listę armii otwartą w oknie `main` dokładnie wtedy, gdy zamyka ją klik mapy w web; samo odświeżenie stanu jej nie zamyka.

## ZMIANY/COMMIT

Baza: `b7f6be4d7cc686bed1781d7d3e87f7217c5f1db1`. Kod i testy: `118a501b8c2d9073b681c53220cdfa2385dca3ff` (gałąź lokalna `claude-wip/d2-armia-lista`). Następny commit dodaje tylko ten raport.

- Cztery commity rundy 1 przeniesione przez `git rebase --onto`. `git range-diff`: trzy identyczne, w czwartym różni się tylko kontekst `cancel_city_pick` w `runtime.rs`. Stary stan: `169f7cdf70`.
- `gpu3d/siege_tests.rs`: poprawione oczekiwania jednego testu i jeden nowy test (szczegóły niżej).
- `tabela-lista.md`: `World::click` to teraz `runtime.rs:588-592`; pozostałe numery linii portu sprawdzone, bez zmian. Dwa nowe wiersze: klik po starcie szturmu i pierwszy klik po bitwie.

Kod produkcyjny poza scaleniem bez zmian. `gra/`, `frontend-v2/src/ui/**`, `battle.rs`, `camera.rs`, `mod.rs`, `lib.rs` bez zmian względem bazy.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — gałąź stoi na `b7f6be4d7c`. `World::click` ma obie strony we właściwej kolejności: `runtime.rs:588-592` (`let MapMouse::Release(click) = mouse else { … }`), zaraz po nim `if self.cancel_city_pick() {`. Odwrócenie kolejności czerwieni `a_storm_closes_the_choice_city_or_unit`. Bramki powtórzone na nowej bazie, wyniki niżej.
2. PRZYJMUJĘ — przyczyna potwierdzona z komunikatu testu na samym scaleniu (222 zielone, 1 czerwony): `no choice: [Press(MapPressed { session_generation: 187 }), CityPick(Open { … }), CityPick(Close { id: 1 })]`. Test sprawdza teraz całą listę po kolei: `[press, open, close]` przed bitwą (`siege_tests.rs:949`, `:973`) i `[press, open, press, close]` po bitwie (`:1017`). Drugiej listy wcześniej w całości nie sprawdzał, więc test jest ostrzejszy. Nic nie jest odfiltrowane.
3. PRZYJMUJĘ — nowy test `only_a_press_on_the_map_is_told_around_a_battle` (`siege_tests.rs:1026`) na prawdziwym szturmie z katapultą, od wejścia okna do zdarzeń dla `main`:
   - po starcie szturmu, przed otwarciem bitwy: lewy, środkowy i prawy przycisk dają po jednym naciśnięciu;
   - w bitwie: w pierwszej klatce, w trakcie, w pauzie i po rozstrzygnięciu (scena jeszcze widoczna) żaden przycisk nie daje zdarzenia;
   - nacisk na mapie i puszczenie na bitwie: jedno zdarzenie; nacisk na bitwie i puszczenie na mapie: żadne;
   - pierwszy klik po bitwie daje `[press, state]`, dokładnie jak ten sam klik w oknie bez szturmu.

## KRYTERIA RUNDY 2

8. PRAWDA (zarzut 1).
9. PRAWDA (zarzut 2).
10. PRAWDA (zarzut 3).
11. PRAWDA: lista testów `gpu3d --lib` przed i po różni się tylko jednym dodanym testem; wszystkie zielone.

## TESTY

| Bramka | Nowa baza, samo scalenie | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 222 zielone, 1 czerwony, 5 pominiętych | 224 zielone, 0 czerwonych, 5 pominiętych |
| `cargo clippy --all-targets -- -D warnings`, z `gpu3d` i bez | nie mierzono | kod 0 i 0 |
| `cargo fmt --check` | nie mierzono | kod 0 |
| `node --test` (wszystkie pliki `src`, `tools`) | 522 zielone, 0 czerwonych, 1 pominięty | nie powtarzano: front bez zmian od tego pomiaru |
| `npx tsc --noEmit`, `npm run check` | kod 0 i 0 | jak wyżej |
| `git diff --check` względem bazy | nie mierzono | czysto |
| `pomiar-chromium.mjs`, Chromium 159 | nie mierzono | 9 z 9 gestów zgodnych, kod 0 |

Mutacje, każda czerwona:

| Mutacja | Czerwony test |
|---|---|
| `Press` także pod bitwą | `only_a_press_on_the_map_is_told_around_a_battle` |
| nacisk nie wysłany | ten sam oraz `a_storm_closes_the_choice_city_or_unit` |
| `cancel_city_pick` przed naciskiem | `a_storm_closes_the_choice_city_or_unit` |

Każdą mutację sprawdzałem tylko na wymienionych testach, nie na pełnym zestawie.

## PRÓBNE SCALENIA (git merge-tree)

- D2-44, `claude-wip/d2-szturm-przycisk` (`02b080ba73`): w kodzie bez konfliktu. Dwa konflikty add/add w plikach tego runu: `00-dispatch.md` i `tabela-lista.md`, bo D2-44 niesie ich wersję z rundy 1. Rozwiązanie: wziąć wersję z tej gałęzi. D2-44 ma na razie tylko dispatch, więc wynik trzeba powtórzyć, gdy dostanie kod.
- D2-6: gałęzi `claude-wip/d2-wyciek-resize` nie ma już w lokalnym repo. Użyłem lokalnie znanej `origin/rust-port-wip/claude-d2-wyciek-resize-fc` (`3c1869eeb5`): bez konfliktu.

Scalonych stanów nie kompilowałem.

## UWAGI

1. NIE_ZMIERZONO natywnie, czy nacisk w oknie 3D odbiera fokus oknu `main` (uwaga 1 z rundy 1, nadal otwarta).
2. Dopisek dispatchu dopuszcza w `siege_tests.rs` tylko oczekiwania dotyczące nowego zdarzenia. Dodałem tam jednak cały test, bo wymaga go kryterium 10, a prawdziwy szturm jest tylko w tym pliku.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
