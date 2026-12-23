# R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223 — dispatch (runda 1)

DOMAIN: GAME (renderer 3D) · MODEL: OPUS low wszystkie etapy · BAZA: tip rust-port-wip/civ3-claude-20261220
Przejęte z rejestru działów: D1 pozycja 18 (przeniesiona do orkiestratora, D1 jej nie robi).

## GOAL
Wszystkie modele cudów, które web (pin 07d2fbd72, gra/src/**) stawia na mapie, są w Rust rysowane tak samo: kształt, kolory, skala, pozycja, cienie. Dowód: scena web_compare `wonders` z ROI na każdym cudzie w jakości medium i high.

## Kryteria końca
1. Inwentarz cudów z modelem na mapie w pinie (plik:linia) vs renderer Rust: brakujące albo różne.
2. Scena `wonders` w tools/web_compare i gpu_web_compare.rs (jeśli jej nie ma) z ROI per cud; progi jak dla istniejących scen. Nie obniżaj progów innych scen.
3. Różnice naprawione w rust-port/renderer; wynik przed/po (SSIM/MAE per ROI) w raporcie.
4. Bramki: rust-port/renderer `cargo test` z `--features gpu` i bez; clippy -D warnings; fmt; `git diff --check`; tools/web_compare run.sh all medium i high (high: znana porażka animals nie liczy się do tematu).

## Allowlista
rust-port/renderer/**, tools/web_compare/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223/**

## Zakazy
Bez gra/, bez push/merge/deploy, bez uruchamiania aplikacji natywnej. CARGO_TARGET_DIR w worktree, usunąć po bramkach.
