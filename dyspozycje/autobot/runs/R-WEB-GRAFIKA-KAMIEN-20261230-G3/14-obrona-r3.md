# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — raport Obrony, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).

## ZMIANY/COMMIT

Commit `8b24eacc04680dfd968b63f67ac2c01aaec87a10` (gałąź lokalna `wip-gk-G3`, rodzic `a4094fe45`, worktree `/tmp/claude-0/s/652261097068/gk-G3`).
Pliki (allowlista G3): `gra/src/render/braz-rydwan-woly-opus5.ts`, `gra/src/render/kamien-lucznicy-opus5.ts`.

1. **Lejce przez łby i rogi wołów — naprawione.** Lejca idzie od kółka po wewnętrznej stronie łba (przed rogiem i uchem, obok oka) do bocznego paska kantara nad pyskiem. Kółko przeniesione z x = 0,07 na środek jarzma (x = 0), więc obie lejce są lustrzane. Punkty osi w głowie, rogach, uszach, karku i jarzmie: 0 z 501 dla każdej lejcy. Punkty powierzchni siatki lejcy (6552) trafiają tylko w kółko i pasek kantara (styk zamierzony). Lejca pięść → kółko dotyka tylko pięści i kółka.
2. **Kołczan egipski w lokach i opasce — naprawione.** Górny koniec przesunięty z [-0,20; 1,47] na [-0,25; 1,36] (układ tułowia). Punkty powierzchni kołczana z lotkami w jakiejkolwiek bryle poza rzemieniem przez tułów: 0 (było 2355, wszystkie w częściach głowy). Najmniejszy zmierzony odstęp od głowy 0,025 j.a. Kołczan sumeryjski bez zmian (w głowie 0).
3. **Poza ustaleniami (jedna liczba):** róg bocznego bloku włosów egipskich przebijał niebieską opaskę (mały czarny trójkąt na zrzutach „przed”). Blok przesunięty do środka o 0,004 j.a. (`0,312` → `0,308`).

## TESTY (harness poza repo, Chromium headless, SwiftShader)

- `tsc --noEmit -p` (kopia `gra/` poza repo, `npm ci`): rc=0. Z `--noUnusedLocals --noUnusedParameters`: brak trafień w plikach G3.
- `memory-static-geometry-pool-test` 18/0, `memory-static-model-pool-pixel-test` 6/0, `memory-static-material-pool-pixel-test` 7/0, `small-part-lod-test` 24/0, `memory-unit-static-merge-test` 9/0, `rydwan-konnica-x2-test` PASS, `unit-renderer-overlay-sync-test` 17/0, `unit-deferred-reveal-dim-real-render-test` 19/0.
- Trójkąty (przed i po, bez zmian): 28964 / 24604 / 30042. Draw calls przy 40 figurkach: 120 / 120 / 160. Czas klatki w granicach rozrzutu (przed 188 / 210 / 227 ms, po 174 / 161 / 202 ms; po jednym biegu, render programowy).
- `git diff --check`: czysto.
- Zrzuty: `zrzuty/po-r3/` (`zoom-lejce-przed/po.png`, `zoom-kolczan-przed/po.png`, widoki z gry). Skrypty pomiaru przenikań: `harness/r3/`.
- Uruchomionej gry i Tauri nie sprawdzano (NIE_ZMIERZONO). Prawdziwe GPU: NIE_ZMIERZONO.

## Uwagi (nie blokują)

- Kołczan sumeryjski leży na narzucie, pasie i węźle na plecach i częściowo w nie wchodzi (2580 punktów próbkowania wewnątrz tych brył). Nie było tego w ustaleniach, nie zmieniałem.
- Cięciwa przed twarzą (widok z przodu) bez zmian, jak w rundzie 2.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator / Final Control G3
DEPLOY/PUSH: NIE WYKONANO
