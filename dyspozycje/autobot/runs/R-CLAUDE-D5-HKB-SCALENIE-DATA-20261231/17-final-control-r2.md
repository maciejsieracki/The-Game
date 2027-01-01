STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HKB-SCALENIE-DATA-20261231
GOAL: Ocena scalenia claude-d5-hkb-fc (220c2ad3ce) w claude-wip/d5-hkbm oraz naprawy testu daty pl-PL; rozstrzygnięcie zarzutów 1-2; pomiar kryteriów K1-K4 na e477ee4db8e566d23aa99f4412d43fda3462326b.
ZMIANY/COMMIT: brak zmian w kodzie (Final Control nie commituje). Stan badany: claude-wip/d5-hkbm = e477ee4db8e566d23aa99f4412d43fda3462326b. Merge: 0c0a988037 (parents 121b0ee446 = dispatch, 220c2ad3ce = hkb-fc). Worktree tymczasowy usunięty po badaniu.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i metoda

- Świeży worktree detached na e477ee4db8 (/tmp/claude-0/s/978716030049/scratchpad/fc-B-SCALENIE-DATA-20261231-r2), npm ci w src-tauri/frontend-v2. Cargo nie uruchamiano (kryteria K1-K4 nie wymagają buildu Rust).
- Katalogu raportów (runs/.../10-, 12-, 14-, 16-) nie czytano zgodnie z dispatchem. Cytat „nie zostały usunięte” z zarzutu 1 przyjęto z treści zarzutu i zweryfikowano faktycznym diffem repo.
- Odpowiedzi na zarzuty: brak (każdy zarzut liczy się jako PRZYJMUJĘ wg §3c pkt 2); orzeczenia poniżej opierają się na weryfikacji repo, nie na przyjęciu.
- Dispatch nie zawiera dopisków rund poza K1-K4; kryteria wzięte z dispatchu.

## Tabela kryteriów końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: merge --no-ff origin/rust-port-wip/claude-d5-hkb-fc | `git rev-list --parents -n1 0c0a988037` = 121b0ee446 220c2ad3ce (merge 2-rodzicowy, no-ff) | spełnione |
| K1: obie strony zachowane (nazwy .mjs) | skrypt: wszystkie `*.mjs` i `npm run *` z obu rodziców występują w merged frontend-v2.yml; `comm -23` = pusto | spełnione |
| K1: obie strony zachowane (uploady logów) | upload-artifact: hkb-fc 3, d5 4, merged 4 (w tym test-logs-*, newgame-pix-diag, repin-pix); timeout-minutes: hkb-fc 4, d5 5, merged 5 | spełnione |
| K1: obie strony zachowane (kroki K-series) | kroki K-series z hkb-fc (batch A, batch B) obecne; 33 wywołania harnessów w wrapperze run-logged.sh (strona d5), 0 harnessów zgubionych | spełnione; uwaga: część linii strony hkb-fc przepisano na wrapper run-logged.sh (zmiana strony d5, nie utrata) |
| K2: test daty przechodzi dla 1.01 i 15.11 | `node --import fakedate.mjs --test src/i18n/perf-report-pl-en.test.mjs` z FAKE_DATE: 2027-01-01 → pass 1/fail 0; 2027-11-15 → pass 1/fail 0; 2027-10-05 → pass 1/fail 0 | spełnione |
| K2: test czerwieni przy braku daty lub złym formacie | preload wymusza toLocaleString = 'brak' → fail 1; toLocaleString = '2027-01-01 10:30' → fail 1 | spełnione |
| K2: dowód, że poprawka jest potrzebna | stary regex `\d{2}` (7a578196ce) na 2027-01-01: pass 3, fail 1 | spełnione |
| K2: zgodność z web przy pinie | web 07d2fbd72 gra/src/ui/perfReport.ts:75 `new Date().toLocaleString('pl-PL')`; port ui/perfReport.ts:85 `toLocaleString(currentLocale())`: ten sam format, dzień bez zerowania; produkt nie zmieniony | spełnione |
| K2: inne testy zależne od dnia | grep testów z toLocale*/\d{2}: tylko perf-report-pl-en.test.mjs i tools/i18n/locale-format.test.mjs; locale-format pass 9/9 przy 2027-01-01 i 2027-11-15 | spełnione |
| K3: actionlint | `actionlint .github/workflows/*.yml` exit 0 | spełnione |
| K3: guard logów | `node tools/ci-logi-guard.mjs` exit 0 | spełnione |
| K3: wszystkie tools/**/*.test.mjs | `node --test` po 25 plikach tools/*.test.mjs: 769 pass / 0 fail; tools/i18n/check-new-code-en.test.mjs: 122 pass / 0 fail (razem 26 plików = find) | spełnione |
| K3: testy src-tauri/frontend-v2 (src i tools, po npm ci) | `node --test` po 106 plikach *.test.mjs w src i tools: 1027 pass / 0 fail / 7 skipped, exit 0 | spełnione |
| K3: harnessy K-series z CI EXIT 0 | replay kroków CI (pin-manifest edb8fb56: batch A; repin-ui3-9b019a7d: batch B) lokalnie, skrypt /tmp/claude-0/s/978716030049/scratchpad/fc-kseries-run.sh: batch A 5/5 exit 0; batch B 26/26 exit 0 | spełnione (replay lokalny, nie run GitHub Actions) |
| K3: check-dom-harness-ci (spójność wpisów wyjątków) | `node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs` exit 0 ("ok; 59 reached, 22 outside CI") | spełnione |
| K4: merge-tree z origin/rust-port-wip/civ3-claude-20261220 (3bfbbe31b1) | `git merge-tree --write-tree HEAD 3bfbbe31b1` exit 0, tree c9d411e8 | spełnione |
| K3: bramki-przed-push nie traci sprawdzeń (każdy krok CI ma bramkę lub udokumentowaną różnicę) | measured tylko pośrednio: tools/bramki-przed-push.test.mjs pass w 769; map zawiera 82 odniesienia do frontend-v2. Pełnego mapowania krok po kroku nie odtwarzano | NIE ZMIERZONO W PEŁNI (powód: brak jednoznacznego kryterium wykonywalnego poza testem map; wymaga osobnej inspekcji przez Evaluatora) |

## Zarzut 1 (dom-harness-ci-exceptions.json: usunięcie 3 wpisów)

Fakt potwierdzony: względem hkb-fc (220c2ad3ce) merge usuwa dokładnie 3 wpisy: run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs (diff 220c2ad3ce → 0c0a988037, 3 linie). Względem bazy 7a578196ce merge usuwa też 15 wpisów k06a–k09a (ze strony d5).

Usunięcie jest wymagane, nie tylko uzasadnione: te 3 harnessy są uruchamiane przez CI (frontend-v2.yml, batch B, kroki dom-k01b, dom-k02-styles, dom-k05a-units; linie 265-267), a src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs:140 zgłasza wpis dla harnessu już uruchamianego przez CI jako błąd: „stale exception, CI already runs this harness (remove the entry)”. Plik wyjątków w stanie e477ee4 jest poprawny i nie wymaga zmiany.

Błędne jest zdanie w raporcie (wg cytatu z zarzutu: „nie zostały usunięte”) — względem hkb-fc te 3 wpisy zostały usunięte.

Orzeczenie: NAPRAW (dokument). Poprawka: w raporcie operatora (14-operator-r2.md) i/lub w opisie merge podać 3 usunięcia z uzasadnieniem (harnessy w CI, check-dom-harness-ci.mjs:140) i poprawić zdanie. Nie zmieniać pliku wyjątków. Ponieważ teza w raporcie jest fałszywa względem hkb-fc, status rundy: FAIL (fałszywa teza, nie wada kodu).

## Zarzut 2 (frontend-v2.yml: komentarz „K-series harnesses, batch B”)

Premisa nieprawdziwa: komentarz z hkb-fc (220c2ad3ce, linie 221-223: „K-series harnesses, batch B (R-CLAUDE-D5-HARNESS-K-CI-B) … Every harness runs even when an earlier one fails.”) JEST w merge (frontend-v2.yml linie 237-239, tekst identyczny). Przywracanie go nie jest potrzebne.

Realna wada (nit): nad krokiem „K-series harnesses B” stoją dwa zdublowane nagłówki batch B: linie 237-239 (hkb-fc, „the two pin harnesses”) i 240-244 (d5, „Five pin harnesses”). Są sprzeczne; aktualny jest blok 240-244 (krok ma 5 harnessów na pinie 9b019a7d).

Orzeczenie: ODDAL (żądanie przywrócenia komentarza — już jest) + NAPRAW nit (usunąć nieaktualny blok 237-239, zostawić 240-244). Nit nie blokuje integracji.

## Dodatkowe uwagi

- Zmiana testu daty (perf-report-pl-en.test.mjs:72, \d{2} → \d{1,2}) jest poprawna: product zachowuje format web, test przechodzi w dniach 1-9 i 10-31 oraz dla miesięcy 1-9 i 10-12 (K2).
- Merge z wip (K4) bez konfliktów.
- Nie wykryto naruszenia granic R-PROC-AUTOBOT §9 w zakresie diffu (brak zmian gra/, brak push/PR).

## Ustalenia do naprawy (dla Operatora, runda 3)

1. (important, dokument) 14-operator-r2.md (lub opis merge): zastąpić zdanie „nie zostały usunięte” opisem 3 usunięć względem hkb-fc (run-k01b, run-k02-styles, run-k05a-units) z uzasadnieniem: harnessy uruchamiane przez CI, check-dom-harness-ci.mjs:140. Nie zmieniać pliku wyjątków.
2. (nit) .github/workflows/frontend-v2.yml linie 237-239: usunąć zdublowany, nieaktualny nagłówek batch B (hkb-fc), zostawić 240-244.

## Werdykt

FAIL (defenseNeeded=true): fałszywa teza w raporcie dot. zarzutu 1 (dokument do korekty). Merge jest poprawny merytorycznie: K1, K2, K3 (z wyjątkiem pełnego mapowania bramek, nie zmierzonego w pełni) i K4 spełnione na e477ee4db8. Zarzut 2: premisa fałszywa, pozostaje nit.

RUNDY: 2/10
NASTĘPNY KROK: runda 3 — Operator poprawia dokument (punkt 1) i nit (punkt 2); Evaluator i Final Control ponownie mierzą K1-K4 na nowym commicie; Evaluator lub Final Control dopisuje inspekcję bramek-przed-push, jeśli ma być zamknięte kryterium.
BLOKADY: brak blokad technicznych. Niezmierzone w pełni: mapowanie bramek-przed-push krok po kroku (K3). Harnessy zmierzone replayem lokalnym, nie w GitHub Actions.
DEPLOY/PUSH: NIE WYKONANO
