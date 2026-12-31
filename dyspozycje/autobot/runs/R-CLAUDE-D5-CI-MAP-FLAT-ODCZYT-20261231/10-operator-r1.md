STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231
GOAL: Ustalić, od którego commita scena map_flat przekracza próg w CI „Web vs Rust screenshot comparison” i dlaczego; raport dla D1.
ZMIANY/COMMIT: Katalog runu: `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231/` (WNIOSEK.md, 10-operator-r1.md). Zero zmian kodu, progów i `gra/`. Commit w worktree tematu (gałąź claude-wip/d5-map-flat), SHA podany w odpowiedzi orkiestratora.
TESTY: K4: `git diff --check` na plikach runu (wynik w sekcji „Bramki” poniżej). Pomiar PRZED: nie dotyczy (brak zmian kodu). Pomiar PO: liczby z logów CI pobranych przez `gh run view --log --job` (dla 55 ostatnich zakończonych przebiegów `rust-renderer.yml` oraz 200 przebiegów do ustalenia zakresu). Lokalne odtworzenie NIE wykonano (patrz BLOKADY).
BLOKADY: (1) Lokalne odtworzenie sceny nie zostało wykonane: pełna ścieżka wymaga buildu bundla web (`build-web.sh`), `cargo test` z feature gpu oraz Chrome + lavapipe, co w tej rundzie przekracza budżet czasu i dysku wspólnego; dowód pochodzi z logów CI. (2) Mechanizm („dlaczego”) nie jest potwierdzony; poniżej podano hipotezę, nie dowód.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje liczby z logów (`/tmp/claude-0/s/978716030049/scratchpad/d5logs/`, tabela `table.txt`, `all200.txt`). Jeśli D1 chce mechanizmu, runda 2: lokalne odtworzenie `WEB_COMPARE_SCENES=map_flat` w `tools/web_compare/run.sh` (quality medium) na commitach 2fd3147c23 i e1ca975238-zakres, z dowodem różnicy web/Rust w ROI zloze_sol@16,7#1.
DEPLOY/PUSH: NIE WYKONANO

## K1. Tabela przebiegów (skrót; pełna tabela w scratchpad d5logs/table.txt)

Wynik sceny `map_flat` (krok medium, referencja SwiftShader), próg SSIM ROI >= 0.9.

| Run | Gałąź | Commit | Data (UTC) | Wynik map_flat medium | Najgorszy ROI (SSIM) |
|---|---|---|---|---|---|
| 52797489958 | claude-d3-kontakty-dyplomatyczne-fc | da92c6d1d5 | 2026-12-30 17:00:11 | scena nieobecna na liście (zielony) | - |
| 52797676411 | claude-d1-scena-zloza-ulepszenia-fc | 76a9f610dd | 2026-12-30 17:01:06 | FAIL (ROI x1) | zloze_sol@16,7#1 (0.8906) |
| 52810260896 | civ3-claude-20261220 (wip) | fa4c965b59 | 2026-12-30 18:11:50 | FAIL | zloze_sol@16,7#1 (0.8906) |
| 52812797354 | claude-d1-scena-bitwa-jednostki-fc | b8fcac2afb | 2026-12-30 18:26:15 | FAIL | zloze_sol@16,7#1 (0.8906) |
| 52863553585 | civ3-claude-20261220 (wip) | 62a2ddbdfd | 2026-12-30 23:38:09 | FAIL | zloze_sol@16,7#1 (0.8906) |
| 52876307122 | claude-d5-fixtures-fc | 641d0eda3d | 2026-12-31 01:09:30 | FAIL | zloze_sol@16,7#1 (0.8906) |

Ostatni zielony przebieg na wip civ3: 52791791103, 2026-12-30 16:28:17, e1ca975238 (scena nieobecna, wynik zielony).

Obserwacje z logów:
- Krok medium, scena map_flat, run 52797676411: `ROI zloze_sol@16,7#1 [367,185 20x22] MAE=0.31 RMSE=5.05 BAD%=0.45 SSIM=0.8906 (px=440) → FAIL`. Frame PASS, reference PASS, całość ROI FAIL.
- Ten sam ROI w kroku high tego samego przebiegu: `MAE=0.83 SSIM=0.9508 → PASS`.
- We wszystkich 21 przebiegach, w których scena występuje na liście, najgorszy ROI to ten sam `zloze_sol@16,7#1` z identyczną wartością SSIM 0.8906.
- W 55 ostatnich zakończonych przebiegach każdy przebieg z `map_flat` na liście jest czerwony; każdy zielony (poza anulowanymi) nie ma sceny na liście.

Pierwszy czerwony: 52797676411 (2026-12-30 17:01:06 UTC, 76a9f610dd). Najstarszy przebieg w oknie 200 ostatnich przebiegów, którego commit zawiera 2fd3147c23, jest tym samym przebiegiem.

## K2. Zakres commitów i wskazany commit

Wskazany commit: **2fd3147c23** („R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224: sceny złóż i ulepszeń, runda 1”, 2026-12-25 00:23 UTC).

Dowód (korelacja ancestry, bez odtworzenia lokalnego):
- 2fd3147c23 jest przodkiem wszystkich 21 czerwonych przebiegów z listą zawierającą scenę.
- 2fd3147c23 nie jest przodkiem żadnego zielonego przebiegu z 200 ostatnich (zielone mają scenę nieobecną na liście).
- Na wip civ3 zakres między ostatnim zielonym e1ca975238 a pierwszym czerwonym fa4c965b59 zawiera 23 commity nie-merge; 2fd3147c23 wchodzi tam przez merge gałęzi D1 (fa4c965b59 = merge „origin/rust-port-wip/civ3-claude-20261220 into HEAD” na gałęzi D1).

Zmiany w plikach renderera, web i progach w 2fd3147c23 (wg `git show --stat`):
- `.github/workflows/rust-renderer.yml` (lista scen kroku high, komentarze; progi kroku nieruszone w opisie commita),
- `rust-port/renderer/tests/gpu_web_compare.rs` (+79),
- `rust-port/renderer/tests/gpu_web_compare/catalog.rs` (+401: cztery nowe sceny map_flat, map_flattened, map_hills, map_mountains z 62 obiektami i ROI),
- `rust-port/renderer/tests/gpu_web_compare/models.rs` (widoczność funkcji `pub`),
- `rust-port/renderer/tools/web_compare/entry.ts` (+23: web-side `syncImprovementDecorForHex` wywołany w `addMapObjects`),
- `rust-port/renderer/tools/web_compare/run.sh` (+6), `README.md`.

Niezgodność z deklaracją commita: opis 2fd3147c23 twierdzi, że „brak każdego z nich czerwieni bramkę w medium i high”. CI w kroku medium czerwieni map_flat we wszystkich 21 przebiegach. Komentarz w workflow podaje wynik tylko dla high (worst ROI 0.9149 zloze_zelazo@15,7), nie dla medium.

## K3. Stan na aktualnym wip i wniosek dla D1

- origin/rust-port-wip/civ3-claude-20261220 wskazuje 6910d8b446; zawiera 2fd3147c23. Ostatni przebieg tej gałęzi w API to 62a2ddbdfd (2026-12-30 23:38, FAIL). Dla 6910d8b446 API nie zwróciło przebiegu.
- Hipoteza mechanizmu (NIEPOTWIERDZONA): różnica dotyczy ROI złoża soli na hexie 16,7 (20x22 px, 440 px). Zmiana web-side w entry.ts (`syncImprovementDecorForHex`) i nowe obiekty sceny mogą zmieniać referencję medium (SwiftShader) inaczej niż high (llvmpipe, MSAA). Różnica między medium (0.8906) a high (0.9508) na tym samym ROI jest zgodna z tą hipotezą, ale nie dowodzi jej.
- Reguła anty-samooszukiwania: zbieżność w czasie i ancestry nie są dowodem przyczyny. Dowodem przyczyny byłoby lokalne odtworzenie: zmiana wyniku przy cofnięciu tylko zmian z 2fd3147c23 (np. wyłączenie wpisu map_flat z listy lub revert entry.ts w odtworzeniu) albo porównanie referencji medium i high dla hexa 16,7.

Propozycja dla D1 (bez zmian w kodzie w tej rundzie):
1. Nie traktować map_flat jako regresji renderera w ogólności; problem jest zlokalizowany w scenie wprowadzonej przez 2fd3147c23 i ROI zloze_sol@16,7#1 w kroku medium.
2. Rozstrzygnąć, czy próg/ROI medium dla tej sceny ma być poprawiony (wymaga decyzji właściciela i nowej rundy z dowodem), czy scena ma wejść do listy high-only (wymaga decyzji, bo workflow mówi o medium i high).
3. Runda 2 (jeśli zlecone): lokalne odtworzenie na 2fd3147c23 z dowodem różnicy web/Rust w ROI.

## K4. Zakres i bramki

- Allowlista: wyłącznie katalog runu. Brak zmian w `gra/`, kodzie, progach i workflow.
- `git diff --check` na plikach runu: wykonane przed commitem, bez błędów (zob. wynik w odpowiedzi orkiestratora).
- Worktree tematu nie został usunięty. Cargo nie uruchamiano, więc `CARGO_TARGET_DIR` nie powstał i nic nie wymaga usunięcia.
- Brak merge, push, PR i deployu.
