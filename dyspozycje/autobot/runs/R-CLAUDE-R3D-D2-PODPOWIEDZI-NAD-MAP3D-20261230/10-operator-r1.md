STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 1/10, rola: Operator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Commit kodu: `d401bf7c291556c5392073b284ec7e6bce222806` (gałąź `claude-wip/d2-podpowiedzi`, baza `84bef02256986285d7963ea759a5a1bac8b1e146`). Raport jest osobnym commitem nad nim.

- `src-tauri/src/gpu3d/hint.rs` (nowy): `Hint` (klucz, wartości, czas z weba), mapowanie odmów silnika, `Overlay` łączący panele bitwy z komunikatem.
- `map_click.rs`: gałęzie z samym komunikatem dają `Hint`; komunikat z odmowy silnika; komunikat marszu przyjętego bez ruchu; obca jednostka w kolejności weba (brak ruchu, mgła, wojna).
- `runtime.rs` (mała zmiana): pole `show_hint`, wysłanie komunikatu w `send_to_main`.
- `mod.rs`: moduł i podłączenie do okna `battle-panels` (rozwiązanie z D2-45/52A). `panel_window.rs`, `battle_panels.rs`, `lib.rs` i `capabilities` bez zmian.
- `frontend-v2`: `battlePanels/mapHint.ts` (kopia `#civ-hint-toast` i `showHintMessage`), 12 linii w `page.ts`, `page.hint.test.mjs`.
- `locales/{pl,en}/map-hint.ftl` (nowe).
- Dane testowe: `testdata/map-hint.json` i `gen-map-hint.cjs` (teksty i czasy wycięte z pinu), wpis w `testdata-gen.registry.json`.
- `tools/i18n-visible-text.allow.json`: dwa wpisy `gory`. Katalog PL dostał słowo „gory” (tekst weba „Nie można założyć: gory”), więc detektor zaczął zgłaszać istniejące identyfikatory terenu w `hexContextTooltip.ts` i `k05a-fundament.ts`. Test nie jest osłabiony dla tekstów widocznych w tych plikach poza tym słowem.
- W katalogu tematu: `tabela-podpowiedzi.md`, `zrzuty/` (web obok portu, 1280x800 i 640x480, `pomiar.json`, skrypt).

Wszystkie pliki są w allowliście.

## Tabela i zrzuty

`tabela-podpowiedzi.md`: 19 przypadków z samym komunikatem oraz gałęzie nieosiągalne i poza zakresem.
Zrzuty z Chromium (krótki i długi tekst w dwóch rozmiarach): piksele web i portu identyczne w 4 z 4 par; `pointer-events: none`, `z-index` 320, ten sam prostokąt. Różnic obrazu brak. Tło to jednolity kolor zamiast mapy; po stronie weba uruchomiony jest wycięty z `main.ts` kod toastu, nie cała gra.

## TESTY

Przed (baza):
- `cargo test --features gpu3d --lib`: 381 zaliczonych, 0 błędów, 11 pominiętych.
- `node --test` dla `frontend-v2/src`: 553 (552 zaliczone, 1 pominięty).

Po:
- `cargo test --features gpu3d --lib`: 389 zaliczonych, 0 błędów, 11 pominiętych.
- `node --test src/**`: 560 (559 zaliczonych, 1 pominięty); `tools/*.test.mjs`: 207 (203, 4 pominięte).
- `cargo clippy --all-targets -D warnings` z cechą i bez: czyste; `cargo fmt --check`, `git diff --check`: czyste.
- `npm run typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`: zielone.
- `rust-port/i18n`: `cargo test --locked --all-targets`: 6 zaliczonych.
- `node tools/bramki-przed-push.mjs --base 84bef022…`: kod 0, „szybkie bramki zielone”. Z długich uruchomiłem osobno testy node frontu, testy i18n i clippy. `bridge-contract-cjs` NIE URUCHOMIONO (`lib.rs` bez zmian); zrobi CI.
- `check-new-code-en.mjs --base 84bef022… --head HEAD`: 0 trafień, kod 0 (10 ostrzeżeń: nazwy pól silnika i tekst pinu).

Test przez prawdziwą pętlę i silnik (`map_click.rs`): odrzucone kliknięcie wysłane jak ze strony okna → `handle_cmd` → prawdziwy silnik → `send_to_main` → komunikat. Obejmuje pierwsze miasto, marsz, atak, mgłę, oblężenie, marsz bez ruchu i zastępowanie komunikatu.

Czerwienienie po cofnięciu (mutacje, cofnięte przez kopię pliku):

| Mutacja | Wynik |
|---|---|
| brak wysłania w `send_to_main` | 5 testów czerwonych |
| brak komunikatu z odmowy silnika | 3 czerwone |
| brak komunikatu „poza mapą” | 1 czerwony |
| brak komunikatu marszu bez ruchu | 1 czerwony |
| strona nie rysuje (`hint.update`) | 5 czerwonych |
| strona nie zgłasza prostokąta | 1 czerwony |
| nowy komunikat nie kasuje timera | 1 czerwony |
| `pointer-events: auto` | 1 czerwony |

## Próbne scalenia (`git merge-tree`)

- `claude-wip/d2-pixelratio` (`e85cabe357`): czyste.
- `claude-wip/d2-esc-nakladki` (`3a33b66015`): czyste.
- `claude-wip/d2-warstwa-c`: lokalnej gałęzi już nie ma. `origin/rust-port-wip/claude-d2-warstwa-c-fc` (`a9618b9a04`) i śledzony `origin/rust-port-wip/civ3-claude-20261220` (`e7d9bbd981`, bez świeżego fetch): jeden konflikt, `battlePanels/page.ts`, 5 miejsc, po obu stronach same dodatki.

Rozwiązanie dla integratora: zachować obie strony. W `report()` po linii z `layer.shown()` zostaje `panels.push(...hint.shown());`, w `draw()` dwie linie `hint` przed blokiem `if (news.battle !== undefined)`. Sprawdziłem to na próbnym scaleniu z wip (usuniętym po próbie): 52 testy node (47 zaliczonych, 5 pominiętych), w tym dodany na próbę „bitwa z warstwą, potem komunikat”; `cargo test … -- map_click hint battle_layer`: 42 zaliczone, 1 pominięty. Próba była na commicie `face0eb4c3`, który różni się od końcowego tylko zrzutami.

## Uwagi i ograniczenia

1. BRAK ŹRÓDŁA: komunikaty panelu oblężenia (port nie ma panelu, D2-75) i „jednostka zaokrętowana” (stan nie ma `embarked`).
2. Na Waylandzie nie ma okna nad mapą 3D (ograniczenie z D2-52A), więc komunikatu tam nie widać. Natywne okno i Windows: NIE_ZMIERZONO (także brak fokusu i przepuszczanie myszy w prawdziwym oknie; sprawdzone tylko prostokąt bez wejścia i style).
3. Pierwszy komunikat w sesji tworzy okno warstwy (jak pierwsza bitwa), więc może pojawić się z opóźnieniem na start webview; czas liczy się od narysowania. NIE_ZMIERZONO.
4. Dwa miejsca czytają teksty silnika: powód odmowy pierwszego miasta (prywatne stałe w `first_city.rs`) i status „Marsz przerwany: …”. Zmiana tych tekstów w silniku zaczerwieni test pętli, ale typowany błąd byłby trwalszy (poza allowlistą).
5. Klik w morze lub góry poza oświetlonym kręgiem przed pierwszym miastem generuje mapę na nowo, żeby podać powód jak web (silnik robi to samo przy zakładaniu). Czas NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.
