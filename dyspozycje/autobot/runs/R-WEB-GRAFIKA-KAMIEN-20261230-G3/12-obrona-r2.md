# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — raport Obrony, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).

## ZMIANY/COMMIT

Commit `a4094fe453fe55777c781a884ef462badb620f39` (gałąź lokalna `wip-gk-G3`, rodzic `65a39b69f`, worktree `/tmp/claude-0/s/652261097068/gk-G3`).
Pliki (allowlista G3): `gra/src/render/braz-rydwan-woly-opus5.ts`, `kamien-ksztalty-g3.ts`, `kamien-lucznicy-opus5.ts`. Pliki wspólne nietknięte.

1. **Oszczep przez prawe ramię — naprawione.** Chwyt wysunięty przed bark, łokieć w tył i w bok, przedramię niemal poziomo. Próbkowanie powierzchni drzewca i grotu (33 001 punktów): trafienia tylko w bryłach pięści; w ramieniu i przedramieniu 0 (było 5739 w ramieniu i 106 w rzemieniu na przedramieniu).
2. **Kołczan w zadzie woła — naprawione.** Między przednim panelem a zadami i ogonami wołów nie ma miejsca na kołczan, więc przeniesiony na zewnątrz lewej burty przy przednim rogu, nad przednim kołem, na dwóch rzemieniach. 46 479 punktów: w wole 0; w plecionce tylko końce dwóch rzemieni mocujących (celowe), korpus i obręcze 0.
3. **Widok bitwy (3–4 razy więcej draw calls) — naprawione.** Nowe `G3Model.finish` woła `mergeUnitStaticParts` w builderze (surowe meshe 3 / 3 / 4). Zastosowany wariant z cache: scalone geometrie są singletonami modułu, `perTokenGeos` zostaje puste, więc 40 figurek to 3–4 geometrie na GPU, a nie 40 kopii po ok. 1 MB. Tablica LOD powstaje przy każdym budowaniu i jest zachowana (354 / 303 / 437 części).

Uwagi nieblokujące:
- Ogolona czaszka łucznika sumeryjskiego: barwa zbliżona do skóry (`0xd59e69`). Z góry nadal widać zaokrąglony kwadrat (kształt głowy avatara) i opaskę.
- Cięciwa przed twarzą (widok z przodu): **nie poprawione**. Cięciwa biegnie od nasady przed piersią do górnej końcówki łuku nad głową po stronie celu; żeby ominąć twarz, trzeba zmienić pozę albo skrócić łuk poniżej brody.

## TESTY (harness poza repo, Chromium headless, SwiftShader, 1280x720, bez cieni, 40 figurek)

Baza = `0eca8e685`, R1 = `65a39b69f`, R2 = `a4094fe45`.

| Jednostka | Bitwa draw calls (baza / R1 / R2) | Bitwa ms | Mapa draw calls | Budowa 40 figurek w bitwie, ms |
|---|---|---|---|---|
| Łucznik egipski | 3440 / 14160 / 120 | 42 / 283 / 173 | 800 / 120 / 120 | 24 / 129 / 227 |
| Łucznik sumeryjski | 3800 / 12120 / 120 | 51 / 244 / 149 | 720 / 120 / 120 | 19 / 61 / 110 |
| Rydwan (woły) | 4320 / 17400 / 160 | 74 / 293 / 194 | 720 / 160 / 160 | 25 / 88 / 147 |

- Klatka mapy R1 wobec R2, po 3 naprzemienne biegi (mediana 40 klatek, maszyna obciążona innymi zadaniami): egipski 152–169 / 152–174 ms, sumeryjski 138–149 / 134–143, rydwan 192–199 / 192–219. Różnice w granicach rozrzutu.
- Klatka w bitwie nadal dłuższa niż w bazie: trójkątów jest ok. 20–28 razy więcej (bez zmian od R1), a render jest programowy. Prawdziwe GPU: NIE_ZMIERZONO.
- Budowa figurek w bitwie wolniejsza o ok. 1–2,5 ms na figurkę niż w R1 (koszt scalania, jednorazowo przy wystawieniu).
- LOD (`SmallPartLod`, odległości 4 / 9 / 16): łucznicy identycznie jak R1; rydwan różni się o dodane rzemienie.
- Render łucznika egipskiego R1 (surowe meshe) wobec R2 (scalone), 4 widoki: 4–31 różnych pikseli z 211 600.
- Trójkąty: 28964 / 24604 / 30042 (rydwan +96 od rzemieni; limit „ok. 30 tys.”).
- Wysokość rydwanu 0,746 -> 0,686 (oszczep w ręce jest niżej).
- `tsc --noEmit -p gra` (kopia poza repo, pełne devDependencies): 0 błędów. `--noUnusedLocals --noUnusedParameters`: brak trafień w plikach G3.
- `memory-static-geometry-pool-test` 18/0, `memory-static-model-pool-pixel-test` 6/0, `memory-static-material-pool-pixel-test` 7/0, `rydwan-konnica-x2-test` PASS, `unit-renderer-overlay-sync-test` 17/0, `unit-deferred-reveal-dim-real-render-test` 19/0.
- `git diff --check`: czysto. Uruchomionej gry i Tauri nie sprawdzano (NIE_ZMIERZONO).

Dowody: `zrzuty/po-r2/` (w tym `zoom-rydwan-r2.png`, `sheet-rydwan.png`: góra R1, dół R2), `pomiar-obrona-r2.json`, `harness/r2/` (w tym `coll.mjs` — próbkowanie przenikań).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator / Final Control G3
DEPLOY/PUSH: NIE WYKONANO
