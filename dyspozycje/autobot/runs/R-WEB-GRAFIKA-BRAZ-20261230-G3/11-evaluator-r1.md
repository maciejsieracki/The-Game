STATUS: PASS-WITH-NOTES (jedna wada do naprawy przez Obronę przed Final Control)

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G3

GOAL: modele rydwanów (konny, kapadokijski, na wołach) w jakości co najmniej 5–6/10, w tym samym stylu Roblox co nowe jednostki epoki Kamienia z F1041.

ZMIANY/COMMIT:
- Oceniany commit: 806cae64be6bda4a19e13a5b9dab89e76ae0d99b (kod w b63fa1d14, baza 723f6596d). Evaluator nie zmieniał kodu i nie commitował. Dodany tylko ten raport.
- Zakres diffu zgodny z allowlistą: braz-rydwan-konny-opus5.ts, braz-rydwan-kapadokijski-opus5.ts, nowy braz-rydwan-czesci.ts i katalog runu. Pliki wspólne z epoką Kamienia, units.ts, logika gry i gra/tools bez zmian. `git diff --check` czysto.

USTALENIA:

1. gra/src/render/braz-rydwan-kapadokijski-opus5.ts:212-213 (włócznik, lewa ręka) i :219-220 (tarczownik, prawa ręka): obie ręce "na poręczy" są rozciągnięte. Odległość bark-dłoń w układzie załoganta wynosi 0,892 i 0,859 przy zasięgu ręki 0,59 (0,30 + 0,29), czyli 151% i 146%. Przedramię ma 0,59 i 0,56 zamiast 0,29, około dwa razy za długie. `elbowIK` przycina odległość tylko dla łokcia, a `limb3` w `crewman().hand()` (braz-rydwan-czesci.ts:288-298) rysuje rękę do faktycznej dłoni. Na renderze z przodu i 3/4 widać długie proste pręty do poręczy, a środkowy woźnica wygląda, jakby miał dodatkową parę rąk.
   - Oczekiwana poprawka: odległość bark-dłoń nie większa niż 0,59 dla obu rąk.
   - Uwaga: samo przesunięcie dłoni wzdłuż poręczy nie wystarczy. Pion bark-dłoń to 1,29 − 0,682 = 0,608, więcej niż 0,59, więc poręcz na tej wysokości jest poza zasięgiem z każdej pozycji w poziomie. Trzeba zmienić chwyt (np. druga ręka włócznika na drzewcu, tarczownik na krawędzi tarczy albo na uchwycie wyżej) albo geometrię (wyższa poręcz, niższa lub pochylona postać).
   - Po poprawce: utrzymać poniżej 30 000 trójkątów (zapas 116), odświeżyć zrzuty, pomiary i opis (opisy-jednostek.md, punkty o włóczniku i tarczowniku).

POZOSTAŁE UWAGI (nie wymagają naprawy przed FC):
- Trójkąty z bliska: konny 1936 -> 26958, kapadokijski 2096 -> 29884 (około 14 razy), przy d=32 około 11 razy. Draw calls 20 -> 4 i 16 -> 4. Mieści się w limicie 30 tys. przyjętym dla epoki Kamienia. Czytane względem stanu "przed" to duży wzrost. Operator to uczciwie zgłosił, właściciel powinien to widzieć.
- Rydwan na wołach bez zmian (przed i po identyczne). Jest w units.json jako Epoka = Kamień i ma styl z F1041. Ocena właściciela potwierdzi, czy to wystarcza, bo dispatch wymienia go na liście.
- opisy-jednostek.md mówi "mniej niż 30 000 trójkątów (jak rydwan na wołach)", a woły mają 30042.
- braz-rydwan-konny-opus5.ts:60-61: nieaktualny komentarz o podłodze "z dwiema poprzeczkami", w modelu jest 6 desek.
- Barki skrajnych członków załogi kapadokijskiej lekko przenikają woźnicę (rozstaw 0,5, zasięg barku 0,344, częściowo ratuje przesunięcie w Z). Na zrzutach mało widoczne.
- Próg jakości 5–6/10 ocenia właściciel. Moim zdaniem oba przebudowane modele są wyraźnie lepsze niż "przed", a jedyną wyraźną wadą, jaką znalazłem, jest punkt 1.

TESTY (własny świeży worktree, własne `npm ci` w gra/):
- `npx tsc --noEmit -p .`: exit 0. Z `--noUnusedLocals` 0 trafień w braz-rydwan*.
- memory-unit-static-merge-test: po 9/9 (meshe 2673, draw calls 3608), na bazie 9/9 (2729, 3664). Zgodne z raportem.
- small-part-lod-test: 24/24.
- Harness Operatora uruchomiony od nowa: 0 błędów strony, stats.json i kolor-gracza.json identyczne, wszystkie 7 zrzutów identyczne bajt w bajt.
- Kolor gracza: cztery kolory widoczne na wszystkich trzech jednostkach (obejrzane), geometrie wspólne 4/4. Udział pikseli gracza jak w raporcie.
- Każda jednostka ma zrzut przed/po w katalogu runu (obejrzane). Dodatkowe zbliżenia Evaluatora: /tmp/claude-0/s/652261097068/scr-braz-G3/zoom2.png, zoom-kapadokijski.png, zoom-konny.png w tym samym katalogu.
- Pozostałe testy importujące units.ts, render/units lub braz-rydwan:
  - zielone: ambush-deploy (line-width, lineside-guard, scene, wiring, zone-visual), battle (ambush-c-shape, attack-dir, cap-500, cavalry-flank-default, commander-star, deploy-cavalry-flanks, initial-placement, side-colors-3d), commander-star-emblem, et-turn-lbl, general-hex-ring, improvement-build-highlight, material-pool-pixel 7/0, model-pool-pixel 6/0, unit-deferred-reveal 19/0, unit-info-card-contract 23/0, unit-renderer-overlay-sync 17/0, zelazo-falanga, zelazo-mezopotamia, zelazo-super-rzym-grecja.
  - czerwone tak samo na bazie 723f6596d (ten sam kod wyjścia, a dla testów zelazo te same liczby pass/fail): ambush-deploy-identity (exit 2), army-stack-limit (exit 1), memory-static-geometry-pool (exit 2), unit-info-card-entitycard-migration (exit 1), unit-card-3d-preview-coverage (exit 1, brak loadera .webp), zelazo: celtowie-miecznik-rydwan 81/1, celtowie-soldurii-gaesatae 41/1, jezdziec-oszczepami 55/2, katapulta 20/2, konnica-asyryjska 30/1, slowianie-zulusi 74/1, srodziemnomorze 82/1.
  - hotseat-etap6e-render-noop: NIE_ZMIERZONO (przekroczony limit czasu 590 s po zbudowaniu trzech paczek).
- NIE_ZMIERZONO: wygląd w uruchomionej grze na mapie, FPS, pamięć, sprzęt z GPU. NIE_ZWERYFIKOWANO: czy opisy powstały przed kodem (jeden wspólny commit).
- Oba worktree Evaluatora usunięte. Cargo i Tauri nie były używane, nie było npm run build ani dev.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Obrona naprawia punkt 1 (ten sam model co Operator), potem Final Control i ocena właściciela ze zrzutów.

DEPLOY/PUSH: NIE WYKONANO
