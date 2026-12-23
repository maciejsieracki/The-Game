STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-FONTY-PARYTET-20261222
GOAL: font plakietek miast i tabliczek jednostek jak web (rodzina, waga, metryki), MAE ROI tekstu po <= przed
ZMIANY/COMMIT: 3a2c480d9392f46eb555a12b4d57f83e6252e13b (claude-wip/r3d-fonty) — rust-port/renderer/tools/web_compare/README.md (sekcja Fonts), dyspozycje/autobot/runs/R-CLAUDE-R3D-FONTY-PARYTET-20261222/wycinki/*.png (7 wycinków web|Rust|diff x4). Brak zmian w src/assets (próba odrzucona).
USTALENIA WEB (pin 07d2fbd72): brak @font-face, fonty systemowe. Nazwa miasta '700 22px Georgia, "Times New Roman", serif' (cityMapStatChip.ts:802), populacja '700 16px Arial…' (:803), GROWTH 700 13px, hover 600 11px, ostrzeżenie bold 11px Arial; sygnet ◆ 'bold 20px "Segoe UI Symbol"…' (:577); cyfry Mocy '900 …px "Segoe UI", Arial' (unitStatPlate.ts:609); emblemat bold 58px Segoe UI Symbol (unitOwnerEmblem.ts:284). Brak letterSpacing i strokeText na etykietach; textAlign/textBaseline jak w porcie.
POMIAR measureText w Chromium web_compare: Georgia stack = Liberation Serif (241.39 = 241.39; DejaVu Serif 307.40); Arial stack = Liberation Sans (189.40); "Segoe UI Symbol" stack = Inter (245.00); 900 "Segoe UI" = 377.17 ≠ Liberation Sans 355.12. Wniosek: Georgia/Arial już zgodne z Rust (map_family). Segoe UI -> Inter wyłącznie przez alias fontconfig tego kontenera (fonts-inter); CI ubuntu-latest go nie ma.
PRÓBA: dołączenie Inter (OFL 1.1, Regular/Bold/Black) dla Segoe UI -> ROI cities/units bit w bit bez zmian (w scenach nie ma glifów Segoe UI) i 20+ FAIL testów fixture Chromium (overlay_web_parity, cityoverlay_web_parity, textmix_chromium, text_scenes, text_metrics, image_scenes…), nagranych wg decyzji D-TXT-1=A. Wycofane.
TESTY: run.sh WEB_COMPARE_SCENES=all PRZED: rc=0, wszystkie 6 scen PASS (terrain rivers fog cities units large). PO = PRZED (brak zmian kodu renderera; z Inter: cities+units rc=0, metryki identyczne). ROI MAE/BAD%/SSIM: city@10,8 0.67/0.25/0.9916; city@12,5 0.66/0.27/0.9910; city@13,10 0.80/0.06/0.9937; unit@10,8 0.30/0.22/0.9872; unit@12,5 0.19/0.20/0.9951; unit@13,10 0.81/0.81/0.9713; unit@15,7 0.78/0.53/0.9673. Progi bez zmian. clippy/fmt/cargo test bez gpu: NIE URUCHOMIONO na końcowym stanie (src bez zmian względem bazy a6f06217e); git diff --check OK.
BLOKADY: brak. Uwaga: resztkowa różnica tekstu to tylko AA krawędzi glifów; największa reszta ROI jednostek = pasek zdrowia (R3D-PASKI-HIGH). Zmiana Segoe UI -> Inter wymaga nowej decyzji właściciela (zmiana D-TXT-1 + przenagranie fixture).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
