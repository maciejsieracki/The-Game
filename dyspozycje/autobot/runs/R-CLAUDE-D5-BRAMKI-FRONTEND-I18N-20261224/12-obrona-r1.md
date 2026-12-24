# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224
GOAL: kto zmienia frontend albo teksty (src-tauri/frontend-v2/**, locales/**), dowie się przed pushem o tym samym błędzie, który pokazałoby CI (frontend-v2.yml bez przeglądarki), w ok. 2 minuty.
RUNDA: 1/5 (obrona)
BAZA: 39b063ed51748ccc84115e3606d27e9b84abef4a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bramki-frontend, gałąź claude-wip/d5-bramki-frontend (worktree nie usunięty)

## ZMIANY/COMMIT

- Commit kodu obrony: `809003f64` (D5 bramki-frontend: obrona r1, zarzuty 1-2). Zmienione pliki: `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`.
- Commit raportu: ostatni commit gałęzi (SHA w polu `commit` odpowiedzi): tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224/12-obrona-r1.md`.
- Allowlista zachowana. Bez zmian: `gra/`, `src-tauri/frontend-v2/**`, `locales/**`, `.github/workflows/**`, `WERSJE.md`, `tools/bramki-przed-push.mjs`.
- Commit kodu 9a707c9b8 i jego komunikat NIE są przepisywane (historia zostaje). Korekta wordingu jest w 809003f64 i w mapie.
- Nie pushowano, nie tworzono PR, nie mergowano. Nie uruchamiano natywnej aplikacji Tauri. Cargo nie było używane (brak katalogu .target do usunięcia).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — harness:newgame-rust-path zostaje w lokalnych bramkach jako nowa bramka `frontend-v2-newgame-rust-path` (szybka).
   - Mapa, `tools/bramki-przed-push.map.json`, blok `frontend-v2-newgame-rust-path`: `polecenia` = `bash -c` z `git -C "$root" archive edb8fb56115e9dec0a58614dfb23ca6173d60c9a gra/src gra/data | tar -x -C "$pin_dir"` i `npm run harness:newgame-rust-path -- --pin-dir "$pin_dir"`, `mktemp -d` i `trap` na sprzątanie; `wymagaObiektowGit`: `["edb8fb56115e9dec0a58614dfb23ca6173d60c9a"]`; `szybka: true`.
   - Podpięcie (mapa, `tools/bramki-przed-push.map.json`): reguła `src-tauri/frontend-v2/**` (linia 287), reguła `gra/**` + frontend-v2.yml (linia 326), reguła `locales/**` (linia 341); `workflowy["frontend-v2.yml"].lokalne` (linia 401); `tylkoCI` frontend-v2.yml (linia 412) skrócone do samego Chromium/Playwright, z odesłaniem do bramki lokalnej.
   - Test granic: `tools/bramki-przed-push.test.mjs` (linie 417-419) zawężony do katalogu (`gate.katalog` nie zaczyna się od `gra`) i do `npm run build|dev`. Zakaz `gra/` w argv usunięto, bo R-PROC-AUTOBOT §9 pkt 1 (`docs/decyzje/R-PROC-AUTOBOT.md`, ok. linia 691) dotyczy wyłącznie `npm run build` i `npm run dev`. Odczyt przez git archive jest read-only i robi to samo co frontend-v2.yml.
   - Nowe testy: `B1: the newgame-rust-path gate reads the pin from the repository root...` (polecenie, pin, brak build/dev) oraz `B1: the newgame-rust-path gate is a local gate of frontend-v2.yml and is selected by every rule that selects the fast frontend gate`.
   - Dowód na żywo, nie tylko testy mapy: (a) `runGate` z `tools/bramki-przed-push.mjs` na prawdziwym wpisie mapy: `{"status":"ZIELONA","real":2.08,"user":2.08,"sys":0.26}`; (b) ten sam argv uruchomiony ręcznie: `PIN_DIR=...tmp.6ezPZsNzpA`, `run-newgame-rust-path: exit=0 przypadków=24 niespełnionych=0`, `EXIT=0`; katalog tymczasowy usunięty przez trap (0 pozostałości). Pomiar git archive: `real 0,375 s`, 65 MB, zmierzone w tej rundzie.
   - Koszt: ok. 2 s do bramki szybkiej (pomiar powyżej). Bramka `frontend-v2-szybkie` (99-102 s) nie zmieniona.
   - Wybór przeciw uzasadnieniu „zostaje w CI": wybrano wariant z zarzutu, bo koszt jest mały i nie łamie żadnej reguły.

2. PRZYJMUJĘ — „w kolejnosci CI” było nieprawdziwe. Kolejność bramki (typecheck, typecheck:harness, check, harness:i18n, mutacje) jest kolejnością z dispatchu. CI ma: check, harness:i18n, typecheck:harness, mutacje, typecheck (`.github/workflows/frontend-v2.yml`, ok. linie 132-171). Naprawiono wording, nie kolejność:
   - opis `frontend-v2-szybkie` w mapie (ok. linia 88): „w kolejnosci z dispatchu (typecheck pierwszy, ok. 3 s; CI ma inna kolejnosc: check, harness:i18n, typecheck:harness, mutacje, typecheck; wynik i zestaw polecen ten sam)”;
   - nazwa testu B1 (linia 757 `tools/bramki-przed-push.test.mjs`): „... in dispatch order”;
   - komentarz nad testami frontendu (ok. linia 748): „in dispatch order (not CI order)”.
   - `grep -rn "CI order\|w kolejnosci CI" tools/bramki-przed-push.map.json tools/bramki-przed-push.test.mjs` zwraca tylko poprawiony komentarz.
   - Komunikat commitu 9a707c9b8 (linia 7 treści: „w kolejnosci CI”) nie jest przepisywany, bo gałąź nie jest wypchnięta, ale przepisanie historii to decyzja orkiestratora, nie tematu. Korekta jest w 809003f64.

3. ODRZUCAM — naprawy nie wykonuję; ostrzeżenie jest trafne i zostaje (nieblokujące, zgodnie z zarzutem).
   - `tools/bramki-przed-push.test.mjs:817` (i :805) to asercja `assert.equal(result.status, 'NIE SPRAWDZONO')`. Literał jest stałą statusu narzędzia: `tools/bramki-przed-push.mjs:287` i `:444`. Zmiana samej asercji w teście rozjechałaby test z narzędziem.
   - Dispatch (00-dispatch.md, sekcja „BRAMKI”) określa konwencję: „teksty dla użytkownika narzędzia po polsku bez znaków diakrytycznych, jak dotąd w mapie”.
   - Lint: `node tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5` → `new-code-en: 0 hit(s); 4 warning(s)`, exit 0. Liczba ostrzeżeń nie zmieniła się.

## TESTY

- `node --test tools/bramki-przed-push.test.mjs`: 58/58 zielone (było 56/56; dodane 2 testy nowej bramki, usunięte zakaz `gra/` w argv).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 240/240 zielone, 0 fail (także po commicie).
- `git diff --check 39b063ed5 HEAD`: exit 0.
- `JSON.parse` mapy: OK.
- `actionlint -no-color`: exit 0 (brak zmian w workflow).
- `tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5`: 0 blokujących, 4 ostrzeżenia niebloking (opisane w odp. 3), exit 0.
- Nowa bramka przez `runGate` na prawdziwej mapie: ZIELONA, 2,08 s real. Ręczny przebieg argv: `exit=0 przypadków=24 niespełnionych=0`.
- Nie uruchomiono pełnego przebiegu CLI `node tools/bramki-przed-push.mjs --base 39b063ed5`: w diffie nie ma zmian we frontendzie, więc CLI nie wybiera bramek frontendu (poprawne zachowanie). Pełny przebieg frontend-v2-szybkie był w rundzie Operatora.

## BLOKADY

- Brak blokad w zakresie obrony.
- Komunikat commitu 9a707c9b8 zawiera „w kolejnosci CI”. Nie zmieniano go (historia). Do decyzji orkiestratora przed ewentualnym pushem (przepisanie lokalnej, niewypchniętej gałęzi).
- Odstępstwo od dispatchu: trailer commitu. Dispatch prosi o `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z wytycznymi atrybucji w sesji. Drugi trailer `Claude-Session` jest identyczny. Takie samo odstępstwo jest w 10-operator-r1.md.
- Pin edb8fb56 jest w lokalnej bazie obiektów (potwierdzone `git cat-file`); brak pinu nie był testowany na żywo (ścieżka pokryta testem jednostkowym z rundy Operatora).

## RUNDY

1/5. Obrona wykonana; brak powtórek. Werdykt Evaluatora z 11-evaluator-r1.md nie był dostępny w worktree; zarzuty wzięto z dispatchu.

## NASTĘPNY KROK

Evaluator (ponowna ocena 809003f64 i tego raportu), potem Final Control (13-final-control-r1.md). Integracja i deploy wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.

## DEPLOY/PUSH: NIE WYKONANO
