STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G3

GOAL: modele rydwanów (konny, kapadokijski, na wołach) w jakości co najmniej 5–6/10, w tym samym stylu Roblox co nowe jednostki epoki Kamienia z F1041.

ZMIANY/COMMIT:
- Kod, opisy, harness, zrzuty i pomiary: b63fa1d14a3459d04155b4935c83501f568737d7 (baza: dispatch 723f6596d, gałąź claude-wip/braz-G3). Ten raport jest w osobnym commicie na tej samej gałęzi.
- gra/src/render/braz-rydwan-konny-opus5.ts: model zbudowany od nowa. Dwie pełne postacie z twarzami (woźnica z lejcami, wojownik z włócznią i tarczą), krępe konie gniady i płowy, koła 4-szprychowe, gięta skrzynia otwarta z tyłu, kołczan i proporzec.
- gra/src/render/braz-rydwan-kapadokijski-opus5.ts: model zbudowany od nowa. Załoga trzyosobowa w hełmach stożkowych (woźnica, włócznik, tarczownik z tarczą ósemkową), szersza skrzynia z plecionki, oś pośrodku, koła 6-szprychowe, konie siwy i ciemnogniady.
- gra/src/render/braz-rydwan-czesci.ts (nowy, z allowlisty braz-*.ts): wspólne koło, burta, włócznia, koń i załogant. Plik kamien-ksztalty-g3.ts jest tylko importowany.
- gra/src/render/braz-rydwan-woly-opus5.ts: bez zmian. Jednostka była przebudowana w tym stylu już w F1041 (a3e12ef35; w units.json Epoka = Kamień) i po obejrzeniu zrzutów próg uznałem za spełniony.
- Nazwy eksportów są zachowane. units.ts, pliki wspólne z epoką Kamienia i logika gry nie były zmieniane.
- Katalog runu: opisy-jednostek.md (napisany przed kodem, potem poprawione trzy wymiary kapadokijskiego), harness/, zrzuty/, pomiary/.

TESTY:

Zrzuty (headless Chromium, swiftshader, światła jak w stylu roblox, heks kontrolny):
- przed i po: zrzuty/konny-przed-po.png, kapadokijski-przed-po.png, woly-przed-po.png (woły: oba wiersze identyczne),
- duże „po”: zrzuty/konny-po.png, kapadokijski-po.png, woly-po.png,
- cztery kolory gracza: zrzuty/kolory-gracza.png.

Pomiary (pomiary/stats.json), przed -> po:

| Jednostka | Draw calls | Trójkąty z bliska | LOD d=8 | LOD d=16 | LOD d=32 | Promień (j.a.) |
|---|---|---|---|---|---|---|
| Rydwan konny | 20 -> 4 | 1936 -> 26958 | 1816 -> 24398 | 1620 -> 17050 | 1168 -> 12426 | 0,584 -> 0,546 |
| Rydwan Kapadokijski | 16 -> 4 | 2096 -> 29884 | 1928 -> 26382 | 1812 -> 18056 | 1288 -> 13744 | 0,661 -> 0,577 |
| Rydwan (woły), bez zmian | 4 | 30042 | 25526 | 20042 | 13254 | 0,517 |

LOD: trójkąty po SmallPartLod przy odległości kamery 8/16/32, FOV 50, wysokość 900 px. minY po zmianie = 0 dla obu przebudowanych.

Kolor gracza (pomiary/kolor-gracza.json), udział pikseli figurki zależnych od koloru, przed -> po:

| Jednostka | Widok gry z przodu | Widok 3/4 z tyłu |
|---|---|---|
| Rydwan konny | 15,7% -> 22,4% | 4,9% -> 20,1% |
| Rydwan Kapadokijski | 13,2% -> 17,1% | 0,1% -> 10,3% |

Dwa tokeny w różnych kolorach współdzielą wszystkie 4 geometrie.

Bramki:
- npx tsc --noEmit -p . w gra/: przed exit 0, po exit 0. Z --noUnusedLocals brak trafień w braz-rydwan*.
- node tools/memory-unit-static-merge-test.cjs (prawdziwy UnitRenderer, 170 żetonów): przed 9/9, po 9/9. Meshe po scaleniu 2729 -> 2673, draw calls 3664 -> 3608 (limit 4248).
- node tools/small-part-lod-test.cjs: po 24/24 (przed zmianą nie uruchamiany).
- node tools/unit-card-3d-preview-coverage-test.cjs: FAIL (exit 1), błąd budowania „No loader is configured for .webp” w plikach src/ui. Te same pierwsze błędy i liczba 7 na bazie 723f6596d, więc błąd istniał przed zmianą. Test nie sprawdza więc nic w tym runie; naprawa jest poza allowlistą.
- git diff --check: czysto. Harness zrzutów: 0 błędów strony.

Jak odtworzyć zrzuty (po npm ci w gra/):
node harness/build.mjs <katalog-bundle>
node harness/run.mjs <katalog-bundle> <katalog-runu> sheets,po,stats,colors

UWAGI DO OCENY:
1. Trójkąty obu przebudowanych rydwanów rosną około 14 razy. Uznałem to za zgodne z kryterium „bez rażącego wzrostu”, bo wynik mieści się w budżecie epoki Kamienia (rydwan na wołach ma 30042), a draw calls spadają 5 i 4 razy. Jeśli kryterium należy czytać względem stanu „przed”, to nie jest spełnione i wymaga decyzji właściciela. Kapadokijski ma zapas tylko 116 trójkątów do 30 tys.
2. Treść zadania Operatora zawierała „NIE zmieniasz gra/ (web tylko przez git show)”, a dispatch wymienia w allowliście pliki w gra/src/render i wymaga zmiany modeli. Wykonałem dispatch: w gra/ zmienione są wyłącznie trzy pliki z allowlisty.
3. Próg 5–6/10 to moja ocena ze zrzutów. Ostateczna ocena należy do właściciela.
4. NIE_ZMIERZONO: wygląd w uruchomionej grze na prawdziwej mapie, FPS, pamięć, sprzęt z GPU.
5. Zależności zainstalowałem przez npm ci z gra/package*.json w scratchpadzie i podlinkowałem do worktree. Link i katalog tymczasowy są usunięte, więc Evaluator musi zrobić własne npm ci.
6. Cargo nie było używane, aplikacja Tauri nie była uruchamiana, nie było npm run build ani npm run dev.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Evaluator, potem Final Control; po nich ocena właściciela ze zrzutów. Port do Rust dopiero po akceptacji wersji webowej.

DEPLOY/PUSH: NIE WYKONANO
