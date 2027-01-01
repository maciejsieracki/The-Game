# R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)

DOMAIN: GAME. Baza: wip 5c4de4b83b. Worktree: d6-zaklad, gałąź claude-wip/d6-zakladanie. Odblokowuje D2-68 (klawisz B).

## GOAL
Silnik sesji Rust zakłada kolejne miasta gracza 1:1 jak web (pin 07d2fbd72, gra/src/main.ts `tryFoundPlayerCityAt` ~16451-16530
i wszystko, co ono woła: canFoundPlayerCityAt, evaluateFoundCityAffordance, resolveFoundCityName, foundCityAt, finalizeCityFounding,
seedCityOwnerDefaults, applyLiveSafeRationForCity, grantPlayerStartUnits tylko dla pierwszego, refreshFog) i wystawia to komendą mostu.

## Kryteria końca
- K1: tabela web -> port dla każdego kroku (plik:linia na pinie); kroki bez odpowiednika w porcie jawnie jako luki z numerem linii.
- K2: komenda mostu (np. `found_city { position }`) z odmowami jak web (powód w kodzie maszynowym + klucz tekstu), koszt Pracy i ludności
  z miasta źródłowego, nazwa, złączenie pól pracy; stan niezmieniony przy odmowie. FoundFirstCity działa jak dotąd.
- K3: porównanie z uruchomionym kodem web (generator jak gen-nauka.mjs, źródło tylko git archive/show pinu) dla dopuszczalności,
  kosztu i wyniku.
- K4: zapis i wczytanie zachowują nowe miasto; testy w rust-port/engine/tests; bridge_contract i TS typy (bridgeTypes.ts) uzupełnione.
- K5: pełne testy silnika, clippy, szybkie bramki zielone.

## Allowlista
rust-port/engine/src/** (bez mapgen i render_frame), rust-port/engine/tests/**, rust-port/engine/Cargo.toml (z generate.py),
src-tauri/frontend-v2/src/controller/bridgeTypes*.ts, src-tauri/src (tylko dopasowania kompilacji nowej komendy), ten katalog runu.
W bridge.rs wyłącznie dodawać (D3 równolegle zmienia BridgeError). Klawisz B i widok robi D2 — nie ruszać. Zakaz gra/.

## Dopisek D6 po rundzie 2 (to nie jest decyzja właściciela)
K3 obowiązuje w całości, także dopuszczalność: porównać canFoundCity (cities.ts) z uruchomionym kodem weba (esbuild na git
archive pinu, jak tests/p6_ekonomia_vectors/gen-ekonomia.mjs lub p6_produkcja_vectors/gen-nauka.mjs): morze, góry, odległość,
miasto-państwo, teren z lasem. Limit miast i granica terytorium: jeśli web je stosuje dla gracza w tej ścieżce, przenieść
1:1 (to część GOAL), o ile port ma potrzebne dane; inaczej jawna luka z plikiem i linią.

## Dopisek D6 po rundzie 5 (decyzja działu wg zasady „1:1 jak web”)
K2: „FoundFirstCity działa jak dotąd” ustępuje zgodności z webem: założenie miasta nie kasuje eksploracji ani przełączników mgły
(web refreshFog, main.ts:13475, dokłada odkryte heksy). Zmiana z rundy 1 zostaje (wariant a). Final Control potwierdza w kodzie
weba na pinie; jeśli web jednak resetuje, werdykt FAIL.
