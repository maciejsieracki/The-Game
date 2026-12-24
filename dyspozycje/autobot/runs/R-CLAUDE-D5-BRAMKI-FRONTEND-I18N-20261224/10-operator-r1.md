# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224
GOAL: kto zmienia frontend albo teksty (src-tauri/frontend-v2/**, locales/**), dowie się przed pushem o tym samym błędzie, który pokazałoby CI (frontend-v2.yml bez przeglądarki), w ok. 2 minuty.
RUNDA: 1/5
BAZA: 39b063ed51748ccc84115e3606d27e9b84abef4a (gałąź poz. 69; pomiary i bramki liczone od tej bazy: `--base 39b063ed5`)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bramki-frontend, gałąź claude-wip/d5-bramki-frontend (worktree nie usunięty)

## ZMIANY/COMMIT

- Commit kodu: `9a707c9b8` (D5 bramki-frontend: lokalne bramki frontend-v2 i bramka testow node).
- Commit raportu: ostatni commit gałęzi (SHA w polu `commit` odpowiedzi) — tylko ten plik.
- Allowlista (zachowana): `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.mjs` (potrzebne: obsługa pinów i podpowiedzi przy NIE SPRAWDZONO), `tools/bramki-przed-push.test.mjs`, `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224/10-operator-r1.md`.
- Bez zmian: `gra/`, `src-tauri/frontend-v2/**` (sprawdzony stan = HEAD), `locales/**`, `.github/workflows/**`, `WERSJE.md`. Mutacje na locales i na frontendzie wykonane na kopii pliku i cofnięte przez `cp` (w tym `git diff --quiet` po każdej). Git status czysty poza allowlistą.
- Nie pushowano, nie tworzono PR, nie mergowano. DEPLOY/PUSH: NIE WYKONANO.

### Co zmieniono

1. Bramka `frontend-v2-typecheck` (tylko `npm run typecheck`) zastąpiona bramką `frontend-v2-szybkie` (szybka): `npm run typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`, w kolejności CI. Wymaga `node_modules` i pinów weba.
2. Nowa bramka `frontend-v2-testy-node` (`szybka: false`, tylko z `--pelne`): `find src tools -name '*.test.mjs'`, jak w frontend-v2.yml, bez `tools/check-frontend-ci-paths.test.mjs` (ten plik ma bramkę `frontend-ci-sciezki-testy`, więc nie biegnie dwa razy — B5). Pusta lista = błąd.
3. Podział wg pola `szybka` (dozwolony dispatchem, bo całość nie mieści się w celu): pomiar pokazał ok. 128 s real na same testy node, więc nie weszły do szybkiej bramki. Czas zapisany w opisie bramki.
4. `harness:newgame-rust-path` (1,3 s) zostaje w CI: czyta `gra/src` i `gra/data` z pinu przez `git archive`, a test granic mapy („nothing runs in gra/”) nie pozwala wiązać bramki z `gra/`. Wpisane do `tylkoCI` z powodem i komendą do ręcznego uruchomienia. Pełny archiwum drzewa edb8fb56 (425 MiB) odrzucone jako koszt.
5. Brak `node_modules` albo obiektu pinu: `NIE SPRAWDZONO` z podpowiedzią (`cd src-tauri/frontend-v2 && npm ci`; `git fetch --no-tags --depth=1 origin <sha>`). Nowe pole mapy `wymagaObiektowGit` i `podpowiedz`; runner sprawdza obiekty przez `git cat-file`, nie pobiera ich sam.
6. Mapa: reguły `src-tauri/frontend-v2/**`, `locales/**` i wzorce frontend-v2.yml wybierają `frontend-v2-szybkie` i `frontend-v2-testy-node`. `workflowy.frontend-v2.yml.lokalne` = `[frontend-v2-szybkie, frontend-v2-testy-node, frontend-ci-sciezki-testy]`. Rozbieżność `node --test "${files[@]}"` ma nowy powód (bramka długa, argv `bash -c`). Rozbieżność `check-frontend-ci-paths --dynamic` bez zmian. `tylkoCI` doprecyzowane (Chromium/Playwright, newgame-rust-path).
7. Testy skryptu: 7 nowych (B1 ×3, B3 ×2, B4, B5); K6 przemianowany na `frontend-v2-szybkie`. Łącznie 56 w pliku (było 49).

## POMIAR PRZED / PO (ta maszyna, 4 rdzenie, równoległe inne tematy)

Każde polecenie 3 razy, wartości to średnia; real / user w sekundach (sys w pliku wyników).

| Polecenie | PRZED real / user | PO real / user |
|---|---|---|
| npm run typecheck | 2,98 / 5,96 | 3,19 / 6,19 |
| npm run typecheck:harness | 2,03 / 4,13 | 2,19 / 4,28 |
| npm run check | 14,31 / 15,23 | 12,99 / 15,44 |
| npm run harness:i18n | 3,45 / 3,17 | 2,91 / 3,29 |
| npm run harness:i18n:mutate | 86,09 / 94,56 (82–94 real) | 92,00 / 92,91 (90–95 real) |
| suma bramki szybkiej (5 poleceń) | 108,9 / 123,1 | 113,3 / 122,1 |
| node --test (wszystkie *.test.mjs) | 128,29 / 231,02 (121–135 real) | 128,54 / 218,35 (110–156 real) |
| npm run harness:newgame-rust-path | 1,30 / 1,41 | 1,74 / 1,42 (poza bramkami, tylko pomiar) |
| npm run test:i18n (nie ma w CI) | 0,49 / 0,42 | 0,32 / 0,37 |

Wniosek: samo wykonanie poleceń nie zmieniło się (zmienił się wybór bramek). Bramka szybka wynosi ok. 100–113 s, czyli w celu 2 minut; mutacje harness:i18n:mutate to ok. 90 s z tego. Rozrzut node --test (110–156 s) pochodzi od obciążenia maszyny (inne tematy na 4 rdzeniach). Surowe dane: `/tmp/claude-0/s/978716030049/scratchpad/d5-pomiar/wyniki-PRZED.tsv` i `wyniki-PO.tsv`.

## TESTY

Dowody uruchomione na tej maszynie (wszystkie na zmianach z commitu 9a707c9b8):

- `node --test tools/bramki-przed-push.test.mjs`: 56/56 zielone.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (bramki z dispatchu): 238/238 zielone, 0 fail.
- `actionlint -no-color`: exit 0 (workflow nie zmieniane).
- `git diff --check 39b063ed5 HEAD`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5`: 0 trafień blokujących; 108 linii w 2 plikach; 4 ostrzeżenia niebloking (polskie literały użytkownika: `brak`, `SPRAWDZ`, w liniach dotkniętych zmianą; zgodnie z konwencją mapy).
- Lista testów node z mapy (dry run tej samej komendy, bez uruchamiania): 79 plików, bez pliku strażnika; pusta lista daje exit 1.

Prawdziwe przebiegi `node tools/bramki-przed-push.mjs --base 39b063ed51748ccc84115e3606d27e9b84abef4a`:

- **A. Mała zmiana we frontendzie** (komentarz dopisany do `src-tauri/frontend-v2/src/main.ts`, potem przywrócony): `frontend-v2-szybkie` ZIELONA, 99,0 s real / 117,2 s user; cały bieg 100,6 s real; exit 0. Długie `frontend-v2-testy-node`, `bridge-contract-cjs`, `frontend-v2.yml (tylko CI)` wypisane jako NIE URUCHOMIONO. Wynik: `/tmp/claude-0/s/978716030049/scratchpad/d5-pomiar/real-A-frontend.txt`.
- **B. Zmiana w locales** (komentarz `# D5 probe` w `locales/en/common.ftl`, potem przywrócony): `frontend-v2-szybkie` ZIELONA, 102,0 s real / 117,5 s user; exit 0. Wynik: `/tmp/claude-0/s/978716030049/scratchpad/d5-pomiar/real-B-locales.txt`.
- **B2 (błąd typu K2, D2-55)**: z `locales/en/common.ftl` usunięto klucz `language-label` (kopia w scratchpadzie, potem przywrócony, `git diff --quiet` OK). Wynik: `frontend-v2-szybkie` CZERWONA na `npm run harness:i18n` (kod 1); powód w harnessie: „klucz używany w src/ (ui/languageSwitch.ts) nieobecny w locales/en: language-label”; `WYNIK: CZERWONA`, exit 1; czas do czerwieni 19,7 s. Wynik: `/tmp/claude-0/s/978716030049/scratchpad/d5-pomiar/b2-czerwien.txt`.
- **B3 (brak środowiska)**: zmiana frontendu + odłożony `node_modules` (przywrócony, 43 wpisy): `frontend-v2-szybkie` NIE SPRAWDZONO, powód „brak src-tauri/frontend-v2/node_modules; co uruchomic: cd src-tauri/frontend-v2 && npm ci …”, `WYNIK: NIEPELNY`, exit 2, nic nie zielone. Wynik: `/tmp/claude-0/s/978716030049/scratchpad/d5-pomiar/b3-brak-node-modules.txt`.
- **B3 (piny)**: brak obiektu pinu nie został wywołany na żywo (nie usuwano obiektów git). Ścieżka kodu jest pokryta testem jednostkowym na fałszywym sha: `NIE SPRAWDZONO` z podpowiedzią `git fetch --no-tags --depth=1 origin`.

## SPEŁNIENIE KRYTERIÓW (B1–B6)

- B1: zmiana we frontend-v2/** lub locales/** wybiera `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate` (przebiegi A, B); testy node jako bramka długa z zapisanym czasem (128 s), bo nie mieszczą się w celu.
- B2: spełnione (przebieg B2).
- B3: spełnione dla node_modules (przebieg B3), dla pinów przez test jednostkowy.
- B4: `lokalne` zgodne z frontend-v2.yml; przeniesione polecenia wpisane; nieaktualna rozbieżność (typecheck jako jedyny lokalny) usunięta; `node --test` ma aktualny powód; test K2 przechodzi; piny w mapie = lista z workflow (test B4).
- B5: test „no command repeats across the selected gates” przechodzi; plik strażnika jest tylko w `frontend-ci-sciezki-testy`.
- B6: przebieg CI po pushu wykona dział. DEPLOY/PUSH: NIE WYKONANO.

## BLOKADY

- Brak blokad w zakresie tematu.
- Nie zweryfikowano na żywo brakującego pinu weba (tylko test jednostkowy).
- Harness Start Rust kreatora (`harness:newgame-rust-path`) zostaje w CI, nie lokalnie (test granic gra/). To świadoma decyzja, do przeglądu przez Evaluatora.
- Obserwacja poza zakresem: w czasie pomiaru PO agent proxy zalogował dwa odrzucone połączenia do hostów pobierania Playwright (403). Nie ustalono, który krok je wywołał. Kody wyjścia wszystkich poleceń: 0.
- Rozrzut czasu node --test (110–156 s) i przeciążenie maszyny przez równoległe tematy: czasy są orientacyjne.

## ODCHYLENIE OD DISPATCHU (do decyzji Evaluatora)

- Trailery commitu: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`, a wytyczne atrybucji w systemie (wyższe pierwszeństwo niż tekst skryptu) wskazują `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji z wytycznych systemu; drugi trailer `Claude-Session` jest identyczny.

## RUNDY

1/5. Brak powtórek. Brak werdyktu Evaluatora.

## NASTĘPNY KROK

Evaluator (11-evaluator-r1.md) na commicie 9a707c9b8 i tym raporcie; potem Final Control (13-final-control-r1.md). Integracja i deploy wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.

## DEPLOY/PUSH: NIE WYKONANO
