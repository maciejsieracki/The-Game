# R-WEB-GRAFIKA-BRAZ-20261230-G1 — raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G1
GOAL: modele Miecznika, Włócznika i Procarza epoki brązu o jakości co najmniej 5–6/10, w klockowym stylu Roblox jak jednostki kamienia z F1041.

Kryteria techniczne końca są spełnione i potwierdzone własnymi pomiarami. Znalazłem dwie drobne wady geometrii Miecznika do poprawienia przez Obronę. Ocena 5–6/10 należy do właściciela.

## Ustalenia do naprawy

1. `gra/src/render/braz-miecznik-opus5.ts:176` — widok z boku: rzemień od klapki czapki kończy się w powietrzu przy żuchwie (nie przechodzi pod brodą) i krzyżuje się z pasem brody (`braz-roblox-avatar.ts:216-222`). Na policzku powstaje ciemne „X”, które wygląda jak opaska lub maska na twarzy (po obu stronach; widać to też na `zrzuty/miecznik-przed-po.png`, „bok lewy”). Sprawdziłem: po wykomentowaniu linii 176 skrzyżowanie znika. Oczekiwana poprawka: usunąć te dwa urwane rzemienie albo poprowadzić je pod brodą za pasem brody (jak pasek Włócznika), tak żeby z boku nic się nie krzyżowało.
2. `gra/src/render/braz-miecznik-opus5.ts:91-94` — pochwa jest krótsza niż klinga: korpus 0,62 j.m. (od 0,02 do 0,64), klinga 0,72 j.m. (`:140`, od y = 0,175 do 0,895). Dobyty miecz nie zmieściłby się w pochwie. Oczekiwana poprawka: korpus co najmniej 0,74 j.m., okucie z kości przesunięte na nowy koniec, dolny koniec nadal nad ziemią (przy długości ok. 0,8 zostaje ok. 0,09 j.m.).

## ZMIANY/COMMIT

Oceniany commit: `5ee318a622ce02024ae5a8d353096727b5294920`, baza `3d8a1cb4a`. Przeczytałem diff kodu.

- Poza katalogiem runu zmienione są tylko `braz-miecznik-opus5.ts`, `braz-wlocznik-opus5.ts`, `braz-procarz-opus5.ts` i nowy `braz-roblox-avatar.ts` — zgodne z allowlistą.
- `units.ts`, pliki epoki kamienia i logika gry: bez zmian. Eksporty i wpięcie (`units.ts:1618-1620`) bez zmian.
- `git diff --check`: czysto.
- Nie poprawiałem kodu w gałęzi tematu i nie commitowałem. Linię 176 wykomentowałem tylko próbnie we własnym worktree i przywróciłem.

## TESTY (własne świeże worktree: ocena i baza, `npm ci` w `gra/`)

- `tsc --noEmit -p tsconfig.json`: przed EXIT 0, po EXIT 0.
- Te same wyniki przed i po: `small-part-lod` 24/0, `unit-renderer-overlay-sync` 17/0, `commander-star-emblem` 12/0, `unit-info-card-contract` 23/0, `memory-static-geometry-pool` (z `--gra`) 18/0, `unit-owner-emblem-ring-civ-color` 15/0, `memory-static-model-pool-pixel` 6/0, `memory-static-material-pool-pixel` 7/0, `merge-decor-no-regress` 49/0, `unit-context-card` 29/0, `render-unit-sharpness-guard` PASS, `unit-deferred-reveal-dim-real-render` 19/0.
- `memory-unit-static-merge`: 9/0 przed i po; draw calle 8774/3664 → 8274/3574 (jak w raporcie Operatora).
- `map-models-scale-2x`: 150 PASS / 135 FAIL przed i po, identyczna lista FAIL — wada zastana, niezwiązana z tematem (Operator tego testu nie uruchamiał).
- `unit-card-3d-preview-coverage`: EXIT 1 przed i po (brak loadera `.webp`). Z loaderem dodanym w tymczasowej kopii testu na ocenianym commicie: 18/0.
- Własny harness (Chromium, swiftshader), modele przez `buildUnitModel`:

| Jednostka | Trójkąty przed → blisko / daleko | Draw calle przed → po | Szerokość przed → po |
|---|---|---|---|
| Miecznik | 1204 → 24738 / 9221 | 18 → 3 | 0,459 → 0,737 |
| Włócznik | 1228 → 23606 / 7971 | 17 → 3 | 0,410 → 0,583 |
| Procarz | 1120 → 22102 / 6984 | 18 → 2 | 0,302 → 0,480 |

- Scena 201 żetonów (4 kolory graczy): odległość 9 — 2720 → 428 draw calli, 185 tys. → 1,30 mln trójkątów; odległość 20 — 3551 → 536, 238 tys. → 1,62 mln.
- Odniesienie (kamień): 19,4–28,9 tys. trójkątów blisko, 6,5–9,9 tys. daleko, 2 draw calle. Brąz mieści się w tym zakresie, więc wzrostu nie uznaję za rażący względem przyjętego wzorca. Na GPU: NIE_ZMIERZONO.
- Kolor gracza: działa na wszystkich trzech (zrzuty 4 kolorów i własny test pikseli). Udział pikseli zmieniających się z kolorem w widoku z góry: Miecznik 27%, Włócznik 11%, Procarz 12%.
- Zrzuty przed/po: są dla każdej jednostki i zgadzają się z moimi renderami. Styl jest spójny z kamieniem, a poprawa względem „przed” wyraźna.

## Uwagi (nie wymagają naprawy w tej rundzie)

- Pierwsze zbudowanie typu trwało u mnie ok. 357 / 191 / 100 ms (kamień 64–110 ms; kontener obciążony innymi testami). `braz-roblox-avatar.ts:336` rzeźbi figurkę dodatkowy raz tylko po to, by sprawdzić, czy ma brąz; można to tanio usunąć.
- Hełm Włócznika w widoku z kamery gry zasłania dużą część twarzy, a miecz Miecznika jest cienki i z daleka słabo czytelny. To kwestie oceny właściciela.
- Harness w katalogu runu ma wpisane ścieżki do scratchpadu Operatora, więc bez edycji nie da się go powtórzyć.
- Gra uruchomiona, aplikacja natywna, port do Rust: NIE_ZMIERZONO (poza zakresem).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (punkty 1–2, ten sam model co Operator), potem Final Control i ocena zrzutów przez właściciela.
DEPLOY/PUSH: NIE WYKONANO.
