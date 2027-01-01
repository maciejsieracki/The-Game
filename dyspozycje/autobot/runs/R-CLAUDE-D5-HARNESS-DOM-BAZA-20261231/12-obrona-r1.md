# 12-obrona-r1 — R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231
GOAL: Poz. 172: 6 różnic harnessu DOM obecnych także na bazie (z FC D6 53+54): przyczyna i naprawa albo lista.
ZMIANY/COMMIT: worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-dbaz`, gałąź `claude-wip/d5-dbaz`, baza 2ebe63c0b9 (commit obrony: SHA w polu `commit` wyniku). Allowlista: `src-tauri/frontend-v2/tools/**` oraz katalog runu. Zmienione: `tools/dom-harness/run.mjs` (modyfikacja), nowe `tools/dom-harness/approved-text.mjs`, `tools/dom-harness/pin-label.mjs`, `tools/dom-harness-run-helpers.test.mjs`, nowy `12-obrona-r1.md`. Bez zmian w `gra/`, `.github/`, `tools/` w korzeniu, `src/`, w pinach i w rejestrze `tools/i18n-web-divergence.json` (rejestr tylko odczytywany; mutacja przywrócona, `cmp` OK).
TESTY: zob. sekcja „Odpowiedzi na zarzuty” i „Bramki”.
BLOKADY: brak blokad technicznych. Do decyzji właściciela: czy zarejestrować różnicę minimapy (pozycje 1-2) jako odstępstwo, czy odświeżyć pin harnessu `run.mjs` (zob. zarzut 1). Zmiana pinu poza zakresem tej rundy.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (runda 2) sprawdza odpowiedzi i bramki; właściciel decyduje o minimapie.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — Operator nie zmierzył pinu 07d2fbd72. Pomiar wykonany: `git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <scratch>/dbaz-pin07`, potem `node tools/dom-harness/run.mjs --pin-dir <scratch>/dbaz-pin07 --pin-label 07d2fbd72 --json <scratch>/dbaz-final07.json`. Wynik (log `<scratch>/dbaz-final07.log`): `dom-harness: pin=07d2fbd72 modułów=15 przypadków=3865 różnic=0 kolizji_kategorii=0 jsdomErrors=0`, EXIT 0. Minimapa na tym pinie: `minimapHud.ts przypadki=3 różnice=0`. Wniosek: dwie różnice minimapy (pozycje 1-2) NIE są różnicą portu. Są różnicą pinu: pin `edb8fb56` jest starszy niż zmiana warstwy bazowej minimapy po stronie weba, a port `src/ui/minimapHud.ts` zgadza się z pinem 07d2fbd72 we wszystkich porównaniach. Operator w K2-2 nazwał to „różnicą portu” bez pomiaru; ta nazwa jest wycofana. Właściciel pinu `edb8fb56` (harness `run.mjs`, wpis `pin-manifest` w `.github/scripts/web-pins.tsv:8`) to temat R-RUSTPORT-P5-2-PORT-LEVEL0-Q1 (nagłówek `run.mjs`). Właściciel pinu `07d2fbd72` to wiersz `repin-r4-07d2fbd7` w `.github/scripts/web-pins.tsv:9` (repin-r4-exclusions, verify-port-completeness, battleScene). Decyzja o zmianie pinu `run.mjs` albo o rejestracji odstępstwa należy do właściciela i nie była zmieniana w tej rundzie. Pixel-równość minimapy nadal NIE zmierzona (jsdom bez canvas). Dla pinu `edb8fb56` wynik po poprawce: `różnic=2` (`createMinimapHud(data)` @8105, `createMinimapHud(data+layers)` @8740), EXIT 1.
2. PRZYJMUJĘ — poprawka: `run.mjs:44` `const PIN_LABEL = pinLabelOf({ pinLabel: PIN_LABEL_ARG, pinDir: PIN_DIR })`; `run.mjs:134` `contentHash: \`harness-pin-${PIN_LABEL}\``; `run.mjs:756` podsumowanie `dom-harness: pin=${PIN_LABEL} …`; `run.mjs:758` pole `pin: PIN_LABEL` w JSON. Etykieta: `--pin-label` albo nazwa katalogu pinu (`tools/dom-harness/pin-label.mjs`). Dowód: log z pinem 07d2fbd72 pokazuje `pin=07d2fbd72`; log `<scratch>/dbaz-post-edb.log` z `--pin-label edb8fb56` pokazuje `pin=edb8fb56`. Test: `tools/dom-harness-run-helpers.test.mjs`, test „pinLabelOf: --pin-label wygrywa, inaczej nazwa katalogu pinu” (PASS). contentHash nie jest czytany w `src/` (tylko typ w `src/viewmodel/types.ts:214`), więc zmiana nie wpływa na porównania.
3. PRZYJMUJĘ — rejestr `tools/i18n-web-divergence.json` ma 156 wpisów, wszystkie `lang=pl` i `webValue !== value` (test „rejestr D5: 156 wpisów” PASS). Zasięg: każdy z 156 kluczy może zwolnić różnicę, która dosłownie zawiera jego webValue po stronie pinu i value po stronie v2 i nie zostawia innej różnicy w tym stringu. W bieżącym pomiarze zwolniono 4 porównania (2 dla `mapLoadingOverlay.ts` = `mlo-unknown-error` przy `formatCaughtError(null/undefined)`, `mapLoadingOverlay.ts:140`; 2 dla `saveLoadDialog.ts` = `sld-idb-warning`, `saveLoadDialog.ts:442`). Wynik: `odstepstwa_tekstu_zatwierdzone=2` dla każdego z tych modułów, `różnic=0` na pinie 07d2fbd72.
4. PRZYJMUJĘ — dodano testy w `tools/dom-harness-run-helpers.test.mjs`: „isApprovedText NIE zwalnia innej różnicy w tym samym stringu” (dwa warianty: obok odstępstwa druga różnica; różnica poza miejscem odstępstwa) — PASS. Logikę przeniesiono do `tools/dom-harness/approved-text.mjs` (`isApprovedText`), żeby była testowalna; `run.mjs:181` wywołuje ją jako `isApprovedText(a, b, APPROVED_TEXT)`.
5. ODRZUCAM — zarzut zakłada, że `bmhd-p-praca-ulepszenia-reczny` i `edpl-grupy-wg-building-group` nie są zwalniane w gałęzi `HTML:`. Dowód: `ser()` w `run.mjs` (węzeł tekstowy: `JSON.stringify(node.data)`) i `APPROVED_TEXT` (`JSON.stringify(…).slice(1,-1)`) używają tej samej postaci JSON, więc cudzysłów jest `\"` po obu stronach. Test „cudzysłów w zatwierdzonych wpisach rejestru zwalnia w obu gałęziach (JSON i HTML)” sprawdza oba wpisy w obu formach: PASS. Dodano też uwagę o ograniczeniu dosłownego dopasowania w `tools/dom-harness/approved-text.mjs` (nagłówek pliku). Obecnie 0 różnic w tych kluczach, bo żadne porównanie w harnessie ich nie dotyka.
6. PRZYJMUJĘ — numery linii w raporcie Operatora były przesunięte. Aktualne: `src/ui/minimapHud.ts:240` (`buildMinimapFrame`, nie :243); `src/ui/minimapHud.ts:315` (`ctx.drawImage(frame.base, 0, 0)`); `src/ui/mapLoadingOverlay.ts:140` (`if (err == null) return t('mlo-unknown-error')`); `src/ui/saveLoadDialog.ts:442` (`idbWarn.textContent = t('sld-idb-warning')`). Blok zwalniania tekstu: w `run.mjs` wywołanie `loadApprovedTextPairs` w linii 177 i `isApprovedText` w linii 181; implementacja w `tools/dom-harness/approved-text.mjs`. Ten zarzut jest uzupełnieniem K1 (nit).
7. PRZYJMUJĘ — bez poprawki kodu. Potwierdzenie: `git ls-tree -r --name-only claude-wip/d5-dbaz | grep -i k-odstep` nie zwraca żadnego pliku. Rejestrem odstępstw jest `tools/i18n-web-divergence.json`, zgodnie z K2 Operatora.
8. PRZYJMUJĘ — bez poprawki kodu; odnotowane w raporcie. Raport FC D6 53+54 nie został odnaleziony pod tą nazwą. Zestaw sześciu różnic przyjęto z `R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/13-final-control-r1.md` (commit `7ec01a839b`, sekcja „Sześć różnic”, potwierdzona: `git show 7ec01a839b:dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/13-final-control-r1.md`). Zestaw zgadza się z pomiarem na pinie `edb8fb56`: minimapHud 2, mapLoadingOverlay 2, saveLoadDialog 2. Ocena przyjmuje to źródło, zgodnie z zarzutem.

## Zmiany w run.mjs (diff względem 2ebe63c0b9)

- Import `approved-text.mjs` i `pin-label.mjs`; argument `--pin-label`.
- Zwalnianie tekstu przeniesione do `approved-text.mjs` (ta sama reguła: dosłowna para webValue→value z rejestru pl, bez zwalniania innej różnicy).
- Etykieta pinu: podsumowanie, contentHash i pole JSON używają `PIN_LABEL`; literał `edb8fb56` usunięto z kodu wykonawczego (zostaje w komentarzu nagłówka i w komunikacie o użyciu, bo opisują pin domyślny tematu).

## Pomiary

- Pin 07d2fbd72, po poprawce: `pin=07d2fbd72 … różnic=0`, EXIT 0, real 4,65 s, user 5,24 s (warunki: równoległe tematy na 4 rdzeniach).
- Pin edb8fb56, po poprawce: `pin=edb8fb56 … różnic=2`, EXIT 1 (tylko minimapa).
- Mutacja (czerwień): w kopii rejestru `mlo-unknown-error.value` zmieniono na „nieznany błąd (ZMUTOWANE)”: EXIT 1, `mapLoadingOverlay.ts różnice=2`. Rejestr przywrócony z kopii, `cmp` OK.

## Bramki

- `node --test tools/dom-harness-run-helpers.test.mjs`: 7/7 PASS.
- `node --test tools/*.test.mjs`: tests 226, pass 221, fail 0, skipped 5, EXIT 0 (wcześniej 219 testów; +7 nowych).
- `node tools/check-dom-harness-ci.mjs`: EXIT 0 (`harness files reached from CI: 40; run-*.mjs outside CI with an entry: 37`).
- `npm run check` (src-tauri/frontend-v2): EXIT 0.
- `git diff --check`: OK.
- Cargo: nie uruchomiono (brak zmian w Rust; katalog `CARGO_TARGET_DIR` nie został utworzony). Natywnej aplikacji Tauri nie uruchomiono.

## Sprzątanie

- Pin-kopie i logi w katalogu scratch poza repo (`dbaz-pin07`, `dbaz-pin-edb`, `dbaz-*.log`), nie w repo.
- Worktree tematu nie usunięto.
- Plik `11-evaluator-r1.md` w katalogu runu jest nieśledzony i nie został dodany do commita.
