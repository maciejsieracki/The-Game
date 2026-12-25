# Raport Operatora, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224
GOAL: Jednostki na mapie mają w oknie kolor właściciela i obwódkę relacji z DTO sesji, tak jak w webie, także po zmianie relacji i właściciela.

Bramka klienta, która zatrzymała rundę 1, jest zielona (293/0), a pozostałe bramki z dispatchu też przeszły. Dwie rzeczy wymagają uwagi:

- **Scalenie z najnowszym wip da konflikty.** Baza rundy (wip `2138cebab`) scala się czysto, ale wip poszedł dalej i na `b85e55d53` konfliktują 4 pliki (uwaga 1).
- **Cienki margines `ring@0#right` w medium zostaje:** SSIM 0.9063 przy progu 0.90. Przyczyna jest zmierzona, lepszego ROI nie znalazłem.

## ZMIANY/COMMIT

Commit `ccc4a4bd1d1a4d5216f0e7dcd6c94a118a227b00` na `claude-wip/d1-jednostki-kolor`, baza `f7ef1d620`, 3 pliki z allowlisty:

- `rust-port/client/tests/engine_bridge_renderer.rs`: łatka z rundy 1 bez zmian.
- `rust-port/client/src/lib.rs`: tylko komentarz.
- `rust-port/renderer/tools/web_compare/README.md`: przyczyna cienkiego marginesu i sprawdzone warianty ROI.

Kod renderera i testy web_compare są takie jak w rundzie 1.

## Kryteria rundy 2

**R2-1, spełnione.** Test sprawdza obwódkę `Own` i kolor `0x8b1a1a` gracza z DTO oraz to, że obie wartości różnią się od zapasowych. Mutacja (scena budowana od nowa przy każdej klatce, `client/src/lib.rs`) daje FAIL już przy pierwszej zmianie stanu: reguły obiektów mapy znikają. Mutację cofnąłem z kopii pliku.

**R2-2, spełnione.** `run.sh all`: 49 z 49 scen PASS w medium i w high, rc 0. Klatki 48 dotychczasowych scen są identyczne bajtowo z klatkami zbudowanymi z `2138cebab` w osobnym worktree, w obu jakościach.

**R2-3, spełnione z zastrzeżeniem.** `node tools/bramki-przed-push.mjs --base 2138cebab`: 5 zielonych, 0 czerwonych, rc 2 (wynik niepełny), bo na ścieżce nie ma actionlint. Lista niżej.

**R2-4, przyczyna potwierdzona, ROI bez zmian.** W `ring@0#right` 11 z 625 pikseli różni się o więcej niż 8 poziomów. Wszystkie leżą na granicy ciemnego pola jednostki i jasnego pola obok: web (118, 165, 62), port (53, 115, 28). Żaden piksel obwódki się tak nie różni. Granica pola biegnie pod miejscem czerwonej obwódki, więc ROI obejmujące obie obwódki zawsze ją zawiera. Sprawdzone warianty:

| Wariant | Wynik |
|---|---|
| 8x8 na zewnętrznym brzegu obwódki właściciela | bez granicy pola, najgorszy SSIM 0.972 (high), ale zamiana relacji przechodzi u dwóch z pięciu właścicieli (pokój, brak kontaktu) |
| 8x8 o ćwierć drogi bliżej czerwonej obwódki | zamiana relacji wykryta u wszystkich pięciu, ale `ring@0#right` spada do 0.4200, FAIL |
| Gracz na innym heksie, trzy odległości kamery | ten sam efekt przechodzi na inną obwódkę: od FAIL 0.8082 do PASS, przy 8.75 najgorsze ROI obwódki 0.9304 |

Odległość 8.75 dałaby większy zapas, ale byłby to wybór szczęśliwego położenia, a nie usunięcie przyczyny, więc jej nie wziąłem. Progi bez zmian.

## Negatywy sceny `owner_colors`

Wszystkie rc 1 w obu jakościach. Kolor zapasowy i zła relacja są zmierzone na końcowych ROI i zgodne z tabelą w README tam, gdzie je porównałem (`ring@0#right`). Medalion następnego właściciela i brak pierwszej jednostki zmierzyłem w tej rundzie przy próbnych ROI obwódek 8x8. ROI modelu, ramki i medalionu były wtedy takie jak w commicie, i to one dały FAIL (medaliony SSIM 0.38-0.84, 6 z 6).

## TESTY

| Bramka | Wynik |
|---|---|
| client `cargo test` | 293 / 0 |
| client clippy `-D warnings`, fmt | rc 0 |
| renderer `cargo test` bez cech | 850 / 0 (2 ignorowane) |
| renderer z `gpu`, `--test-threads=1` | 988 / 0 (3 ignorowane), bez pominięć GPU |
| renderer clippy (oba), fmt | rc 0 |
| `run.sh all` medium i high | rc 0 i rc 0, po 49 scen |
| `check-reference.sh` | rc 0 |
| src-tauri clippy `--all-targets` z `gpu3d`, fmt | rc 0 |
| src-tauri `test --lib` z `gpu3d` | 263 / 0 (8 ignorowanych) |
| Rust 1.88 `check --all-targets`: src-tauri z `gpu3d`, renderer z `gpu`, client | rc 0 |
| actionlint 1.7.12 (zbudowany lokalnie, bez shellcheck) | rc 0 |
| `git diff --check 2138cebab` | rc 0 |

Skrypt `bramki-przed-push`, czego nie sprawdził:

| Pozycja | Stan |
|---|---|
| actionlint | uruchomiony osobno, rc 0; bez shellcheck, którego tu nie ma |
| client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy | długie, pominięte przez skrypt; te same crate'y sprawdzone ręcznie, tabela wyżej |
| `rust-renderer.yml`, `msrv.yml` | tylko CI; web_compare i Rust 1.88 dla trzech crate'ów sprawdzone ręcznie |
| **bridge-contract-cjs** | **nieuruchomiony**: kompiluje sondę powłoki Tauri, około 20 min; zostaje dla CI |
| **`tauri-gpu3d.yml` (e2e), `tauri-windows.yml`, `tauri-windows-check.yml`** | **nieuruchomione**: wymagają uruchomienia powłoki albo Windows |

## Uwagi

1. **Konflikty z wip `b85e55d53`:** `rust-renderer.yml`, `gpu_web_compare.rs`, `README.md` i `run.sh` w web_compare. Wip dodał sceny `relief_objects`, `galley`, `herd_oasis` i `roads`. Obie strony dopisują do tych samych list, sekcji i liczników, więc trzeba zostawić oba dopiski i poprawić liczbę scen. Po scaleniu trzeba powtórzyć `run.sh all`. Nie scalałem, bo bazą rundy jest HEAD gałęzi.
2. **Ryzyko dla CI:** inna wersja Mesa albo SwiftShader może przesunąć wiersz granicy pola i zaczerwienić `ring@0#right` w medium. README mówi, gdzie wtedy patrzeć.
3. Uwagi 3-6 z rundy 1 nadal obowiązują: tło ramki mocy (możliwy związek z poz. 38), własny fotel oznaczony w DTO jako miasto-państwo (D3), brak barbarzyńców w `owners[]`, `webOnlyAllowed` w negatywie relacji.
4. Kosztu klatki na 168x120 nie mierzyłem ponownie, bo kod renderera z tego tematu się nie zmienił; obowiązuje pomiar z rundy 1.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator; przed integracją scalenie z aktualnym wip (uwaga 1).
DEPLOY/PUSH: NIE WYKONANO
