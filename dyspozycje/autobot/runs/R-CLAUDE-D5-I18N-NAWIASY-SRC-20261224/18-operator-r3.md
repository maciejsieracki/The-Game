# 18-operator-r3 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: Całe zdanie z interpunkcją jest w jednym kluczu; w PL gracz widzi dokładnie ten sam tekst co dziś, w EN pełne angielskie zdanie (bez zmian celu względem 00-dispatch).
ZMIANY/COMMIT:
- Kod i locales: bez zmian w tej rundzie. Ustalenie 1 (K07B-Z5 w `tools/dom-harness/verify-k07b-copies.mjs:29-30`) wymaga decyzji działu, patrz BLOKADY. Weryfikator nie został zmieniony (`git diff` tego pliku względem e7cf0f3c1: brak).
- 5e0184b60: scalenie origin/rust-port-wip/civ3-claude-20261220 (wtedy cd894f5ab). Zmieniony tylko `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (6+6).
- 67099e407: scalenie kolejnego tipu wip edd3010b7 (od tej chwili tip zdalny). Zmieniony tylko `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (1+1). Dokument nie wpływa na bramki; bramki były uruchomione przed tym scaleniem, a kod i locales są identyczne.
- Commit tego raportu: patrz pole `commit` w wyniku (plik `18-operator-r3.md`).
- Allowlista: brak zmian poza scaleniem wip i raportem.

TESTY (worktree wt-nawiasy-src, HEAD przed raportem 67099e407, frontend-v2, Node 22.24.0):
- `npm run typecheck` rc=0; `npm run typecheck:harness` rc=0.
- `npm run check` rc=0.
- `npm run test:i18n` rc=0.
- `npm run harness:i18n` rc=0, WYNIK: PASS.
- `npm run harness:i18n:mutate` rc=0; 32 z 32 mutacji CZERWONY (oczekiwane), zero ZIELONYCH.
- `npm run harness:newgame` rc=0; run-repin-ui2f-baza: oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0.
- Repin z `--web-dir` (`git archive 9b019a7d8 gra/src gra/data` do katalogu poza repo):
  - ui2c: rc=0, modułów=5 grup=10 wektorów=752, różnic=0.
  - ui3b: rc=0, scen=173 kroków=1049 zrzutów=22, różnic=0.
  - ui3c: rc=0, przypadków=696 png=12, różnic=0.
  - ui3d: rc=0, scen=10×2 kroków=282 zrzutów=18, różnic=0.
- `node --test` wszystkich 78 plików `*.test.mjs` (poza node_modules): rc=0, tests=722, pass=721, skipped=1, fail=0. Czas: real 2m33s, user 3m40s (przebieg równoległy z innymi tematami).
- `verify-k07b-copies.mjs --pin-dir` (pin 9b019a7d8): rc=0, bloków=23, niezgodnych=0, ORPHAN=0.
- `git diff --check 305c800a7 HEAD` rc=0; `git diff --check cd894f5ab HEAD` rc=0.
- Cargo: nie uruchamiano (brak zmian w Rust; katalog `.target` nie powstał).
- N2 (program porównawczy, pkt 4 ustaleń): `scratchpad/nawiasy/verify.mjs` na specs-a (19 przypadków), specs-b1 (14), specs-c (29): razem 62 przypadki, diffs=0. Bazą jest `locales` z `git archive 305c800a7` (zweryfikowane: identyczne z katalogiem bazowym programu). Logi: `scratchpad/r3-logs/n2-specs-*.log`.
- `tools/i18n/check-new-code-en.mjs --mode error` (pkt 3 ustaleń):
  - base cd894f5ab (= wspólny przodek z wip po scaleniu, czyli zakres D5): 0 trafień, 126 linii w zakresie, 36 plików, rc=0.
  - base 5989725d4: 0 trafień, 126 linii, 36 plików, rc=0.
  - base 305c800a7: 45 trafień, 5328 linii, 86 plików, rc=1. Wszystkie 45 trafień leży w 7 plikach: `src-tauri/frontend-v2/src/controller/diploList.ts` (8), `controller/diploList.test.mjs` (6), `src/main.diploList.test.mjs` (20), `src/diploList.fixture.mjs` (2), `src/main.cityPanel.test.mjs` (1), `rust-port/engine/src/domain/improvement_build.rs` (2), `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs` (6). Żaden z tych plików nie jest w `git diff --name-only 5989725d4 HEAD` (sprawdzone), czyli teksty weszły z wcześniejszych commitów wip, nie z D5. Przecięcie z listą plików D5 jest puste.
- Logi bramek: `scratchpad/r3-logs/` (poza repo).

ODPOWIEDZI NA USTALENIA FINAL CONTROL (r2):

1. K07B-Z5 (`verify-k07b-copies.mjs:29-30`): NIE ROZSTRZYGNIĘTE TECHNICZNIE BEZ DECYZJI DZIALU. Weryfikator nie został zmieniony. Sprawdzone:
   - Pin 9b019a7d8, `gra/src/ui/cityPanel.ts:8795` (w bloku 8688-8817): `wykup.title = stac ? 'Zaplac zlotem i ukoncz natychmiast' : 'Za malo zlota (' + skarb + '/' + koszt + ')';`
   - Port `src/ui/cityPanel/k07b-p1.ts:507`: `tx('k07b-p1-za-malo-zlota', { skarb: String(skarb), koszt: String(koszt) })`, klucz `locales/pl/ui-city2.ftl:533`, `locales/en/ui-city2.ftl:517`.
   - Odwrócenie nakładki (`tools/i18n-overlay.mjs`, `expand`/`reverseCalls`) z jednego `t()` z parametrami daje szablon `` `Za malo zlota (${skarb}/${koszt})` `` (nie konkatenację). Ścieżka `QUOTED_MARK` daje pojedynczy literał z `${…}`, też nie konkatenację.
   - Bez reguły K07B-Z5 weryfikator daje: `k07b-p1.ts:397 NIEZGODNOŚĆ pin:8688-8817 linia=108`, rc=1 (pomiar na tymczasowej kopii weryfikatora w tym samym katalogu, kopia usunięta; repo bez zmian).
   - Wariant (a) „podstawienie 1:1 bez zmiany weryfikatora” jest możliwy tylko przez rozbicie zdania na trzy klucze (`Za malo zlota (`, `/`, `)`) złożone konkatenacją w kodzie. To łamie N1 i GOAL (tłumacz nie widzi całego zdania i nie może zmienić szyku) — ODRZUCONE.
   - Wariant (a2): zmiana wspólnego mechanizmu `tools/i18n-overlay.mjs` tak, by `t()` z parametrami odwracał się do konkatenacji. To zmienia odwrotność nakładki dla wszystkich bramek pinów (verify-k07b, repin-ui2/ui3, pin-copies), czyli większy zakres niż jedna reguła — ODDANE DO DECYZJI, nie wykonane.
   - Wariant (b) (zalecany przez Operatora): zostawić K07B-Z5 jako jedną regułę danych w tabeli `K07B_RENAMES`, z uzasadnieniem już zapisanym w komentarzu pliku (linia 30). Wymaga akceptacji działu. Operator nie może jej nadać sam.
   - Weryfikator pozostaje zielony w `npm run check` (rc=0) i w `verify-k07b-copies` (rc=0).

2. Wip (3 commity wg ustaleń; faktycznie 4 do cd894f5ab, a potem edd3010b7): wszystkie tylko `ZADANIA-DZIALOW.md`. Scalone: 5e0184b60 (cd894f5ab) i 67099e407 (edd3010b7). Bez wpływu na kod i locales. Pkt 5 dopisku r2 wykonany. Remote tip może się dalej przesuwać; przy integracji ponowić scalenie (dokument).

3. check-new-code-en: wyjaśnione powyżej. Zakres D5 to 126 linii w 36 plikach, 0 trafień przy base cd894f5ab i 5989725d4. Liczba 5328 dotyczy base 305c800a7 (cały zakres wip, 86 plików). Nie zmieniano kodu.

4. N2: uruchomiony program porównawczy, 62/62 przypadków, diffs=0 (patrz TESTY). Dowód już nie jest pośredni. Oczywisty błąd PL w webie (np. „Za malo zlota” bez polskich znaków) nie został poprawiony; zgodnie z N2 zostaje jak w webie.

5. Klucze `k08e-karty-b-palac-w-stolicy-trybunal` i `ucss-ulamek-maxhp` nie zostały zmienione (kosmetyka). Występują tylko w komentarzu `tools/dom-harness/k08e-subs.mjs:202` i w opisie `tools/i18n-web-divergence.json`. Nie są użyciem klucza, N5 spełnione. Poprawka komentarza możliwa przy okazji, poza tą rundą.

6. „Labor” vs „Labour split” w locales/en (hctp-praca, bmhd-pracy, bmhd-ile-ze-skumulowanej-puli, bmhd-lokalny-limit-tego-miasta): nie zmieniano. Decyzja działu, nie w zakresie Operatora.

BLOKADY:
- DECISION_REQUIRED (pkt 1): akceptacja działu dla wariantu (b) — zachowanie reguły K07B-Z5 w `verify-k07b-copies.mjs` jako jednej reguły danych z uzasadnieniem. Alternatywy: (a2) zmiana `i18n-overlay.mjs` (większy zakres) albo (a) rozbicie klucza (odrzucone przez GOAL). Bez tej decyzji temat nie przechodzi do Evaluatora jako PASS.
- Poza tym brak blokad technicznych; wszystkie bramki zielone.

RUNDY: 3/5 (runda 3 zakończona statusem DECISION_REQUIRED; zużyte rundy: 3 z 5; ostatni werdykt Final Control r2: poprawka wymagana; decyzja wymagana: pkt 1).

NASTĘPNY KROK: decyzja działu dla pkt 1 (b albo a2). Po decyzji: Evaluator r3 i Final Control r3 na tym samym ID, potem integracja orkiestratora. Przed integracją ponowić scalenie aktualnego tipu wip.

DEPLOY/PUSH: NIE WYKONANO (brak push, brak PR, brak merge do wip, brak zmian w gra/).

Uwaga o trailerach: commity tej rundy (5e0184b60, 67099e407, commit raportu) mają trailery zgodne z aktualną instrukcją atrybucji (Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session), a nie dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu roboczego. Gdyby dział wymagał wariantu z dispatchu, zmiana wymaga przepisania wiadomości commitów.
