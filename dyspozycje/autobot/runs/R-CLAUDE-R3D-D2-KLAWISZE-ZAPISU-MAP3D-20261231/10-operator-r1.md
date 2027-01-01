STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231
GOAL: Ctrl+S i Ctrl+L (Cmd na Macu) w oknie 3D robią dokładnie to co w web (pin 07d2fbd72), jeden raz na naciśnięcie, w tych samych stanach.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Kod i tabela: `ec4d466e2ee3c085871819ec08e13182657e7874` (gałąź `claude-wip/d2-klawisze-zapisu`, baza `739b7ea5b`). Ten raport jest w następnym commicie.

Wzorzec web: `main.ts:44012-44024` (klawisze), `:37512-37527` (szybki zapis do slotu `autosave`), `:26193-26214` (lista albo komunikat „Brak zapisów na tym urządzeniu.”), `:46005` (wczytanie), `game/save-label.ts` (nazwa). Obsługa nie sprawdza `e.repeat`, pól tekstowych ani otwartych ekranów.

Stan PRZED (pomiar w jsdom na prawdziwych `input.js` i `main.ts`): w obu oknach Ctrl+S tylko przesuwał kamerę, Ctrl+L nie robił nic, żadne okno nie wołało `preventDefault`. Main zapisywał i wczytywał wyłącznie przyciskami („ostatni zapis”). Sloty z D3-42 i `ui/saveLoadDialog.ts` nie były zamontowane.

Co zrobiono:
- `public/map3d/input.js`: Ctrl/Cmd+S i L idą do main (S także do kamery, jak w web); `preventDefault` po `key` i po `code` `KeyS`/`KeyL`, żeby webview nie zapisał strony ani nie otworzył paska adresu.
- `gpu3d/window_keys.rs`: `MapKey` niesie `ctrlKey`/`metaKey`; klawisze zapisu przechodzą w każdym stanie pętli (także w bitwie).
- `gpu3d/city_pick.rs`: `loadListShown` wynosi main na wierzch, gdy o listę poproszono z okna 3D.
- `controller/mapWindowKeys.ts`: obsługa klawiszy przed N, z wyjątkiem `KeyF`/`KeyM` jak w web.
- Nowe `controller/saveKeys.ts` (szybki zapis, lista, wczytanie) i `controller/saveLabel.ts` (webowa nazwa zapisu).
- `controller/saveLoad.ts`: `snapshot()` (ten sam `save_game` co przycisk, nie ustawia `busy`, więc nie blokuje N) i `load(text)`. Zapis i wczytanie idą tą samą drogą co przyciski main.
- `main.ts`: montaż klawiszy i listy; wczytanie przez wspólne `showLoaded`, działa też spod kreatora.
- `locales/{pl,en}/session.ftl`; `hintToast.ts` (`white-space:pre-line` dla drugiej linii komunikatu); wpis w `testdata-gen.registry.json` dla `save-keys.json`.
- `runs/<ID>/tabela-klawisze.md`: 25 wierszy stan i klawisz.

## Decyzje wykonawcze (do sprawdzenia przez Evaluatora)

1. „Jeden raz na naciśnięcie” a powtórzenie: web nie czyta `e.repeat` (`:44013`, `:44020`), więc port też nie. Jedno zdarzenie `keydown` (naciśnięcie albo powtórzenie) daje jeden zapis; dwa okna nigdy nie wykonują go podwójnie.
2. Druga prośba o listę, zanim pierwsza się narysuje, jest pomijana (inaczej powstają dwie ramki w jednym oknie).
3. Lista zapisów (`ui/saveLoadDialog.ts`) jest zamontowana pierwszy raz, tylko pod Ctrl+L. Przyciski „Zapisz grę” / „Wczytaj grę” bez zmian; szybki zapis ustawia też ich „ostatni zapis”.

## Dwie zmienione asercje istniejących testów

Obie wymagają teraz dokładnie zachowania z web; żaden test nie został usunięty.
- `main.cameraKeys.test.mjs`: dla Ctrl/Cmd+S `defaultPrevented` ma być `true` (`main.ts:44014`); dla pozostałych klawiszy przesuwu nadal `false`.
- `map3d/map3dInput.test.mjs`: Ctrl+S w sesji klawiszy wysyła dodatkowo dokładnie jedną kopię dla main; test wymaga tej kopii i liczy ją w licznikach.

## TESTY

Nowe:
- `main.saveKeys.test.mjs` (17 testów): prawdziwe `input.js` i prawdziwy `main.ts`, atrapa Rust i plików slotów.
- `window_keys.rs` (4 testy): fixture `testdata/save-keys.json` przez prawdziwą obsługę komendy we wszystkich 8 kombinacjach bitwa/marsz/panel; klawisze nad prawdziwym szturmem w pętli okna; te same komendy co w main na prawdziwym silniku i prawdziwych plikach slotów (`save_game` -> `store_save` -> tura -> `load_save` -> `load_game`, tura wraca); `loadListShown`.

Wyniki:
- `cargo test --features gpu3d --lib` (1.100.1): 402 passed, 0 failed, 14 ignored.
- `cargo clippy --all-targets -D warnings` z cechą `gpu3d` i bez: 0. `cargo fmt --check`: 0. `git diff --check`: 0.
- `rust-port/i18n` `cargo test`: 0 błędów.
- `node --test` wszystkie `*.test.mjs` w `src` i `tools`: 879, 873 pass, 0 fail, 6 skipped.
- `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
- `node tools/bramki-przed-push.mjs --base 739b7ea5b`: szybkie bramki zielone (git-diff-check, i18n-kod-en, frontend-v2-szybkie, newgame-rust-path, ścieżki CI, testdata-gen). Długie i tylko-CI: NIE URUCHOMIONO (`--pelne` nie użyte); `bridge-contract-cjs` NIE URUCHOMIONO.
- `check-new-code-en.mjs --base 739b7ea5b --head HEAD`: 0 trafień.
- `lib.rs` niezmieniony, więc `bridge_contract` nie był wymagany.

Czerwienienie po cofnięciu (mutacje, przywrócone z kopii):
- `input.js` bez klawiszy zapisu: 8 fail; bez `preventDefault`: 1; `mapWindowKeys.ts` bez obsługi: 14; bez modyfikatorów w odtworzeniu: 8; `saveKeys.ts` bez wyniesienia main: 2; bez strażnika podwójnej listy: 1; bez zapisu slotu: 11.
- `window_keys.rs` bez przepustki w bitwie: 2 testy Rust czerwone.

Próbne scalenie (`git merge-tree`, wszystkie bez konfliktów):
- `origin/rust-port-wip/claude-d2-podpowiedzi-fc` (`d050e5928`): czyste; wspólny plik `testdata-gen.registry.json`.
- `origin/rust-port-wip/claude-d2-blokada-okien-fc` (`01c2b0bde`): czyste, brak wspólnych plików.
- `claude-wip/d2-lod-bryly` (`a84f8a9b8`): czyste, brak wspólnych plików.
- `origin/rust-port-wip/civ3-claude-20261220` (`ede04721a`): czyste.

Po scaleniu testów nie uruchamiano.

## BLOKADY

Brak.

## Uwagi (różnice i sprawy poza tematem)

- NIE_ZMIERZONO: natywne okno, Windows, faktyczne blokowanie skrótów przez WebView2, wynoszenie main na wierzch.
- Zapis w bitwie: web pozwala, silnik portu odmawia (DL-SLB-1); gracz widzi „Zapis nieudany: …”. To pozycja D6-46.
- Komunikaty po klawiszu z okna 3D pojawiają się tylko w main (nad oknem 3D nie ma warstwy komunikatów).
- Przy otwartej liście zapisów okno 3D nadal przyjmuje kliki (web zasłania mapę). Poz. 78 obejmuje panel miasta i wybór „miasto czy jednostka?”, nie tę listę: kandydat na osobną pozycję.
- Ekran startowy, Ctrl+S: web zapisuje stan startowy do `autosave`, port nie ma sesji i nic nie robi.
- Cmd+S na Macu: przeglądarka może nie wysłać `keyup` dla S przy trzymanym Cmd, wtedy kamera przesuwa się do zmiany fokusu. Tak działało już przed tym tematem i tak działa web; NIE_ZMIERZONO.
- Webowe „Zapisz grę” z menu pauzy (okno z nazwą sejwu) nadal nie jest zamontowane w porcie.

## NASTĘPNY KROK

Evaluator.
