# DOPISEK DO DISPATCHU r2 (dział D3, 2026-12-24 23:00 UTC; obowiązuje wszystkie etapy od Obrony r2)
Blokada 1 z 14-operator-r2.md rozstrzygnięta: limit 500 000 B zostaje, a overlays.workerFields ma być pakowane.
- Allowlista rozszerzona o: src-tauri/src/render_payload.rs i jego testy, dekoder src-tauri/frontend-v2/src/rendering/renderPayload.ts z testami, wspólne wzorce kodera i dekodera, src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs (argument tryT, zgoda), rust-port/engine/src/domain/city_panel.rs (tylko komentarz o D6-29) oraz spację na końcu linii 86 w runs/R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223/14-operator-r2.md.
- Sposób: grupowanie według właściciela z indeksami heksów, jak territory; kolejność pól po odczycie taka sama jak dziś, jeśli ma znaczenie dla obrazu (dowód). Zmiana układu = nowy numer układu, stary jest odrzucany jawnym błędem, a komentarze o numerze układu w rust-port/renderer/src/session_map/mod.rs i src/main.ts są aktualne.
- Kryterium: koder → dekoder daje te same workerFields co przed pakowaniem (test na stanie z wieloma właścicielami i pustym), wszystkie 13 testów payload_limit zielone, największy rozmiar i zapas w raporcie. Limitu i testów limitu nie zmieniać.
- Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
Obrona robi to w tej rundzie. Jeśli Evaluator zakończył bez Obrony, poprawka jest zadaniem Operatora w rundzie 3.

## DOPISEK 2 (23:45 UTC)
Final Control D3-34 zmierzył na bazie e94f98f97 (wip + 05a3b8b66 + 34e79a665) pięć czerwonych testów `cargo test --features gpu3d` w src-tauri: own_city_opens_its_panel…, a_march_under_the_city_panel…, hover_textures_are_kept…, window_draws_each_map_overlay…, window_labels_plates… (objawy: „worker:126,62”, 4 zamiast 5, brak nakładki). Wip 7ba1ad185 miał gpu3d 284/0, więc podejrzane są gałęzie D3 (prawdopodobnie pola robotników z D3-36).
- Bramka dodatkowa: pełne `cargo test --features gpu3d` w src-tauri na scalonym drzewie, nie samo check. Czerwone testy porównaj z wip 7ba1ad185.
- Dla każdego czerwonego ustal, czy zmieniła się prawda (pola robotników są teraz rysowane jak w webie, więc test ma nowe oczekiwanie), czy jest regresja w kodzie. Allowlista rozszerzona o src-tauri/src/gpu3d/** wyłącznie dla tych testów i ich danych; zmiana kodu okna tylko, gdy jest dowód regresji, opisana w raporcie. Asercji nie osłabiać.

## DOPISEK 3 (2026-12-25 01:00 UTC, warunek orkiestratora)
Każda zmiana oczekiwania testu albo danych testowych gpu3d (pola robotników widoczne domyślnie, miasto gracza nie jest miastem-państwem i jest stolicą) ma w raporcie odnośnik plik:linia do weba na pinie 07d2fbd72. Bez osłabiania asercji.
