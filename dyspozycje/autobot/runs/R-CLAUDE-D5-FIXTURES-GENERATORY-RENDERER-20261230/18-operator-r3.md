STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230
GOAL: Wiadomo, które generatory odtwarzają fixture bajt w bajt i od czego zależą; odtwarzalne pilnuje test w CI, reszta jest opisana.
ZMIANY/COMMIT: commit tematu na gałęzi claude-wip/d5-fixtures (pełny SHA podaje wynik StructuredOutput, pole commit). Zakres: tools/fixtures-repro.mjs (nowy: 20 receptur LOCAL/REPIN, pobranie płytkie pinów, cache zależności, porównanie bajt w bajt); tools/fixtures-generatory.mjs (inwentarz: misc/gen.ts NOT_MEASURED -> REPIN; sprawdzenie pokrycia receptur; główna bramka: 0 zielono, 1 czerwono, 2 NIE SPRAWDZONO); tools/fixtures-generatory.test.mjs (+3 testy: pokrycie, brak pinu = niesprawdzone, mutacja bajtu w kopii LOCAL = czerwono); .github/workflows/tools-testy.yml (nowy osobny job fixtures-generatory, timeout 15 min, cache trzech/esbuild); katalog runu (ten raport). Zero zmian w rust-port/, gra/, tools/i18n/, WERSJE.md; git add konkretnych plików. Baza K5 KOD-EN: c96fa1fcdb.
TESTY:
- node tools/fixtures-generatory.mjs (cały strażnik, lokalnie, cold cache npm): exit 0; inwentarz 37 z 37; CI 4 OK; receptury 20 z 20 OK (wszystkie wyjścia porównane bajt w bajt, zbiór plików równy); czas przebiegu receptur 138,4 s, całość ok. 2 min 18 s.
- node --test tools/fixtures-generatory.test.mjs: 10/10 zielone, 27 s (w tym mutacja jednego bajtu w kopii camera.json: czerwono, nazwany plik).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 738/738 pass, 0 fail, 0 skipped (runda 2: 735).
- actionlint .github/workflows/tools-testy.yml: exit 0.
- KOD-EN --mode error --base c96fa1fcdb9fba870b4a805ae6297722815168cc (przed commitem, bez nowych plików w indeksie): 0 trafień, 406 linii w 2 plikach. Ponowne sprawdzenie po commicie: patrz NASTĘPNY KROK.
- git diff --check (katalogi tools, .github): exit 0; grep spacji na końcu linii w zmienionych plikach: brak.
- Brak cargo: CARGO_TARGET_DIR nie był potrzebny.
BLOKADY:
1. Job fixtures-generatory nie został uruchomiony na GitHub (push i PR nie są autoryzowane w tej rundzie). Pomiar czasu jest lokalny: 138 s bez cache, w CI z cache oczekiwany krótszy przebieg. Zostaje do potwierdzenia po pushu.
2. actions/cache@v4 jest pierwszym użyciem cache w workflowach repo (poza testowym fragmentem w msrv-spojnosc.test.mjs). Wymaga akceptacji właściciela albo wskazania innego mechanizmu cache.
3. Podpis commita: dispatch każe trailery `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja z konfiguracji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto trailera z konfiguracji sesji (drugi wiersz Claude-Session jest identyczny). Orkiestrator decyduje, czy to ma zostać.
4. 12 generatorów BROWSER pozostaje niepilnowanych (wymagają Chromium 141 / Playwright 1.56.1, chromium-1194 nie pobierano). Powód zapisany w INVENTORY.
5. battle3d/gen_dynamics.ts: bez patcha generator pada (TypeError). Zgodnie z dopiskiem pkt 4 nie został zmieniony w repo; opisany. CI nakłada battle3d/dynamics_a5_gen.patch wyłącznie na kopię w scratch (jedna linia: u.q >= 14 -> 12), wynik dynamics.json zgodny.
6. Rozbieżność dokumentacji (D1, nie zmieniano): README battle3d części 1 i 3 podaje pin 86d510c66 albo edb8fb56 niespójnie z inwentarzem. Receptury używają: battle3d/gen.ts i gen.mjs -> edb8fb56 (zgodne z MANIFEST.sha256), gen_field/gen_picking/gen_units/gen_dynamics -> 86d510c66 (zgodnie z inwentarzem i pomiarem rundy 2).
RUNDY: 3/10. Ostatni werdykt: PASS-WITH-NOTES (lokalnie wszystkie bramki zielone; otwarte: pomiar na GitHub, decyzja o cache i trailerze).

Ustalenia rundy 3 wprost (dopisek 2026-12-30, RUNDA 3):
- pkt 1 (K3 wariant b): strażnik uruchamia CI + LOCAL + REPIN (20 receptur, 4+14+7 generatorów w spisie). Piny płytko przez .github/scripts/web-pins.sh sha (nazwy z web-pins.tsv, bez zmian w tym pliku, który nie jest w allowliście), git fetch --depth=1 z origin, git archive gra/src gra/data. Zależności: three@0.169.0 i esbuild@0.24.0 z npm, sprawdzane po integrity z READMEs; cache przez FIXTURES_REPRO_CACHE. Brak pinu, zależności albo sieci: NIE SPRAWDZONO (w komunikacie kodu: NOT CHECKED, po angielsku wg KOD-EN), kod wyjścia 2, nigdy zielono. Brak wyjścia albo niezgodny zbiór plików: czerwono.
- pkt 2 (misc/gen.ts): zmierzone przy 86d510c66: models.json, overlays.json, siege.json identyczne bajt w bajt. Sklasyfikowane jako REPIN. Brak NOT_MEASURED w inwentarzu.
- pkt 3 (BROWSER): bez zmian, bez pobierania przeglądarek.
- pkt 4 (gen_dynamics.ts): tylko opis (patrz BLOKADY 5).

Pozostałe ustalenia tego przebiegu:
- Metadane node w wyjściach battle3d (field, picking, units, dynamics, siege_wall): maskowane jawnie, tylko pole "node" (jak w JSON_VERSIONS strażnika CI). Pola v8 w tych plikach nie występują.
- decor: box_sign.json powstaje przez `node box_sign.mjs > box_sign.json` (decor/README.md); dodano krok stdout. box_sign.mjs nie jest plikiem gen*, więc nie jest w spisie.
- Liczba klas po zmianie: CI 4, LOCAL 14, REPIN 7, BROWSER 12, razem 37.

NASTĘPNY KROK: Final Control: przegląd diffu (tools/fixtures-repro.mjs nowy, pozostałe pliki zmienione) i decyzja o trailerze oraz o cache. Po akceptacji: ponowny KOD-EN --base c96fa1fcdb na commicie i push tylko na osobną autoryzację po READY_FOR_DEPLOY; wtedy pierwszy zielony przebieg joba fixtures-generatory na GitHub. Osobny temat na pobranie chromium-1194 dla grupy BROWSER (poza tą paczką).

Sprzątanie: scratch poza repo (drv/, logi testów); worktree tematu zostawiony; katalog cache trzech/esbuild w tmp usunięty po przebiegach.

DEPLOY/PUSH: NIE WYKONANO
