# 00-dispatch — R-CLAUDE-R3D-NATYWNA-PROBA-20261221 (jedna próba natywna, ZGODA WŁAŚCICIELA ABC=A 2026-12-21)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD (po MGLA-WOJNY-B, M18-A, FRONT-PRZELACZNIK-A)

## GOAL
JEDNA natywna próba aplikacji z cechą gpu3d pod Xvfb z llvmpipe (zgoda właściciela: „A: jedna próba Xvfb”). Zamknąć 4 punkty NIE_ZMIERZONO:
1. okno map3d pokazuje się / chowa / dostaje fokus (przełącznik 2D/3D z okna main, zamknięcie map3d → 2D, map-view://changed);
2. przezroczysty webview map3d odbiera wejście (input.js → komenda gpu3d_input) — przeciągnięcie i kółko zmieniają klatkę;
3. jaki format powierzchni dostaje okno (GpuCopy czy Readback) — zalogować;
4. gpu3d_input działa przy capability map3d bez uprawnień event (tylko komenda).
Recepta: runs/R-CLAUDE-R3D-OKNO-A-20261221/RECEPTA-NATYWNA-OKNO-A.md, harness natywny w repo (tauri-driver + Xvfb), autopilot. Zrzuty ekranu PNG obu okien przed/po wejściu.

## Zasady
Dokładnie JEDEN przebieg natywny (dopuszczalne powtórzenie tylko przy awarii infrastruktury przed startem okna — udokumentować). Bez zmian kodu gry, chyba że minimalna instrumentacja logów za flagą env (wtedy w allowliście, opisana). Wynik: raport PASS/FAIL per punkt 1-4 z dowodami (logi, PNG, md5).

## Allowlista
dyspozycje/autobot/runs/<ID>/** (raport, logi, PNG), src-tauri/src/gpu3d/** wyłącznie instrumentacja logów za env (opcjonalnie), tools/native-harness/** (tylko skrypt tej próby, jeśli potrzebny).
Zakazy: gra/, rust-port/**, front poza harness; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, usunąć po próbie.
