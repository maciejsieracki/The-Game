STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230
GOAL: Wiadomo, które generatory odtwarzają fixture bajt w bajt i od czego zależą; odtwarzalne pilnuje test w CI, reszta jest opisana.
ZMIANY/COMMIT: 04f16ce236 (tools/fixtures-generatory.mjs, tools/fixtures-generatory.test.mjs; wiadomość z trailerami). Ten raport: osobny commit, allowlista = katalog runu. Zero zmian w rust-port/, gra/, .github/, tools/i18n/. Baza: c96fa1fcdb.
RUNDA: 2/10 (Operator, haiku medium). Dopisek r2 wykonany: pkt 1 (metadane node/V8 maskowane jawną listą plik+pole), pkt 2 (liczba 37, inwentarz pełny), pkt 3 (esbuild 0.24.0 i three 0.169.0 zainstalowane w scratch i zmierzone; Chromium nie instalowany, 12 generatorów opisanych jako niepilnowane z powodem).

## K1 — spis i pomiar (37 plików gen*.*; rejestr mówi 13, obowiązuje 37)

Pomiar w scratch poza repo (/tmp/claude-0/s/978716030049/scratchpad/d5fx-r2), każdy generator do świeżego katalogu, porównanie bajt w bajt z fixture. Zależności: node 22 (sandbox v22.24.0, pin v22.22.0), three@0.169.0 i esbuild@0.24.0 z npm, web przez `git archive <pin> gra/src gra/data`, przeglądarka tylko w grupie C.

Klasy (szczegóły i powody w inwentarzu tools/fixtures-generatory.mjs):
- CI (4, pilnowane przez strażnik w CI, bez git archive): jsmath/gen.mjs (13/13 identyczne; pola node i v8 zamaskowane), unit_core/gen_trig.mjs (trig.json identyczny poza node/v8), jsnum/gen_to_fixed.mjs (to_fixed.txt identyczny poza nagłówkiem wersji), geom/gen_fixtures.mjs (14/14 identyczne; three@0.169.0 z npm, sha256 tarballa jak w PROVENANCE).
- LOCAL (14, bajt w bajt w scratch przy pinie z nagłówka gen.ts; wymaga git archive, więc nie w płytkim checkout CI): camera, cities, decor, pick, terrain, unit_core/gen.ts, units_braz (units_braz.json zgodny z .sha256), units_kamien, units_zelazo, wonders (edb8fb56); core/gen.ts (9b019a7d8, 8/8); rivers/gen.ts (07d2fbd72, rivers.json); battle3d/gen.ts i battle3d/gen.mjs (edb8fb56, siege_wall.json, bundle gen.mjs bajt w bajt przy układzie katalogów z README).
- REPIN (6, identyczne przy re-pinie opisanym w README katalogu, nie przy pinie z nagłówka gen.ts): improvements/gen.ts (86d510c66 + linia legacy-export.txt, 5/5); battle3d/gen_field.ts, gen_picking.ts, gen_units.ts (86d510c66); battle3d/gen_dynamics.ts (86d510c66 + dynamics_a5_gen.patch, jak w README; sam generator bez patcha pada na TypeError); misc/gen_relief.ts (86d510c66, relief_real.json).
- NOT_MEASURED (1): misc/gen.ts. Przy edb8fb56 models i sync identyczne, overlays.json różni się (tint opacity). Re-pin 86d510c66 z README nie zmierzony w tej rundzie — OTWARTE.
- BROWSER (12, niepilnowane, bez instalacji Chromium, zgodnie z dopiskiem pkt 3): atlas/gen.sh, atlas/gen.ts, atlas/gen_gl.mjs, cityoverlay/gen.mjs, cityoverlay/gen.ts, overlay/gen.mjs, overlay/gen.ts, labels/gen.mjs, raster/gen.mjs, text/gen.mjs, textmix/gen.mjs, image/gen.mjs. Powód: wymagają Chromium 141 / Playwright 1.56.1 (pin chromium-1194); w sandboxie jest chromium-1243 — nie jest dowodem zgodności.

Suma: 4 + 14 + 6 + 1 + 12 = 37.

Wniosek dla pinów: w kilku katalogach committed fixture nie odpowiada pinowi z nagłówka gen.ts, tylko re-pinowi z README (improvements, battle3d, misc). To nie jest niedeterminizm; nie przegenerowano niczego (K2).

Deterministyczność: przy wszystkich zmierzonych generatorach dwa przebiegi dają ten sam wynik (sprawdzono dla CI i wybranych LOCAL przez porównanie z fixture; drugi przebieg nie był osobno porównywany dla każdego).

## K3 — strażnik

tools/fixtures-generatory.mjs:
- inwentarz: skan gen*.{ts,mjs,sh,js,py} pod rust-port/renderer/tests/fixtures musi równać się INVENTORY (37); plik spoza inwentarza albo brakujący plik = czerwono;
- uruchomienie 4 generatorów CI do katalogów tymczasowych poza repo, porównanie bajt w bajt z committed, maskowane tylko pola wersji (lista JSON_VERSIONS i regex dla to_fixed.txt), zbiór plików wyjściowych musi być równy, generator z błędem albo bez wyjścia = czerwono;
- hash całego drzewa fixtures przed i po przebiegu; zmiana = czerwono.
Nie czyta ani nie pisze w gra/; nie używa git archive.

tools/fixtures-generatory.test.mjs (7 testów, wszystkie zielone; przebieg 8,6 s wall):
1. inwentarz = 37 plików, zgodnie;
2. 4 generatory CI odtwarzają fixture, drzewo bez zmian;
3. zmienione pole node w manifest.json jest maskowane (zielono);
4. jeden zmieniony bajt w jsmath/sin.bin (kopia drzewa) = czerwono, nazwany plik;
5. nowy generator spoza inwentarza = czerwono;
6. usunięty generator z inwentarza (plik znika) = czerwono (inwentarz i przebieg);
7. generator, który nic nie zapisuje = czerwono.

## K4 — krok w CI

Krok nie wymagał edycji tools-testy.yml: workflow uruchamia node --test na każdym pliku tools/**/*.test.mjs (wyszukiwanie plus git ls-files), więc nowy test trafia tam sam. Plik jest w indeksie gita po commicie. Pomiar: test sam 8,6 s wall (9,3 s z przebiegiem wszystkich mutacji); cały workflow mieści się w limicie 5 min. Brak zmian w .github/ i w bramki-przed-push.map.json (nie był potrzebny wpis: test nie jest bramką lokalną). Dodatkowo npm pack three@0.169.0 wymaga sieci — tools-testy już ma dostęp do npm.

## K5 — mutacje, testy, gate'y

- Mutacja bajtu w kopii fixture (test 4): strażnik czerwony, a jedynym błędem jest jsmath/sin.bin. Kopia jest tymczasowa i usuwana po teście; repo nie zmienione.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 735 testów, 735 zdanych, 0 failed, 0 skipped.
- actionlint .github/workflows/tools-testy.yml: OK (plik nie zmieniony).
- KOD-EN --base c96fa1fcdb: 0 trafień, 406 linii dodanych w 2 plikach sprawdzonych, tryb error.
- git diff --check c96fa1fcdb..04f16ce236: OK.
- Brak cargo: CARGO_TARGET_DIR nie był potrzebny (brak bramki cargo).
- Worktree tematu nie usunięty.

## BLOKADY i DECYZJA WYMAGANA

1. Zakres strażnika w CI (K3 dosłownie: "uruchamia odtwarzalne generatory"). Strażnik w CI uruchamia 4 generatory bez git archive. 14 LOCAL i 6 REPIN są odtwarzalne, ale wymagają git archive pinu (płytki checkout tools-testy.yml nie ma historii) i esbuild/three z npm. Decyzja właściciela: (a) zostawić 4 w CI, reszta opisana (obecny stan); (b) dołożyć fetch-depth: 0 i pobieranie pinów do tools-testy.yml (dłuższy job, ryzyko czasu); (c) osobny workflow ciężki. Rekomendacja operatora: (a) dla tej paczki, z osobnym tematem na (b).
2. misc/gen.ts: re-pin 86d510c66 nie zmierzony (OTWARTE, do zrobienia w R3).
3. 12 generatorów grupy C (BROWSER): niepilnowane, wymagają Chromium 141 w pinie; decyzja, czy pobrać chromium-1194 do scratch.
4. Wzmianka: committed battle3d/gen_dynamics.ts (pin edb8fb56) nie daje dynamics.json bez patcha z README; patch nie jest w repo jako część generatora (leży w katalogu fixture jako dynamics_a5_gen.patch). To rozbieżność dokumentacji, nie zmieniano.

## TESTY (wyniki dokładne)

- strażnik: node --test tools/fixtures-generatory.test.mjs: tests 7, pass 7, fail 0.
- standalone: node tools/fixtures-generatory.mjs: generators 37 found, 37 listed; CI: jsmath/gen 13, unit_core/gen_trig 1, jsnum/gen_to_fixed 1, geom/gen_fixtures 14 wyjść porównanych, wszystkie ok; exit 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 735/735.
- actionlint, KOD-EN, git diff --check: patrz K5.

## RUNDY

2/10. Ostatni werdykt: DECISION_REQUIRED (pkt 1 i 3 wyżej; pkt 2 do zrobienia w R3 jeśli właściciel chce pełnego pomiaru grupy B).

## NASTĘPNY KROK

Final Control: ocena zakresu K3 (decyzja 1). Jeśli (a): zamknąć temat po przeglądzie; otworzyć osobne tematy na misc/gen.ts re-pin i na pobranie chromium-1194 dla grupy C. Jeśli (b) lub (c): osobny temat z allowlistą tools-testy.yml.

## Sprzątanie

Usunięto zbędne katalogi scratch (poza repo): d5fx-r2/lay, rp, rp2, run, out, riv07, mr86, core9b (dane pomiaru zachowane w scratch d5fx-r2/ref). Worktree tematu zostawiony.

DEPLOY/PUSH: NIE WYKONANO
