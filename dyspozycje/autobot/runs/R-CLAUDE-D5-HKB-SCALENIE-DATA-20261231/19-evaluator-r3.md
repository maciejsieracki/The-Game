STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231
GOAL: Ocenić rundę 3 (commit 8cdb54ac34b648f49862fc740e2d940c31e26d8f, gałąź claude-wip/d5-hkbm): (1) scalenie rust-port-wip/claude-d5-hkb-fc@220c2ad3ce z zachowaniem obu stron, (2) test daty pl-PL. Sprawdzić zarzuty Final Control R1 (13-final-control-r1.md) 1-2 i ich korekty.

ZMIANY/COMMIT:
- Oceniany commit: 8cdb54ac34b648f49862fc740e2d940c31e26d8f (poprzedni e477ee4db8). Diff rundy 3: `.github/workflows/frontend-v2.yml` 3 usunięte linie komentarza YAML (zdublowany nagłówek „K-series harnesses, batch B” z hkb-fc), plus `18-operator-r3.md`. Nic więcej. Diff rundy: 2 pliki, 33+, 3-.
- Allowlista: diff gałęzi względem bazy merge 121b0ee446 (55 plików) mieści się w allowlist (.github/, tools/, src-tauri/frontend-v2/tools/, src-tauri/frontend-v2/src/i18n/*.test.mjs, katalog runu). Poza allowlistą tylko pliki wchodzące z merge z runu R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231 (hkb-fc), dopuszczone przez dispatch („pliki wchodzące z merge”). gra/ nietknięty (0 plików). WERSJE.md i pliki wersji nietknięte.
- Worktree Evaluatora: /tmp/claude-0/s/978716030049/scratchpad/eval-B-SCALENIE-DATA-20261231-r3 (detached 8cdb54ac34), usunięty na końcu.

TESTY (wykonane w świeżym worktree Evaluatora):
- Ancestry: 220c2ad3ce jest przodkiem 8cdb54; 7a578196ce jest przodkiem 8cdb54; merge 0c0a988037 ma rodziców 121b0ee446 (baza tematu) i 220c2ad3ce (hkb-fc). K1: scalenie wykonane.
- K4: `git merge-tree --write-tree origin/rust-port-wip/civ3-claude-20261220 8cdb54ac34...`: rc 0, bez konfliktów.
- K1 „obie strony w całości”: (a) wszystkie referencje tools/... i harness:... obecne w wip (W) i hkb-fc (H) występują w M (comm: 0 brakujących); (b) wszystkie nazwy kroków `- name:` z W i H występują w M (0 brakujących; dodany tylko krok „Test logs (only on failure)” z hkb-fc/ logów); (c) concurrency z wip zachowane (cancel-in-progress dla gałęzi wip = false); (d) kroki K-series z wip przepisane na formę run-logged.sh, z zachowanym pinem i kolejnością; (e) brak utraty komentarzy K-series B z hkb-fc (po R2 i R3 oba bloki obecne, składnia komentarza spójna).
- Workflow: `actionlint .github/workflows/frontend-v2.yml`: rc 0.
- Zarzut FC 2 (zdublowany nagłówek): w M jest jeden nagłówek „K-series harnesses, batch B” (linia 237), a blok opisuje pięć harnessów pinowanych („Five pin harnesses”, linie 237-241). Zdanie „the two pin harnesses” zniknęło; jedyne trafienie `grep 'the two'` (linia 401) dotyczy PNG i nie ma związku z nagłówkiem. Werdykt: usunięte poprawnie.
- Zarzut FC 1 (dokumentacja usunięć względem hkb-fc): `git diff 220c2ad3ce 8cdb54 -- src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json`: dokładnie 3 usunięcia (run-k01b.mjs linia 7, run-k02-styles.mjs linia 8, run-k05a-units.mjs linia 13 w H), 0 dodań. Zgodne z 14-operator-r2.md (punkt „Zarzut 1 Evaluatora R2”) i 18-operator-r3.md. Korekta w 10-operator-r1.md linia 12 jest prawdziwa (zdanie o „nie zostały usunięte” zastąpione wyjaśnieniem względem hkb-fc; wpisy nie były w 121b0ee446: potwierdzone).
- Uzasadnienie usunięcia: w H te 3 harnessy NIE są krokami CI; w wip (121b0ee446) i w M są (kroki dom-k01b, dom-k02-styles, dom-k05a-units). `node tools/check-dom-harness-ci.mjs` w src-tauri/frontend-v2: „ok; harness files reached from CI: 59; run-*.mjs outside CI with an entry: 22”, rc 0.
- Test daty (K2): `node --test src/i18n/perf-report-pl-en.test.mjs` na realnej dacie: 4/4 pass.
  - Dowód z datami sztucznymi (preload nadpisujący Date poza worktree): 2027-01-01 (1.01), 2026-11-15 (15.11), 2027-10-10, 2026-12-31 23:30 → 4/4 pass w każdym przypadku.
  - Mutacja negatywna 1: przywrócony regex `\d{2}\.\d{2}\.\d{4}` przy dacie 1.01.2027 → 1 fail (test czerwieni się dla dnia/miesiąca jednocyfrowego, zgodnie z oczekiwaniem).
  - Mutacja negatywna 2: asercja „Data:” usunięta, asercja na dacie zamieniona na nieobecny ciąg → 2 fail (brak daty/złego formatu wykrywany).
  - Zgodność z webem (pin 07d2fbd72): gra/src/ui/perfReport.ts:75 to `Data: ${new Date().toLocaleString('pl-PL')}` — bez dopełnienia zerem, tak jak port (src-tauri/frontend-v2/src/ui/perfReport.ts:85, `toLocaleString(currentLocale())`). Zmiana testu, nie produktu, jest uzasadniona.
  - Inne testy zależne od daty: grep po *.test.* w src/tools frontend-v2 i tools/: tylko perf-report-pl-en.test.mjs (linie 73 i 82; linia 82 en-GB zawsze zero-padded, regex EN nie wymaga zmiany). Brak innych.
- Testy pełne (node --test, formuła jak w CI):
  - frontend-v2 (find src tools *.test.mjs, 106 plików): tests 1034, pass 1027, fail 0, skipped 7, rc 0.
  - korzeń tools/**/*.test.mjs (26 plików): tests 891, pass 891, fail 0, rc 0 (w tym ci-logi, guard logów).
- `git diff --check 121b0ee446 8cdb54`: rc 0.
- Harnessy K-series (EXIT 0 w CI): NIE powtórzone w rundzie 3 (zmiana to komentarz YAML i wpisy pliku wyjątków czytane tylko przez checker; żaden harness nie czyta tych wpisów przy wykonaniu). Podstawa: pomiar Operatora R1 (10-operator-r1.md, linie 30-31: część A rc 0; część B rc 0, 26 harnessów, pin repin-ui3-9b019a7d) — nie potwierdzone przeze mnie przy pinie.
- Cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie powstał. Natywnej aplikacji Tauri nie uruchamiano.
- npm ci: wykonane w worktree Evaluatora (src-tauri/frontend-v2, 60 pakietów, rc 0), usunięte razem z worktree.

BLOKADY: brak dla zakresu rundy 3.

UWAGI (nie są wadami w zakresie tematu, bez defenseNeeded):
1. Gałąź nie jest oparta na aktualnym czubku rust-port-wip/civ3-claude-20261220: `git diff origin/rust-port-wip/civ3-claude-20261220 8cdb54` pokazuje 137 plików różnych (m.in. rust-port/engine, gra-pochodne run-dirs D4). Merge-tree jest czysty (K4), ale orkiestrator przy integracji powinien ponowić merge-tree względem aktualnego wip.
2. Poza zakresem rundy 3: 3 wpisy wyjątków z hkb-fc zostały usunięte, bo harnessy są w CI — decyzja opisana i uzasadniona; nie jest to odstępstwo od K1 ani K3.
3. Komentarz 237-244 w workflow po merge: zdanie „Red harnesses stay out of CI” nadal stoi obok kroków k01b/k02-styles/k05a-units (czerwonych przy starym pinie edb8fb56); zgodnie z komentarzem K-A uruchamiane są przy pinie repin-ui3-9b019a7d. Spójność opisu zależy od pomiaru R1, nie od R3.

NASTĘPNY KROK: Final Control R3 z tym samym ID (weryfikacja zgodności z 19-evaluator-r3.md), potem integracja orkiestratora po PASS. Bez pusha, bez PR, bez merge do wip.

DEPLOY/PUSH: NIE WYKONANO

RUNDY: 3/10 (ocena rundy 3 Evaluatora; werdykt PASS-WITH-NOTES, brak ustaleń wymagających poprawki).
