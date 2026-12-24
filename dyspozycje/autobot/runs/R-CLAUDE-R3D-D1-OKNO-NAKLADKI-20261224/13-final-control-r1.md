# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES (uwagi nie wymagają poprawki przed integracją)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224
GOAL: okno map3d rysuje szlaki handlowe, zasięg kultury i religii, okolicę miasta z plonami i pola robotników z tych samych danych i w tej samej kolejności co web.
ZMIANY/COMMIT: 8e1f10ec31dbf85f4e73a5d9ee24a7ef65759fa8 (baza 7f1d495c7, merge-base zgodny; po drodze tylko commit dispatchu df53fe5a1). 13 plików, +1291/-97. FC niczego nie zmienił ani nie commitował.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Zakres

`git diff --name-only 7f1d495c7 HEAD`: wszystko w allowliście. Wyjątek co do litery: `rust-port/renderer/src/gpu.rs` (7 linii: deklaracja modułu i reeksport), którego wzorzec `src/gpu/**` nie obejmuje. To plik główny modułu `gpu`; bez niego wymagany w kryterium 1 eksport nie istnieje. Uwaga, nie wada.
`compare.mjs` (progi), `gra/`, engine, view-model i client: 0 zmienionych plików. `git diff --check`: rc=0.

## Kryteria końca (pomiar na świeżym worktree 8e1f10ec3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Wspólny eksport, używa go okno i web_compare | Odczyt kodu: `gpu/map_overlays.rs` (`map_overlay_batches`, `map_overlay_sprites`). Okno: `scene.rs` `extend_map_overlays` i `map_overlay_labels` przez `MapOverlayCache`, który woła te dwie funkcje. `gpu_web_compare.rs`: sceny culture_religion_range, city_okolica, worker_fields i trade_routes wołają te same funkcje; dawne ręczne składanie usunięte | spełnione |
| 2a. Każda z pięciu nakładek na liście, gdy jest w klatce, i żadnej, gdy jej nie ma | `cargo test --features gpu3d --lib` w src-tauri: 205 passed, 0 failed, 5 ignored; w tym `window_draws_each_map_overlay_of_the_frame` i `window_frame_shows_the_map_overlays` (piksele klatki offscreen: kultura 10095, religia 27098, szlaki 338, robotnicy 252 zmienione) | spełnione |
| 2b. Kolejność jak w webie | `window_map_overlays_keep_the_web_draw_order` zielony (`draw_order` na pełnej liście okna: zasięg, granice, szlak, obrys i odznaka miasta, ikona robotnika, etykieta plonu). Jednostki: sprawdzone, że nakładki leżą poza zakresem jednostek na liście; o kolejności decyduje renderOrder, ten test nie porównuje jednostek osobno | spełnione |
| 2c. Testy czerwienieją po odpięciu każdej nakładki z osobna | 7 mutacji, każda z `cargo test --features gpu3d --lib window_`: kultura, religia, okolica: po 3 FAILED; szlaki, robotnicy: po 4 FAILED; odpięcie `extend_map_overlays` i `map_overlay_labels` w `scene.rs`: po 4 FAILED (rc=101 w każdej) | spełnione |
| 3a. Odświeżenie po zmianie stanu, brak przebudowy przy kamerze i najechaniu | `window_map_overlays_are_rebuilt_only_on_a_change` zielony (liczniki grup i partii stałe przy równej klatce, zoomie i ruchu kamery; zmiana szlaku i samej mgły widoczna na liście); `overlay_groups_are_built_once_for_unchanged_frames` zielony. Klient używa tej samej pamięci w `present_ref` (`client/src/lib.rs:825`) | spełnione |
| 3b. Czas listy 168x120 przed i po | `cargo test --release ... window_overlay_cost -- --ignored --nocapture`, tabela niżej | spełnione (zmierzone przez FC) |
| 4a. Scena trade_routes, PASS medium i high | `run.sh`, medium: MAE 0.23, SSIM 0.9906, najgorszy ROI 0.9363 (route_lad#2); high: 0.66, 0.9878, najgorszy ROI 0.9467 (route_lad#6). 14 ROI (7 na szlak) PASS | spełnione |
| 4b. checkDrawOrder | W obu jakościach: overlaps 13, wrong 0, webOnly 0, ambiguous 0 | spełnione |
| 4c. Negatyw brakującego szlaku | `WEB_COMPARE_DROP_INDEX=0`: rc=1, 7/7 ROI FAIL; `=1`: rc=1, 6/7 ROI FAIL; tak samo w medium i high | spełnione |
| 4d. Progi bez zmian, lista high CI i README | `compare.mjs` bez zmian (8 / 12 / 0.9); `trade_routes` na końcu listy high w `rust-renderer.yml`, liczby 44, sekcja w README zgodna z pomiarem | spełnione |
| 5. Dotychczasowe klatki identyczne bajtowo | Klatki Rust z osobno zbudowanej bazy 7f1d495c7 i z 8e1f10ec3 porównane `cmp`: medium 43/43, high 43/43 identyczne | spełnione |

Niemierzalne przez FC:
- Kryterium 6 (oraz obecność pomiaru z 3b w raporcie) dotyczy treści raportu Operatora, a FC ma zakaz czytania katalogu raportów. Treści nie oceniam. Luki ustaliłem sam z kodu, niżej.

### Czas (mediana z 21, release, ms; maszyna obciążona innymi tematami)

„Przed" = adapter z bazy bez pamięci grup i lista okna bez nakładek.

| klatka | składanie równej klatki przed / po | lista obiektów przed / po | sprite'y na klatkę przed / po |
|---|---|---|---|
| bez nakładek | 16.58 / 14.48 | 19.49 / 17.38 | 0.08 / 0.07 |
| nakładki świata (2 x 600 heksów, 40 szlaków, 400 robotników) | 15.82 / 15.60 | 18.01 / 18.62 | 0.08 / 1.80 |
| panel miasta | 28.31 / 16.89 | 18.73 / 20.35 | 0.08 / 0.35 |

Różnice około 2 ms w wierszu bez nakładek to szum pomiaru. Realny koszt: 1.8 ms na klatkę przy 400 ikonach robotników.

### Czego brakuje, żeby gracz zobaczył nakładki (kryterium 6, ustalenie FC)

- Kultura i religia: silnik wysyła `None` na sztywno, `rust-port/engine/src/domain/render_frame.rs:1106-1107`.
- Szlaki: pusta lista, `render_frame.rs:1109` i wpis luki `:356`.
- Okolica z plonami: `None`, `render_frame.rs:1121`.
- Pola robotników: pusta lista, `render_frame.rs:1123`, luka `:285` (zależność #310 EKONOMIA-STAN).
- Sterowanie: `RenderClient::set_map_ui` (`rust-port/client/src/lib.rs:581`) nie ma wywołania w `src-tauri/src`, więc okno nie dostaje przełączników ani stanu otwartego panelu miasta.

Działu odpowiedzialnego nie orzekam. Wniosek: rysowanie jest dowiedzione na klatce z DTO; w dzisiejszej sesji gracz żadnej z pięciu nakładek nie zobaczy. Opis commita mówi to wprost.

TESTY:
- renderer: fmt rc=0; clippy bez cech i z `gpu` rc=0; test bez cech 840 passed, 0 failed; test z `gpu` 966 passed, 0 failed, bez SKIPPED.
- `run.sh all` medium rc=0 i high rc=0, po 44 sceny PASS.
- Negatywy: trade_routes jak wyżej; `WEB_COMPARE_DROP_OBJECT=1` dla culture_religion_range, city_okolica i worker_fields: wszystkie FAIL zgodnie z oczekiwaniem, w medium i high.
- `check-reference.sh` rc=0 (pierwsze wywołanie FC miało rc=1 z powodu brakującego drugiego argumentu; powtórzone poprawnie).
- src-tauri `--features gpu3d --lib`: test 205 passed; clippy `-D warnings` rc=0.
- actionlint 1.7.12 rc=0; `git diff --check` rc=0.

UWAGI (bez poprawki przed integracją):
- `gpu.rs` poza literą allowlisty (wyżej).
- ROI `route_morze#1` nie wykrywa braku szlaku morskiego; jawnie opisane w README, pozostałe 6 z 7 wykrywa.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree FC, worktree bazy, pliki robocze i `.target` usunięte.
