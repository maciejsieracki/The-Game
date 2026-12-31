STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.

ZMIANY/COMMIT: oceniany 26bcce9bab4f2c1f36d970ec3a52f1821650d1e3 (kod w 40df7dab3e, baza rundy 7: f812b0b066, baza tematu: 641d0eda3d). Evaluator nie zmieniał kodu i nie commitował (tylko ten raport).
- Zakres 641d0eda3d..26bcce9bab: .github/scripts/playwright-deps.sh i apt-install.test.sh, .github/workflows/tools-testy.yml, tools/fixtures-{generatory,repro}{,.test}.mjs, katalog runu. Zgodny z allowlistą (skrypt i test rozszerzone dopiskiem r6). Brak zmian w gra/ i rust-port/. Diff kodu przeczytany w całości.
- Runda 7: tools/fixtures-generatory.mjs, jego test, komentarz w tools-testy.yml (kroki bez zmian), komentarz w fixtures-repro.mjs.
- Oba ustalenia Final Control r6 naprawione: (1) bez chromium-1194 receptury BROWSER nie są uruchamiane, jest NOT CHECKED z powodem i kod 2; (2) "reproduced" liczy tylko wyniki ok.

TESTY (własny świeży worktree, później usunięty):
- Cały strażnik, node tools/fixtures-generatory.mjs:
  - PLAYWRIGHT_BROWSERS_PATH nieustawiona: rc=2, NOT CHECKED, 24 linie ok, 7 OPEN, 0 stosów, "BROWSER: 0 reproduced, 0 failed, 5 not checked, 7 open"; 160 s.
  - /opt/pw-browsers (tylko 1243): rc=2, ten sam wynik z powodem "chromium-1194 not found"; 170 s.
  - pusty katalog chromium-1194: rc=1, 5 razy FAIL, "BROWSER: 0 reproduced, 5 failed, 0 not checked, 7 open"; 155 s.
- node --test: fixtures-generatory 18/18, fixtures-repro 17/17; wszystkie pliki tools/**/*.test.mjs osobno: 791 pass, 0 fail.
- Mutacje w runGuard/recipeSelection/browserCounts, 5 z 5 czerwone: brak pomijania BROWSER; licznik zawsze "reproduced"; kod 0 zamiast 2; brak przeglądarki przykrywa inny problem (2 zamiast 1); brak preflightu.
- apt-install.test.sh: "all tests pass". actionlint (wszystkie workflow): rc=0.
- KOD-EN (tools/i18n/check-new-code-en.mjs, bazy f812b0b066 i 641d0eda3d): 0 trafień. git diff --check 641d0eda3d..HEAD: czysto.
- git merge-tree z origin/rust-port-wip/civ3-claude-20261220: bez konfliktu (testów na drzewie po scaleniu nie uruchamiałem).
- Liczby zgodne z raportem 34-operator-r7.md.
- Cargo i natywna aplikacja nie były uruchamiane; .target nie powstał.

USTALENIA: brak wad w zakresie tematu wymagających Obrony.

Uwagi:
- Kryteria: K1 (12 BROWSER w INVENTORY z powodem), K3 (nic nie instalowałem), K4 zmierzone. K2: brak przeglądarki daje kod niezerowy w CI i NIE SPRAWDZONO lokalnie; uruchamianych jest 5 z 12 generatorów, 7 jest OPEN (zawężenie z rundy 4).
- Preflight sprawdza tylko PLAYWRIGHT_BROWSERS_PATH/chromium-1194. Maszyna z pinem w /opt/pw-browsers bez ustawionej zmiennej dostanie NOT CHECKED (bezpieczna strona).
- Raporty 31-evaluator-r6.md, 33-final-control-r6.md i ten plik są w worktree nieśledzone; przed integracją warto je dodać do gałęzi.

BLOKADY: brak. Do potwierdzenia dopiero w CI: instalacja paczek i Chromium 141 na ubuntu-24.04, dowiązania /opt, zgodność bajtów pięciu receptur, czas joba.

RUNDY: 7/10
NASTĘPNY KROK: Final Control; po integracji i wypchnięciu (osobna autoryzacja) przebieg CI joba "Fixture generators".
DEPLOY/PUSH: NIE WYKONANO
