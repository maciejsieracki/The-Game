# Obrona — runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-CLAUDE-R3D-D2-PPM-W-MARSZU-20270101

GOAL: prawy klik w trakcie marszu w oknie 3D czyści zaznaczenie jak web, a figurka dochodzi do celu i dźwięk trwa do końca animacji.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — wiersz „Odznaczenie” oceniał całość `:7096-7106`, a port nie odtwarza `:7104-7105` od razu. Dowód: web `main.ts:7104-7105` to `setArmyListSelectedId(null); refreshD1bHud();`; port `runtime.rs:1010-1012` przy PPM w marszu nie woła `arrival.order` (`told_with_march`), więc `main` słyszy tylko zdarzenie marszu, zwalniane w `Arrival::release` po końcu glide. Na bazie `reload` ucinał glide i zdarzenie wychodziło w następnej klatce (`None => !loading`). Poprawka: `tabela.md:8` zawężony do okna 3D (`:7096-7103`), nowy `tabela.md:9` z oceną RÓŻNICA (powód: kryterium 2 i D2-48; kandydat na osobny temat: zdarzenie „tylko zaznaczenie” dla `main`), jedno zdanie w uwagach `10-operator-r1.md`. Kod bez zmian. Wiersz dopisuje też, że Escape w trakcie glide ma to samo opóźnienie, już na bazie.
2. PRZYJMUJĘ — tabela nie mówiła o planie marszu. Dowód: web `:7091` → `:31050-31052` (`clearPlannedMarch(selectedId, false)` usuwa plan bez `attackUnitId`), plan powstaje przed animacją (`:31285`, animacja od `:31542`); port `playable.rs:2551-2558` woła `clear_planned_march_for_unit(id, false)`, a ta funkcja (`:1758-1771`) zostawia tylko plan z celem ataku. Poprawka: `tabela.md:10`, ocena ZROBIONE, z dopiskiem, że „figurka dochodzi do celu” oznacza cel odcinka z tej tury. Pomiar sondą pochodzi od Evaluatora (`11-evaluator-r1.md`, ustalenie 2); nie powtarzałem go.

Uwagi drobne Evaluatora (bez wymogu naprawy: nazwa `enum Drop`, brak porównania widoczności żetonów w nowym teście): bez zmian.

## ZMIANY/COMMIT

Baza rundy: `d1c8579aee28c299bc980a3fbd253da47632e7be`. Poprawka tabeli i raport Evaluatora: `de3a7f7c27423e2156e2832bbfd1733cc8d546d7`. Ten raport i doprecyzowanie o Escape w `tabela.md:9` są w następnym commicie.

Zmienione są wyłącznie pliki w `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-W-MARSZU-20270101/` (`tabela.md`, `10-operator-r1.md`, `11-evaluator-r1.md`, `12-obrona-r1.md`). Kodu, testów i `gra/` nie ruszałem.

## TESTY

Po poprawce:

- `node tools/bramki-przed-push.mjs` (na `de3a7f7c27`): EXIT 0. Zielone: `git-diff-check`, `i18n-kod-en`, `ignorowane-testy`, `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path`, `frontend-v2-repin-render3`, `frontend-v2-testy-node`, `frontend-ci-sciezki-testy`, `testdata-gen-testy`. Długie i tylko-CI (`gpu3d-lokalnie`, `bridge-contract-cjs`, `src-tauri-clippy` i workflowy CI): NIE URUCHOMIONO.
- `check-new-code-en.mjs --base 933bf617… --head HEAD`: 0 trafień, EXIT 0.
- `git diff --check 933bf617… HEAD`: EXIT 0. `cargo fmt --check` (src-tauri, 1.100.1): EXIT 0.
- `cargo test` i clippy: NIE URUCHAMIAŁEM, bo kod jest identyczny z ocenionym `d1c8579aee`. Wynik Evaluatora na tym kodzie: 506 passed, 0 failed, 14 ignored; clippy w trzech wariantach EXIT 0.
- Natywne okno i Windows: NIE_ZMIERZONO.

BLOKADY: brak

RUNDY: 1/10

NASTĘPNY KROK: Final Control

DEPLOY/PUSH: NIE WYKONANO
