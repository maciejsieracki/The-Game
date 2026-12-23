# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223
GOAL: harness:newgame działa jako krok frontend-v2.yml, albo jest dowiedzione, dlaczego jeszcze nie może.
ZMIANY/COMMIT: oceniany commit a9353a35d5a2f11b6f12bf439366ef8b2c9d773a (baza be1bb4e2bf6bb74f1d3b839a29855c5ce957e5c9). Diff: `.github/workflows/frontend-v2.yml` (+18, 0 usuniętych) oraz 3 nowe pliki w katalogu runs tematu (00-dispatch.md, 10-operator-r1.md, k2-timing-r1.tsv). Allowlista zachowana, `gra/` bez zmian. Ewaluator nie zmieniał kodu i nie commitował; własny worktree (detach na a9353a35d) i płytki klon usunięte.

TESTY (ewaluator, świeży worktree na a9353a35d oraz płytki klon gałęzi):
- K1 PASS: płytki klon `--depth=1` (1 commit, `.git/shallow` obecny). Przed dociągnięciem pinu `git cat-file -e 86d510c667268880414d693532ca012c9310589e:gra/src/ui/newGameFlow.ts` → exit 128. Po `git fetch --no-tags --depth=1 origin 86d510c667268880414d693532ca012c9310589e` (remote GitHub) obiekt obecny. `npm ci` w src-tauri/frontend-v2 OK. `npm run harness:newgame` w klonie (TMPDIR izolowany od cache w /tmp) → exit 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`, sha256 wyniku JSON 2487184883d447ebb6a392ee528a92eb905bbd56417cde4528d71f9bc087ca56 (identyczny z raportem operatora).
- K1 zakres ścieżek: harness newgame czyta src-tauri/frontend-v2/**, locales/** (przez `../../../../locales` w build.mjs) i pin gra/ z git (run-newgame-current.mjs:23, :39). Jedyne odwołanie do rust-port w src/ to hexTileYield.test.mjs (poza łańcuchem newgame). Filtry `paths` w workflow wystarczają bez zmian.
- K2 PASS (częściowo odtworzone): 10 biegów operatora (k2-timing-r1.tsv) przeliczone: wall min 76,5 / mediana 125,1 / max 165,6 s; user min 21,2 / mediana 25,4 / max 26,4 s; zgodne z raportem. Wyniki i sha256 identyczne we wszystkich 10. Ewaluator wykonał 2 dodatkowe biegi (exit 0, te same liczby, ten sam sha256), wall 122 s i 167 s przy load 4–9. Pełnego 10-krotnego powtórzenia przez ewaluatora nie wykonano.
- K3 PASS (z uwagą): krok `Harness nowej gry` na końcu joba, po „Harness mapy 168x120”, bez continue-on-error i bez ponawiania; `timeout-minutes: 15` bez zmian. Czas joba nie zmierzony na runnerze (uwaga 3).
- K4 PASS: `npm run harness:newgame:mutate -- --from 1 --to 1` → M01 (battleAlwaysManual true→false): `EXIT 1 WYKRYTA nieoczekiwane=44`; podsumowanie `zakres=1-1 mutacji=1 wykrytych=1 błędów_harnessu=0`, exit 0. Zestaw 34 mutacji nie był uruchamiany (K4 wymaga jednego dowodu).
- K5 PASS: actionlint 1.7.12 na `.github/workflows/frontend-v2.yml` exit 0; `git diff --check` exit 0; `git diff --numstat` workflow: 18 dodanych, 0 usuniętych (istniejące kroki nietknięte).
- Allowlista i granice PASS: `git diff --name-status`: M frontend-v2.yml, A trzy pliki w runs/. `gra/` bez zmian. Brak zmian w Cargo, WERSJE.md, harnessie.
- Weryfikacja raportu operatora: liczby K1, K2, K4, K5 zgodne z pomiarami ewaluatora. Dwa błędy w treści raportu — ustalenia 1 i 2.

BLOKADY: brak technicznych. K6 (przebieg frontend-v2 po pushu, czas joba) poza zakresem tej rundy: NIE WYKONANO.

USTALENIA DO OBRONY (wada w raporcie, nie w workflow):
1. dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223/10-operator-r1.md:71 — zdanie „Dispatch wskazywał `Co-Authored-By: Claude <noreply@anthropic.com>`” jest nieprawdziwe. Plik 00-dispatch.md (w bazie i w a9353a35d) nie zawiera żadnej linii Co-Authored-By (grep: 0 trafień). Oczekiwana poprawka: usunąć to zdanie, zostawić stwierdzenie, że trailer jest wariantem z reguły atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session`), co zgadza się z commitem a9353a35d.
2. dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223/10-operator-r1.md:7 — pole `ZMIANY/COMMIT` nie podaje SHA („SHA w polu `commit` zwrotu”), a kontrakt wymaga SHA. Oczekiwana poprawka: wpisać `a9353a35d5a2f11b6f12bf439366ef8b2c9d773a`.

UWAGI BEZ WYMOGU OBRONY:
3. Czas joba (K3): nie zmierzony na runnerze. Harness newgame w biegach ewaluatora 122–167 s (load 4–9); pozostałe kroki wg operatora ok. 71 s lokalnie; narzut CI (checkout, zimny `npm ci`, `playwright install --with-deps chromium`) szacowany przez operatora na 2–3,5 min. Suma ok. 6–7,5 min z limitu 15 min. Akceptowalne jako szacunek; ostateczną weryfikacją jest K6 po pushu. Maszyna prywatnego repo może mieć 2 vCPU, co wydłużyłoby czas; warto to obserwować w pierwszym biegu CI.
4. Pin w trzech miejscach: `.github/workflows/frontend-v2.yml:115–116` (pełny SHA 86d510c667…589e), komentarz `frontend-v2.yml:110` (`86d510c66`) i `tools/dom-harness/run-newgame-current.mjs:23` (`NEWGAME_PIN ?? '86d510c66'`). Zmiana jednego bez pozostałych kończy się czerwienią (exit 2 z `git archive` albo błąd `cat-file`), więc nie jest cicha. Nie wymaga zmiany w tej rundzie.
5. `.github/workflows/frontend-v2.yml:1` — nazwa workflow nie wspomina harnessu nowej gry. Opcjonalna korekta tekstu; nie zmieniać nazwy joba (linia 34) bez decyzji, bo może zmienić nazwę checku.
6. `.github/workflows/frontend-v2.yml:112` — `working-directory: .` przy kroku pinu jest zbędne, ale zgodne z `rust-engine.yml` (linie 58–63). Bez zmian.

RUNDY: 1/5 (werdykt: PASS-WITH-NOTES; defenseNeeded=true tylko z powodu ustaleń 1–2 w raporcie).
NASTĘPNY KROK: Obrona poprawia raport (ustalenia 1–2), następnie Final Control. Integracja i push dopiero po osobnej autoryzacji właściciela; K6 po pushu.
DEPLOY/PUSH: NIE WYKONANO
