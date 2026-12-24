# 00-dispatch — R-CLAUDE-R3D-SCENA-STREFY-20261223

TEMAT: R-CLAUDE-R3D-SCENA-STREFY-20261223 (lokalny; luki P1 nr 2–4 z RAPORT-WEB-COMPARE-ZBIORCZY.md). DOMAIN: GAME (3D, renderer). MODEL: OPUS/low wszystkie etapy.

GOAL: zmierzony i wyrównany do webu (pin 07d2fbd72) wygląd nakładek: strefy kultury/religii (rangeOverlay.ts:439, :447), okolica miasta (cityOkolicaOverlay.ts:252, style :19/:29/:38), pola robotnika (workerFieldOverlay.ts:130, kolory :22). Nowe sceny web_compare `culture_religion_range`, `city_okolica`, `worker_fields` z ROI i negatywem, w medium i high (high na llvmpipe wg D1-21).

Kroki: 1) web najpierw — style, kolory, alfa, grubości (plik:linia); 2) porównanie z rust-port/renderer/src/overlays.rs i src/cities/overlay/okolica.rs; 3) usunięcie różnic; 4) sceny dopisane NA KOŃCU list SCENES/ROI_SCENES/listy high (inne tematy równolegle edytują te pliki).
Kolejność integracji: ten temat wchodzi na wip PO D1-11 ETYKIETY-SKALA-ZOOM i po MIASTA-ROZMIAR; Operator może zacząć teraz.

Kryteria końca: K1 testy jednostkowe stylów z wartościami webu; K2 3 nowe sceny PASS medium i high + negatyw czerwony; K3 brak regresji pozostałych scen; K4 cargo test renderera z/bez --features gpu, fmt, clippy -D warnings, git diff --check.
Allowlista: rust-port/renderer/**, .github/workflows/rust-renderer.yml (tylko lista scen high), dyspozycje/autobot/runs/R-CLAUDE-R3D-SCENA-STREFY-20261223/**. Zakazy: gra/, src-tauri/, engine, push/merge, git add -A.

## RUNDA 2 (2026-12-23, orkiestrator) — KONFLIKT LIST SCEN

BAZA: FC r1 `8325247ce750e164d610cfc09604898bcaf7f4bc` (-fc rust-port-wip/claude-r3d-strefy-fc). Merge do wip (po WYBRZEZE-PIANA) konfliktuje w gpu_web_compare.rs, run.sh, README web_compare i rust-renderer.yml (listy scen). Obrona scala aktualny wip (SHA w defenseBrief), zachowuje WSZYSTKIE sceny wip (w tym shore, labels_*, cities-size) oraz 3 sceny tematu, uruchamia bramki i web_compare scen tematu medium/high z negatywem.
