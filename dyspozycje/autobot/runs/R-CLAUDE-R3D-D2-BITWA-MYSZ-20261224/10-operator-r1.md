# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224
GOAL: W bitwie okna 3D kółko i przeciąganie myszą poruszają kamerą bitwy tak samo jak w web, a kamera mapy pod spodem się nie rusza.

## ZMIANY/COMMIT

Commit kodu: `bef76b1653dcd7dd7338c7ac2df6220c19a34967` na `claude-wip/d2-bitwa-mysz`. Ten raport jest w następnym commicie. Wszystkie pliki są z allowlisty.

- `battle_camera.rs`: mysz trafia do gotowych funkcji renderera (`DragPan`, `BattleView::on_wheel`). Lewy, środkowy i prawy przycisk przesuwają pole od pierwszego piksela. Kółko zbliża do środka obrazu.
- `battle.rs`: rozpoznaje fazę. W rozstawianiu lewy przycisk nie rusza kamery. Po końcu walki kółko i nowe naciśnięcia nie działają, bo w web zasłania je ekran końca.
- `runtime.rs`, dwa miejsca: kamera bitwy dostaje rozmiar i DPI okna, a otwarta bitwa kończy przeciąganie zaczęte na mapie.
- `camera.rs`: tylko komentarz przy `Wheel`.
- `testdata/battle-mouse.json` z generatorem: 23 gesty, każdy przy DPI 1, 1,5 i 2, razem 1215 kroków.
- `input.js`, `map_click.rs` i renderer bez zmian. Wysyłane wiadomości wystarczały, a funkcje renderera zgadzają się z web.

## KRYTERIA

1. PRAWDA. `tabela-mysz.md`.
2. PRAWDA. Krok, kierunek, granice i punkt odniesienia dla obu znaków delty, przy DPI 1, 1,5 i 2.
3. PRAWDA. Kilka położeń i trzy zbliżenia, też w trakcie dojeżdżania zoomu i przy marginesie pola.
4. PRAWDA. Kamera mapy sprawdzona po każdym kroku. Gest przez początek i koniec bitwy sprawdzony w obie strony. Zaznaczenia i podpowiedzi pilnują wcześniejsze testy, nadal zielone.
5. PRAWDA, z opisanymi różnicami (uwagi 1 do 3).
6. PRAWDA. Przeciąganie z trzymaną strzałką daje sumę obu ruchów, jak w web.
7. PRAWDA. Zdarzenie DOM trafia do prawdziwego `input.js` (test node), a te same wiadomości z fixture przez `parse_input` i pętlę okna do kamery (test Rust). Klatka po geście różni się od klatki sprzed niego.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 252 ok, 0 błędów, 6 pominiętych | 257 ok, 0 błędów, 6 pominiętych |
| `node --test` frontu | 589 ok, 0 błędów, 1 pominięty | 590 ok, 0 błędów, 1 pominięty |

Każdy test Rust, który przechodził przed zmianą, przechodzi i po niej (porównane nazwy). Pięć testów jest nowych. W teście nowej sesji podczas pauzy doszło przeciąganie w trakcie, nic z niego nie usunięto. Clippy z `gpu3d` i bez, `cargo fmt --check`, `tsc --noEmit`, `npm run check`, `git diff --check`: bez błędów.

**Web w Chromium 159.** Prawdziwa `BattleScene` z pinu, 858 zdarzeń myszy wysłanych przez przeglądarkę (`isTrusted`), 1215 porównań położenia i odległości kamery: 0 różnic, największe odchylenie 7,1e-15. Port zgadza się z tymi liczbami do 1e-9. `blur` i wyjście kursora były sztuczne, klatki uruchamiane ręcznie, rysowanie wyłączone. Skrypty: `chromium-web-mouse.cjs`, `chromium-web-mouse-entry.ts`.

**Mutacje** (cofane przez kopię pliku), każda czerwienieje:

| Mutacja | Testy, które padły |
|---|---|
| A: mysz nie dochodzi do kamery bitwy (stan sprzed zmiany) | 4: zgodność z web, koniec bitwy w trakcie, szturm, obraz |
| B: przesuwa tylko lewy przycisk | 3: zgodność z web, koniec bitwy w trakcie, szturm |
| C: ruch bez przeliczenia DPI | zgodność z web |
| D: przeciąganie nie zamawia nowej klatki | zgodność z web |
| E: mysz działa pod ekranem końca | zgodność z web, szturm |
| F: bitwa nie kończy przeciągania mapy | przeciąganie mapy przy otwarciu bitwy |
| G: lewy przesuwa w rozstawianiu | zgodność z web |
| `input.js` wysyła tylko znak delty kółka | 2 testy w `map3dInput.test.mjs` |

**Próbne scalenie** (`git merge-tree`), bez konfliktów. Scalonego kodu nie kompilowano:

- D2-55 `claude-wip/d2-panel-miasta` @ `ec96c815e8`.
- Lokalna kopia `rust-port-wip/civ3-claude-20261220` @ `017eafde09`.
- D2-37 jest już w bazie tematu; jego gałąź zniknęła w trakcie pracy.

## UWAGI

1. **Różnica celowa: mapa pod bitwą.** W web przeciąganie zaczęte na mapie przesuwa ją dalej pod otwartą bitwą. Port je kończy, bo wymaga tego kryterium 4.
2. **Różnica celowa: `pointercancel`.** Web go nie obsługuje i pole zostałoby „przyklejone” do kursora. Port kończy przeciąganie.
3. **Błąd web nieprzeniesiony.** Po spłaszczeniu strony canvas web wystaje poza nią, więc czułość przeciągania liczy się od zawyżonej wysokości. Port bierze wysokość okna.
4. **Szturm z generałem.** W web lewy przycisk zaznacza wtedy oddziały zamiast przesuwać pole. Silnik portu nie ma tego trybu (`ManualModeNotPorted`), więc lewy zawsze przesuwa. Temat trybu ręcznego musi zmienić stałą `manual` w `battle_camera.rs`.
5. **Baza testów.** Pierwszy pomiar PRZED przerwano, bo czekał na blokadę, gdy kod był już zmieniany. Wynik w tabeli pochodzi z osobnego worktree na commicie dispatchu; worktree usunięto.
6. **Stopka commita.** Dispatch chciał wiersza bez nazwy modelu. Ustawienia sesji nakazują `Co-Authored-By: Claude Opus 5.6`, a ustąpić mogą tylko poleceniu użytkownika, więc użyto tej wersji.
7. **NIE_ZMIERZONO:** prawdziwe okno Tauri (zakaz uruchamiania). Dotyczy to zwłaszcza puszczenia przycisku poza oknem i wartości `deltaY` w WebView2 i WebKitGTK.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
