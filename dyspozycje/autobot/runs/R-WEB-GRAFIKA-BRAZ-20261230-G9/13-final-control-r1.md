# Final Control — R-WEB-GRAFIKA-BRAZ-20261230-G9, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9
GOAL: modele Galery i Wieży oblężniczej o jakości co najmniej 5–6/10, w klockowym stylu Roblox jak jednostki z F1041.
ZMIANY/COMMIT: oceniany stan 01de8d8c8cd6de13b9f1d077fa443c1140df163e (gałąź claude-wip/braz-G9), baza tematu a7150ee5e (rodzic 9b59970ad). Final Control nic nie poprawiał i nie commitował; dodany tylko ten raport (niecommitowany).
BLOKADY: brak blokad technicznych. Widoczne przebicia kadłuba galery (ustalenia FC 1–3).
RUNDY: 1/10
NASTĘPNY KROK: runda 2 (Operator/Obrona) z ustaleniami poniżej, potem Evaluator i Final Control. Po niej ocena właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt w skrócie

Cztery zarzuty w głównej części są naprawione i zweryfikowane pomiarem geometrii. Kryteria mierzalne (zrzuty, kolor gracza, draw calle/trójkąty, tsc i testy) są spełnione. FAIL wynika z realnej wady wytworu: w nowej galerze pokład, obie platformy i stopa wojownika przebijają poszycie kadłuba i widać je na zewnątrz burty, także na commitowanym `zrzuty/galera-34.png` (jasne odłamki pod okiem). Część z tego (stopa) to niedomknięta reszta zarzutu 2.

## Orzeczenia per zarzut

1. **ODDAL (zamknięty: zarzut zasadny, naprawa zweryfikowana).** Sztag rufowy kończy się w [0, 1.62, -1.47], wewnątrz bryły środkowej deski aplustre (test punktu w bryle: tak). Stary koniec [0, 1.3, -1.5] nie leżał w żadnej bryle, 0,0735 j.a. od najbliższej powierzchni. Lina przechodzi nad głową sternika (wierzch głowy y=1,539, lina w tym miejscu y≥1,69), w pudło głowy nie wchodzi żadna obca bryła. Teza o dodatkowej kolizji jest prawdziwa: na dd146e4d8 deska aplustre wchodziła w głowę sternika (156 próbek wewnątrz), na 01de8d8c8 — zero.
2. **NAPRAW (reszta).** Przecięcie lina–głowa usunięte: głowa wojownika x=0,043..0,307, sztag w x=0, w obu pozach nic obcego nie wchodzi w głowę. Asercja w `braz-g9-modele-test.cjs` nie jest tautologią: na źródle dd146e4d8 daje 2 FAIL, na 01de8d8c8 PASS (15 głów, 6 lin). Niespełniony pozostaje warunek „bez wystawania za burtę”: przednia (lewa) stopa wystaje poza zewnętrzne poszycie o 0,055 j.a. w pozie `plyniecie` i 0,090 j.a. w `atak` (19/216 i 45/216 wierzchołków nóg poza kadłubem); but widać na zbliżeniu na pasie burty w kolorze gracza. Zdanie w `opisy-jednostek.md:73` („żeby nie wystawały za burtę”) jest przez to nieprawdziwe.
3. **ODDAL (zamknięty: naprawa zweryfikowana).** Dolne tarcze boczne przylegają do ściany po obu stronach: mediana szczeliny 0,0032 j.a., minimum -0,0088 (lekkie zagłębienie). Przed poprawką (dd146e4d8): mediana 0,042, minimum 0,030.
4. **ODDAL (zamknięty: naprawa zweryfikowana).** Diff zmienia w `units.ts` i nagłówku `jednostki-p57-wlocznie-machiny.ts` wyłącznie komentarze (poza routingiem obu jednostek i usunięciem starej funkcji wieży z 9b59970ad). tsc PASS. Komentarze „jak galera” i wzmianka `buildSiegeTower` jako funkcji tego pliku zniknęły.

## Ustalenia Final Control (nowe, poza zarzutami)

1. `gra/src/render/braz-g9-galera.ts:104-110` — platformy dziobowa i rufowa mają szerokość liczoną w swoim środku (`line(3, z)`), a kadłub zwęża się ku końcom; narożniki przebijają poszycie o 0,088 j.a. (dziób) i 0,092 j.a. (rufa). Widoczne jako jasne klocki po obu burtach nad okiem i przy rufie. Oczekiwane: platforma w obrysie kadłuba na całej długości (np. przekrój zbieżny z `quadLoft` wg linii kadłuba).
2. `gra/src/render/braz-g9-galera.ts:98-103` — 6 desek pokładu (z = ±0,81, ±0,99, ±1,17) przebija poszycie o 0,019–0,047 j.a.; widać jasne trójkątne odłamki na dolnym poszyciu przy dziobie i rufie. Oczekiwane: szerokość deski wg kadłuba na wysokości deski i na jej węższym końcu, z marginesem.
3. `gra/src/render/braz-g9-galera.ts:295-300` — stopa wojownika (patrz zarzut 2). Oczekiwane: obie stopy wewnątrz poszycia w obu pozach (np. wojownik cofnięty w z i/lub węższy rozstaw), bez utraty prześwitu lina–głowa; poprawić `opisy-jednostek.md:73`, jeśli opis się zmieni.
4. `gra/tools/braz-g9-modele-test.cjs` — dodać asercję, że pokład, platformy i stopy wojownika nie wychodzą poza zewnętrzne poszycie; po poprawkach odświeżyć zrzuty i `pomiary/testy.txt` (podaje 21 PASS, test ma dziś 25).

Uczciwie o skali: przy zoomie mapy (d=10) przebić praktycznie nie widać; widać je na zbliżeniach i ujęciach 3/4 (np. w bitwie z bliska). Poprawka jest mała.

## Zakres i baza

- `git diff --name-status a7150ee5e 01de8d8c8`: 3 nowe `braz-g9-*.ts`, usunięty `galera-model.ts` (model tej jednostki, brak innych importów), `units.ts`, `jednostki-p57-wlocznie-machiny.ts`, nowy test w `gra/tools`, katalog runu. Zgodne z allowlistą. `gra/data` bez zmian. `git diff --check` czysto.
- Baza a7150ee5e zawiera lokalny `main` (b8e312917). `origin/main` (e420cfe82) rozszedł się w 0136159e5; `git merge-tree` z 01de8d8c8 bez konfliktów. Repo jest płytkim klonem.
- 9b59970ad jest tylko na `claude-wip/braz-G9` (brak merge i push).

## Kryteria końca (K1)

Źródła: dispatch G9 i, przez „sposób pracy i kryteria jak w G1”, dispatch G1 (z gałęzi claude-wip/braz-G1). Dopisków rund brak. Polecenia uruchomione w świeżym worktree na 01de8d8c8, z `gra/`.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| Kod rysujący ustalony w routingu; zmiana nie rusza innych jednostek | harness `run.mjs ... changed`: 75 jednostek, 73 identyczne, zmienione tylko Galera i Wieża oblężnicza | spełnione |
| Opis każdej jednostki w katalogu runu | `opisy-jednostek.md` istnieje, obejmuje obie jednostki | spełnione (kolejność „przed kodem” — patrz niżej) |
| Zrzut przed/po każdej jednostki (przeglądarka) | `harness/build.mjs` + `run.mjs` (Chromium); świeży render wobec commitowanych PNG: 8 plików, 0 różnych pikseli | spełnione |
| Kolor gracza działa | `node tools/braz-g9-modele-test.cjs`: 10,6% i 5,0% trójkątów w kolorze gracza, drugi kolor przejmuje te same części; `kolory-gracza.png` (4 kolory) odtworzony | spełnione |
| Draw calle i trójkąty przed/po, bez rażącego wzrostu | `run.mjs ... stats`: draw calle 12→4 i 7→4; trójkąty 740→32864 i 656→24702; 200 żetonów d=9: 1143→486 calli, 84568→3631110 tris (SwiftShader 75→626 ms, nie jest miarą GPU) | spełnione z uwagą: wzrost ×44 / ×38, ale rząd wielkości jak w zaakceptowanym wzorcu F1041 (ok. 19–29 tys.); galera o ok. 10% ponad 30 tys. z tematu kamienia, którego to kryterium G9 nie przenosi |
| tsc zielony | `node_modules/.bin/tsc --noEmit -p .`: exit 0 | spełnione |
| Test modeli tematu zielony | `node tools/braz-g9-modele-test.cjs`: 25 PASS, 0 FAIL | spełnione |
| Istniejące testy modeli zielone / bez nowych regresji | static-merge 9/0, small-part-lod 24/0, overlay-sync 17/0, material-pool 7/0, model-pool 6/0, geometry-pool 18/0, commander-star-emblem 12/0, unit-info-card-contract 23/0, siege-tower-breach 47/0, battle-siege-machines-walls OK, battle-commander-star 17/0, battle-side-colors-3d OK, deferred-reveal-dim 19/0, ambush-deploy (line-width, lineside-guard, scene, wiring, zone-visual) PASS, battle-* (c-shape, attack-dir, cap-500, cavalry-flank, flanks, initial-placement) PASS | spełnione |
| j.w. — testy czerwone także na bazie | map-models-scale-2x 150/135 na bazie i po, ta sama lista FAIL; army-stack-limit, unit-info-card-entitycard-migration: ten sam błąd na bazie; unit-card-3d-preview-coverage: exit 1 na obu (brak loadera .webp w teście) | brak nowych regresji |
| Zakaz `npm run build`/`dev` w `gra/`, bez deployu i merge | brak artefaktów buildu w diffie; `git branch -a --contains 9b59970ad` → tylko claude-wip/braz-G9 | spełnione w zakresie widocznym w Git |

Niezmierzone i dlaczego:
- Jakość „co najmniej 5–6/10” i styl F1041: ocena wzrokowa, należy do właściciela. Na zrzutach styl i czytelność są wyraźnie lepsze niż przed; przebicia z ustaleń 1–3 ją obniżają.
- „Opis przed kodem”: Git nie pokazuje kolejności (opis wszedł commitem po kodzie).
- Sonnet / effort high dla wszystkich ról: commity mają stopkę Sonnet, effortu z repo nie widać.
- Zakaz `git add -A`: historii poleceń nie widać; commity zawierają tylko pliki z allowlisty.
- `memory-static-ascii-bundle-test`: wymaga zbudowanych dist (zakaz buildu).
- `ambush-deploy-identity-test`: SKIP (wymaga AMBUSH_BASE_GRA).
- Wydajność na prawdziwym GPU: nie zmierzona.

## Uwagi bez wymogu poprawki w tym temacie

- Poza `atak` galery nie jest wywoływana przez grę (tylko harness i test); w niej sztag dziobowy przecina płat żagla u góry.
- `units.ts` `attachEmbarkBoat` ma dziób na −Z, a jednostki patrzą w +Z; to stan sprzed tematu, osobna sprawa.

Uwaga o metodzie: nie czytałem raportów 10–12 tego tematu. Czytałem wytwory z katalogu runu (opisy, pomiary, harness, zrzuty), a przy szukaniu wzorca budżetu trójkątów wyszukiwanie pokazało pojedyncze linie raportów tematu KAMIEN-G1.
