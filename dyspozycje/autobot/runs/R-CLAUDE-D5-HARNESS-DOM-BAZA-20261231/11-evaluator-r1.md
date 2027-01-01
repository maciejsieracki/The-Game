# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231
GOAL: Poz. 172: 6 różnic harnessu DOM obecnych także na bazie (z FC D6 53+54): przyczyna i naprawa albo lista.
ZMIANY/COMMIT: ocena commita 2ebe63c0b9 (gałąź claude-wip/d5-dbaz). Diff względem bazy f0a3bb73e2: 3 pliki — `src-tauri/frontend-v2/tools/dom-harness/run.mjs` (+13/-0, w allowliście), `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231/00-dispatch.md` i `10-operator-r1.md` (katalog runu, w allowliście). Brak zmian poza allowlistą, brak zmian w `gra/`, `.github/`, `tools/` w korzeniu i w `src/`. `git diff --check` czysty. Ocena nie zmieniła kodu ani commitów; worktree oceny usunięto.
TESTY:
- Świeży worktree `--detach 2ebe63c0b9` (usunięty na końcu), `npm ci` w `src-tauri/frontend-v2`: EXIT 0 (60 pakietów).
- `npm run check`: EXIT 0 (w tym verify-repin-ui3-copies 11/11 niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0).
- `node --test tools/*.test.mjs`: EXIT 0, tests 219, pass 214, fail 0, skipped 5 (zgodnie z Operatorem).
- `node tools/check-dom-harness-ci.mjs`: EXIT 0 (harness files reached from CI: 40; run-*.mjs outside CI with an entry: 37).
- `node tools/dom-harness/run.mjs --pin-dir <pin edb8fb56>` (pin z `git archive edb8fb56 gra/src gra/data`): EXIT 1, `różnic=2` (minimapHud.ts createMinimapHud ×2); mapLoadingOverlay.ts i saveLoadDialog.ts: `różnice=0 odstepstwa_tekstu_zatwierdzone=2` każdy. Czas real 4,30 s / user 4,81 s (worktree oceny, warunki współbieżne).
- Ten sam harness z pin `07d2fbd72` (`git archive 07d2fbd72 gra/src gra/data`): EXIT 0, `różnic=0`, `przypadków=3865` (było 3861). Wypisany napis to nadal `pin=edb8fb56` — patrz finding 2.
- Mutacja (niezależna, na kopii rejestru, przywrócona, `cmp` OK): `sld-idb-warning.value` zmieniono na „ZMUTOWANE” → EXIT 1, `saveLoadDialog.ts różnice=2`, `dom-harness ... różnic=4`. Czerwień potwierdzona.
- Sprawdzone wpisy rejestru: 156 wpisów `lang=pl` z `webValue != value` (wszystkie z niepustym webValue). Dwa z cudzysłowami/backslashem (`bmhd-p-praca-ulepszenia-reczny`, `edpl-grupy-wg-building-group`) — sprawdzone w formie JSON.
- Nie uruchamiano cargo (brak zmian w Rust; nie utworzono CARGO_TARGET_DIR). Nie uruchomiono natywnej aplikacji Tauri.

BLOKADY: brak blokad technicznych. Decyzja właściciela nadal otwarta: minimapa (K2-2 Operatora) — patrz finding 1 (pin).

RUNDY: 1/10

NASTĘPNY KROK: Obrona uzupełnia raport o pomiar na pinie 07d2fbd72 (finding 1) oraz naprawia etykietę pinu w `run.mjs` (finding 2); potem ponowna ocena r2 tego samego ID i tej samej gałęzi. Bez merge, PR i push.

DEPLOY/PUSH: NIE WYKONANO

---

## Ustalenia Evaluatora (R1)

1. **K1/K2 — przyczyna 2 różnic minimapy jest związana z pinem, a Operator tego nie zmierzył.** `run.mjs` z pinem `07d2fbd72` daje `różnic=0` (EXIT 0), czyli obie różnice `createMinimapHud` znikają po przepięciu pinu. Pin `edb8fb56` jest zapisany jako pin-manifest (`.github/scripts/web-pins.tsv:8`), `07d2fbd72` jako repin-r4 (`.github/scripts/web-pins.tsv:9`). Operator w K2-2 nazwał różnicę „różnicą portu” i oddał ją właścicielowi UI-3-D, bez pomiaru na drugim pinie. Oczekiwana poprawka w raporcie: dopisać w K1/K2-2 pomiar `--pin-dir` dla `07d2fbd72` (wynik `różnic=0`, polecenie `git archive 07d2fbd72 gra/src gra/data | tar -x -C <scratch>`), wniosek „różnica wynika z różnicy pinu, nie z kodu portu — decyzja właściciela: odświeżyć pin harnessu `run.mjs` do 07d2fbd72 albo zostawić `edb8fb56`” i wskazać właściciela pinu (`.github/scripts/web-pins.tsv`). Jeśli właściciel zdecyduje o repinie, zmiana jest poza allowlistą (`.github/**`) i wymaga osobnej decyzji.

2. **Etykieta pinu w wyniku harnessu jest na sztywno `edb8fb56`** — `src-tauri/frontend-v2/tools/dom-harness/run.mjs:130` (`contentHash: 'harness-pin-edb8fb56'`) oraz napis podsumowania `dom-harness: pin=edb8fb56 ...` (linia podsumowania w `run.mjs`, ok. 750–770; szukaj `dom-harness:`). Przy uruchomieniu z pinem `07d2fbd72` wynik nadal mówi `pin=edb8fb56`, co wprowadza w błąd (potwierdzone w ocenie). Oczekiwana poprawka (w allowliście): etykieta pochodzi z nazwy katalogu pinu albo z `--pin-label <etykieta>`, `contentHash` nie jest literałem. Pre-existing, ale w zakresie K2 („naprawa błędów harnessu”). Dodać do testu `tools/*.test.mjs` albo pozostawić jako udokumentowaną wadę z numerem.

3. **Zakres maskowania nie jest opisany w raporcie.** `APPROVED_TEXT` (`run.mjs` ok. linii 172–176) zwalnia 156 wpisów `lang=pl` z rejestru, nie tylko 2 użyte w tym pomiarze (`mlo-unknown-error`, `sld-idb-warning`). Dopasowanie jest dokładne (po podmianie obie strony muszą być równe), więc nie maskuje innych różnic, ale raport powinien podać tę liczbę i fakt, że każdy wpis rejestru działa jako odstępstwo we wszystkich modułach harnessu. Oczekiwana poprawka: dopisek w raporcie (nit, bez zmiany kodu).

4. **Brak testu jednostkowego dla `isApprovedText`** (`run.mjs` ok. linii 177–179). Sprawdzono tylko mutacją wpisu rejestru. Oczekiwana poprawka (opcjonalna, w `tools/dom-harness/` lub `tools/*.test.mjs`): test „odstępstwo zwalnia tylko dokładną podmianę webValue→value i nie zwalnia innej różnicy w tym samym stringu”. Nit.

5. **Dopasowanie tylko w postaci JSON.** `canon()` (`run.mjs` ok. linii 168) dla stringów HTML używa `htmlSer`, a `isApprovedText` porównuje postać `JSON.stringify(...).slice(1,-1)`. Dla wpisów z cudzysłowem (`bmhd-p-praca-ulepszenia-reczny`, `edpl-grupy-wg-building-group`) odstępstwo w gałęzi HTML nie zostanie zwolnione, więc dałoby fałszywy alarm. Obecnie nie wychodzi (0 różnic), ale oczekiwane: dopisać komentarz z ograniczeniem albo test. Nit.

6. **Numery linii w raporcie Operatora są przesunięte.** Blok `APPROVED_TEXT`/`isApprovedText` jest w `run.mjs` ok. 169–182 (raport podaje 177–187). `buildMinimapFrame` jest w `src/ui/minimapHud.ts:240` (raport: 243), `drawImage(frame.base,0,0)` w `:315` (zgodne). `mapLoadingOverlay.ts:140` zgodne. Dla `saveLoadDialog.ts` raport podaje tylko klucz `sld-idb-warning` bez linii; w kodzie to `src/ui/saveLoadDialog.ts:442`. Oczekiwana poprawka: uzupełnić linie w K1. Nit.

7. **Dispatch wskazuje `k-odstepstwa.mjs`, którego nie ma w repo.** Operator to zgłosił poprawnie (rejestrem jest `tools/i18n-web-divergence.json`). Ocena potwierdza: `git grep k-odstepstwa` w `2ebe63c0b9` trafia tylko w pliki runu. Bez poprawki.

8. **Źródło 6 różnic.** Raport FC D6 53+54 nie został znaleziony pod tą nazwą. Zestaw 6 różnic zgadza się z `R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/13-final-control-r1.md` (commit `7ec01a839b`, sekcja „Sześć różnic”). Ocena przyjmuje to jako źródło; nazwa „D6 53+54” w dispatchu nie została odnaleziona. Bez poprawki kodu, do zaznaczenia w raporcie.

Wnioski: kod w allowliście jest poprawny, bramki zielone, mutacja czerwona. Otwarte punkty do Obrony: 1 i 2 (ważne dla decyzji właściciela), 3–8 nity.
