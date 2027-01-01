STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: Stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.
ZMIANY/COMMIT: oceniony stan 14ddff5f3ff95edd83653404a3732e99ceeb9628 (claude-wip/d1-bitwa-wylom). Final Control nie zmieniał kodu i nie commitował. Jedyny nowy plik to ten raport.
TESTY: w tabeli i w sekcji Bramki.
BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: integracja przez orkiestratora. Wip poszedł dalej (8a8d6d0ba0). `git merge-tree` scala bez konfliktów, ale bramki trzeba uruchomić po scaleniu.
DEPLOY/PUSH: NIE WYKONANO

# Final Control, runda 2

## Orzeczenie per zarzut

1. ODDAL. Scalenie zachowało obie strony i niczego nie osłabiło. Zostaje uwaga 1 (liczba scen w README), która nie blokuje.

## Zarzut 1: kontrola scalenia

- Stan i zakres: merge-base z wip to 3b3a0c000. Poza `rust-port/renderer/tests/**`, `tools/web_compare/**`, `.github/workflows/rust-renderer.yml` i `dyspozycje/autobot/runs/` nie ma żadnego pliku.
- `git show --remerge-diff` dla 14ddff5f3, 7901b50359, e521681e6 i 47fd28770 pokazuje rozwiązania konfliktów jako sumę obu stron. Scalenia 57c635006, 4da8eedaa i bc64ae0c0 nie mają ręcznych zmian.
- Porównanie zbiorów M z unią gałęzi stosu (55a995b494, 21f6304783, 2b57673abd, d93dd555b0, 8d11345032, wip): nic nie zginęło, nic nie doszło i nie ma duplikatów.
  - SCENES 112, lista high w CI 112, ROI_SCENES 109.
  - BOARDS 13, SCENE_QUALITY 15, klucze `__CAM` 15.
  - `CHANGED_OBJECTS_ENV: [&str; 9]` to 8 literałów i `terrain_kinds::ENV`.
- Wszystkie zmienne `WEB_COMPARE_*` z obu stron są w wyniku.
- `battle.rs`: `spoil(s, fallen, flights)` i `rois(..., breached, flights)` mają oba parametry, a w `reference.mjs` i `battle_entry.ts` są wpisy obu stron.
- Progi bez zmian (mae 8, badPct 12, ssim 0.9). `compare.mjs` dodaje tylko opcję `cloudMask: false` per ROI, która mierzy więcej pikseli.
- Sceny dotknięte scaleniem (19: 3 wyłomu, 10 pozostałych bitewnych, 3 terenu, 2 odsłonięcia, `deferred_token`): `run.sh` medium rc 0 i high rc 0.
- Negatywy po scaleniu: 33 przebiegi czerwone, szczegóły niżej.

## Kryteria końca (pomiar na 14ddff5f3)

Dispatch z 0ac03a59b nie zawiera dopisków rund z dodatkowymi kryteriami.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: sceny po wyłomie i rozbitej bramie z ROI na gruz, brakujący odcinek, bramę i wieżyczkę; medium i high rc 0; progi bez zmian | `run.sh` dla `battle_breach_wall`, `_gate`, `_palisade` z `WEB_COMPARE_QUALITY` medium i high: rc 0. ROI: 30 / 20 / 29, wszystkie przechodzą. ROI wyłomu: 10 (`gap@`, `tower@`, `rubble@`), 1 (`gate-gone`), 11. SSIM klatki 0.9843-0.9854 (medium), 0.9894-0.9907 (high). Najgorszy ROI wyłomu 0.9755 (`gap@82`) | spełnione |
| K2: test danych gruzu i ukrytych elementów zgodnych z webem | Porównanie strony (`objects`: hash geometrii, kolor, macierz świata, tylko widoczne; `tilesAfter`) przechodzi w 6 przebiegach. Z `WEB_COMPARE_BATTLE_DATA=1` czerwone: `no-rubble` 29 różnic (11603 / 11575), `wall-kept` 910, `rubble-seed` 28, `gate-kept` 673. `cargo test`: `battle3d_dynamics` 5/0, `battle_playback_siege` 18/0, `battle3d_siege_wall` 4/0 | spełnione |
| K3: negatywy czerwone (brak gruzu, segment nieukryty, brama nieukryta, inne ziarno) | medium i high: `no-rubble`, `wall-kept`, `rubble-seed` (mur) i `gate-kept` (brama) rc 1. medium: `tower-kept` (mur) oraz pięć negatywów palisady rc 1 | spełnione |
| K4: różnice naprawione w rendererze z pomiarem przed i po | `git diff 3b3a0c000 14ddff5f3 -- rust-port/renderer/src` jest pusty. Porównanie obiektów i klatek nie pokazuje różnic, więc nie było czego naprawiać | spełnione (pomiar przed i po bezprzedmiotowy) |
| K5: dotychczasowe sceny medium i high bajtowo identyczne z bazą | Klatki Rust 101 scen wip × medium i high na 3b3a0c000 i 14ddff5f3, sha256: 202/202 identyczne, 0 brakujących | spełnione |
| Reguła przeciw samooszukiwaniu: różnica przed i po wyłomie po obu stronach, klatki obejrzane | Wszystkie ROI wyłomu zmieniają się po obu stronach o co najmniej 5% pikseli (web medium: od 0.086 `rubble@74` do 0.571). Obejrzałem montaż przed i po dla web i Rust (medium): segmenty, wieże i brama znikają, gruz się pojawia, po obu stronach tak samo | spełnione |

Baza K5: baza z dispatchu (ea830e908) jest starsza. Od niej wip zmienił `renderer/src/gpu/session_map.rs` poza tym tematem, więc za bazę przyjąłem wip 3b3a0c000 zawarty w stosie.

Kryteriów niemierzalnych nie ma. Tabeli NAJPIERW z raportu Operatora nie czytałem (katalogu raportów nie czytam). Sam łańcuch wywołań z okna sprawdziłem:
- silnik emituje `TowerDestroyed`, potem `WallBreach` (`engine/src/domain/siege_tactics_loop.rs:8255-8267`);
- okno przekazuje akcje przez `BattleOverlay::push_actions` (`src-tauri/src/gpu3d/battle.rs:328`) do `BattlePlayback` (`renderer/src/battle/playback.rs:1077-1122`);
- etykieta `MUR WYBURZONY!` to w webie element DOM (`battleScene.ts:7814`), więc nie należy do klatki canvas.

## Negatywy scen ze scalenia (medium, jeśli nie podano inaczej)

Wszystkie poniższe skończyły się kodem różnym od 0 na właściwej asercji.

| Scena | Negatyw | Co padło |
|---|---|---|
| `battle_breach_wall` | `DROP_LABEL=wall` | 14 ROI |
| `battle_shots` | `shot-turned`, `shot-flat`, `other-moment` | 12 / 13 / 13 ROI `shot@` |
| `battle_shots` | `DROP_LABEL=shot@arrow` | 6 ROI strzał |
| `battle_shots_siege` | `shot-turned` | 5 ROI |
| `battle_units` | `DROP_LABEL=unit@11`, `wrong-hp` | 2 i 11 ROI |
| `battle_field` | `DROP_LABEL=crown` | 4 ROI |
| `terrain_flat` | `TERRAIN=color:laka=pustynia`, to samo z `ROI_ONLY=1` | porównanie danych; `color@laka`, `height@laka` |
| `reveal_land` | `REVEAL=off` | 13 ROI |
| `reveal_rivers` | `NO_RIVERS=1` | 6 ROI `river@` |
| `deferred_token` | `NO_DIM=1`; `DIM_PLATE=1` (high) | `model@602-604`; `plate@602-604` |

Jeden przebieg z błędnym prefiksem (`DROP_LABEL=arrow:`) zakończył się paniką `no object`. To mój błąd w poleceniu; pokazuje, że strażnik pustego negatywu działa.

## Bramki

Uruchomione przeze mnie:
- `cargo +1.100.1 fmt --check` (renderer i `engine_inputs`): rc 0.
- `cargo +1.100.1 clippy --all-targets -- -D warnings`, bez cech i z `gpu`: czysto.
- `node tools/check-web-compare-high.mjs`: rc 0 (112 / 112 / 0 wyjątków).
- `git diff --check`: rc 0.
- Bramki szybkie `bramki-przed-push.mjs`: zielone m.in. `actionlint`, `i18n-kod-en`, `git-diff-check`, `cargo-locked`, `engine-inputs-clippy`, strażniki web-compare.
  - Czerwona `shellcheck-sledzone`: `.github/scripts/apt-install.sh:33`, SC2337 (shellcheck 0.12.0). Plik identyczny z wip, na wip ten sam wynik.
  - Czerwona `clean-test-binaries-testy`: 77 ok, 8 FAIL. Na wip 3b3a0c000 identycznie; gałąź nie zmienia `tools/`. Prawdopodobnie środowisko (uruchomienie jako root).
  - `frontend-v2-*`: NIE SPRAWDZONO (brak `node_modules`; gałąź nie zmienia frontendu).

Nie powtarzałem (wartości z treści zarzutu): renderer gpu 1028/0, `run.sh all` medium i high 112/112, `cargo +1.88 check`. Testów `src-tauri` i `client` nie uruchamiałem, bo gałąź nie zmienia `src`.

## Uwagi (żadna nie wymaga rundy przed integracją)

1. `rust-port/renderer/tools/web_compare/README.md:181` i `:433` mówią o 104 scenach, a jest ich 112. Scalenie wzięło liczbę z jednej strony. Lista CI i strażnik są poprawne, a na wip ten licznik już wcześniej był nieaktualny (87 przy 101 scenach). Do poprawienia przy okazji: 104 na 112.
2. ROI `rubble@74` sam nie wykrywa braku gruzu: przy `no-rubble` przechodzi z SSIM 0.9024 (medium) i 0.9059 (high), próg 0.9. Negatyw i tak jest czerwony przez `rubble@81`, `@73` i `@82`, a porównanie danych obejmuje każdą stertę.
3. Teza zarzutu o jednej czerwonej bramce szybkiej nie obejmuje `clean-test-binaries-testy`, która jest u mnie czerwona tak samo na wip.

## Sprzątanie

Usunąłem swoje worktree (FC i bazę), `wt-wylom/.target` i katalog roboczy.
