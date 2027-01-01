# 21 — Final Control, runda 3 — R-CLAUDE-D5-HARNESS-K05B-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwone harnessy k05b-dto i k05b-units (pozostałość D5-144) na pinie 07d2fbd72, bez osłabiania asercji, z zatwierdzonymi odstępstwami z rejestru.
ZMIANY/COMMIT: Badany stan 504ae067b476828e790db470f2bf7f9b7771c14a (gałąź claude-wip/d5-k05b), baza d868fea60262f64880cc3f5859218cda1a173763, merge-base = baza. Zakres zmian (22 pliki, +618/-97) mieści się w allowlist: `src-tauri/frontend-v2/tools/**`, `src-tauri/frontend-v2/src/ui/cityPanel/k05b-*.ts`, `locales/{pl,en}/ui-city2.ftl` (dopisek r2), katalog runu. Brak zmian w `gra/`, `src/controller`, Rust, `.github/**`, `tools/i18n-web-divergence.json`. FC nie zmieniał kodu, nie commitował i nie pushował. Worktree FC usunięty na końcu.
TESTY: Pełna tabela kryteriów niżej. Komendy uruchomione w świeżym worktree na 504ae067 (z `npm ci` w `src-tauri/frontend-v2`). Pin 07d2fbd72 wyciągnięty przez `git archive` (gra/src, gra/data). Stan bazy d868fea odtworzony osobno.
BLOKADY: brak blokad wykonania. Elementy niemierzalne wymienione osobno pod tabelą.
RUNDY: 3/10
NASTĘPNY KROK: Integracja orkiestratora (poza FC) po decyzji o notach N1–N3 (nieblokujące). Bez deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Kryteria końca (K1–K3 z dispatchu + dopiski r2/r3), pomiar na 504ae067

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 — odtworzenie stanu na bazie d868fea | `run-k05b-units.mjs --pin-dir <07d2>`: EXIT 1, `Error: pin cities.ts:552 != HANDEL_PCT_STEP` (na pinie 07d2 stała jest w linii 554: dryf pinu). `verify-k05b-copies.mjs --pin-dir <07d2>`: EXIT 1, `VERIFY K05B: FAIL (26)`, m.in. `FAIL TEXT partia 1 renderEkonomiaStrip 4731-4746`. `run-k05b-dto.mjs`: EXIT 2, `BLAD HARNESSU: TypeError: Cannot read properties of undefined (reading 'font_scale')`. Ten sam wynik przy pinie edb8fb56. | spełnione (stan czerwony odtworzony) |
| K1 — stan po naprawie | `run-k05b-units.mjs --pin-dir <07d2>`: EXIT 0, `comparisons 384, differences 0, registry folds 40`. `run-k05b-dto.mjs`: EXIT 0, `DTO K05A: sprawdzeń 16, błędów 0`. `verify-k05b-copies.mjs --pin-dir <07d2>`: EXIT 0, `VERIFY K05B: OK`. | spełnione |
| K2 — naprawa wg weba, bez osłabiania asercji | Diff asercji: usunięte są (a) sprawdzenie stałej `MAX_PROCENT_NAUKA` (i `extractCityConst`) oraz (b) mutant `host-max-nauki`. Uzasadnienie w pinie: `gra/src/ui/cityPanel.ts:4890` `makeSlider('procentNauka', 'Nauka', resourceTextClass('nauka'), 'slider-nauka')` nie przekazuje maksimum, a port usunął stałą. Pozostałe asercje (TEXT/COVER/CONST HANDEL_PCT_STEP/NEG) są zachowane; COVER: 23 wpisy partii w obu wersjach. | spełnione (nota N4) |
| K2 — mutanty i kontrole negatywne nadal czerwienieją | `mutate-k05b-units.mjs --pin-dir <07d2>`: EXIT 0, `mutantów 91, zabitych 91, przeżytych 0, błędów 0` (przy zielonej bazie). `mutate-k05b-dto.mjs`: EXIT 0, `mutantów 8, zabitych 8, przeżytych 0`. NEG w copies: `NEG podwójny export -> FAIL`, `NEG B-2 new difference in body -> FAIL, recorded exception -> OK`. | spełnione |
| K2 — zatwierdzone odstępstwa z `tools/i18n-web-divergence.json` zostają | `git diff d868fea HEAD -- src-tauri/frontend-v2/tools/i18n-web-divergence.json`: brak zmian. | spełnione |
| K2 — brak plików poza allowlistą (BLOCK, gdyby były) | `git diff --name-only d868fea HEAD` minus allowlista: wyłącznie `locales/pl/ui-city2.ftl` i `locales/en/ui-city2.ftl` (dopisek r2 je dopuszcza). Brak `src/controller`, Rust, `gra/`. | spełnione |
| K3 — `node --test` narzędzi | `node --test $(find tools -name '*.test.mjs')`: EXIT 0, `tests 362, pass 357, fail 0, skipped 5` (37 plików). Podzbiór: `tools/dom-harness/*.test.mjs` 101/101; `tools/i18n/*.test.mjs` 9/9; `tools/i18n/check-new-code-en.test.mjs` 126/126. | spełnione (nota N2) |
| K3 — strażniki | `check-dom-harness-ci.mjs`: ok (65 plików z CI, 17 run-*.mjs poza CI z wpisem). `check-no-logic-imports.mjs src index.html vite.config.ts`: trafień=0. `verify-pin-copies.mjs`: niezgodnych=0. `verify-repin-ui2-copies.mjs --pin-dir <07d2>`: EXIT 0, `niezgodnych=0`, `kblocks ... zakresów_sprawdzonych=323`. `tsc --noEmit`: EXIT 0. | spełnione |
| K3 — `git diff --check` czysto | `git diff --check d868fea HEAD`: EXIT 0, brak wyjścia. | spełnione |
| K3 — bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --mode error --base d868fea602`: `new-code-en: 0 hit(s); 7 warning(s); 240 in-scope added line(s) in 12 file(s)`, EXIT 0. | spełnione (7 ostrzeżeń nieblokujących, nota N1) |
| Dopisek r2 — re-pin K05B 9b019a7d8 → 07d2fbd72 | `repin-ui2g-kblocks-manifest.json`: 5 wpisów K05B z `rev: 07d2fbd72`, `revFull: 07d2fbd72f75…`. Gate `verify-repin-ui2-copies` EXIT 0. | spełnione |
| Dopisek r3 B-1 — tytuł „Podział podatku” 1:1 z weba | `locales/pl/ui-city2.ftl`: `k05b-podzial-podzial-handlu = Podział podatku`. Pin: `git grep` w 07d2fbd72 → `gra/src/ui/cityPanel.ts:4953`: `<span>Podział podatku</span>`. | spełnione |
| Dopisek r3 B-2 — wyjątek zapisany w bramce/rejestrze, nie w kodzie kopii | `tools/dom-harness/k05b-b2-expected-diff.json` (block `appendTechDetailBlock`, pinRange 7610–7676, odnośnik do pinu 7610–7675 / `filterDeadEffectText`). Test NEG z nową różnicą w ciele → FAIL, z zapisanym wyjątkiem → OK (PASS w `verify-k05b-copies`). | spełnione |
| Dopisek r3 B-3 — humanizeId jako kopia z pinu | Kopia w `k05b-chipy.ts` (tekst identyczny z `gra/src/game/text-names.ts:62-67` w 07d2fbd72). | spełnione |
| Dopisek r3 BL-1 — kopia appendTechDetailBlock bez zmian treści | `git diff d868fea HEAD -- .../k05b-karty.ts`: w bloku appendTechDetailBlock zmienia się wyłącznie linia markera `// pin 07d2fbd72 …:7610-7676`. | spełnione |
| Dopisek r3 BL-2 — pełny re-pin pozostałych bloków K05B; konsumenci pinu 9b | Wszystkie bloki K05B w manifeście na 07d2fbd72 (patrz wiersz r2). Konsumenci 9b019a7d8 poza K05B (k01a, k03, k06b, k07a, k08*, `repin-r4-exclusions.json`, `frontend-v2.yml`) nie są objęci tym tematem i nie były zmieniane. | spełnione dla K05B (nota N3) |

### Kryteria niemierzalne (osobno)
- Uruchomienie natywnej aplikacji Tauri: zakazane dispatchem, nie wykonywane.
- Treść raportu operatora `18-operator-r3.md` oraz obrony `20-obrona-r3.md`: nie czytano (katalog raportów poza zakresem FC, wg dispatchu). Zweryfikowano wyłącznie wynik bramki języka, na którym oparty jest zarzut 6 (patrz niżej).
- `cargo`: żadna bramka tematu nie wymaga cargo; nie uruchamiano.

---

## 2. Rozstrzygnięcie zarzutów (numer zarzutu = numer)

1. **NAPRAW (wykonane w 475b7c5e16).** `src-tauri/frontend-v2/src/ui/cityPanel/k05b-host.ts:418` ma komentarz po angielsku: `// MAX_PROCENT_NAUKA removed (pin 07d2fbd72: ...)`. Zarzut trafny, poprawka zweryfikowana gate'em języka (0 trafień).
2. **NAPRAW (wykonane w 475b7c5e16).** `tools/dom-harness/verify-k05b-copies.mjs:5` jest po angielsku (` * For each block ...`). Zweryfikowane.
3. **NAPRAW (wykonane w 475b7c5e16).** `verify-k05b-copies.mjs:30` ma usage po angielsku, z treścią z dispatchu: `Usage: node tools/dom-harness/verify-k05b-copies.mjs --pin-dir <directory with gra/src and gra/data from 07d2fbd72>`. Zweryfikowane.
4. **NAPRAW (wykonane w 475b7c5e16).** `verify-k05b-copies.mjs:103` — komunikat `more than one allowed 'export ' (...)`. Zweryfikowane.
5. **NAPRAW (wykonane w 475b7c5e16).** Polskie „treści” z komentarza przy dawnej linii 217 nie występuje w nowym kodzie; pozostały jedynie dwa wiersze sprzed zmiany (patrz N5), poza zakresem bramki języka. Zweryfikowane.
6. **NAPRAW.** Zarzut trafny: na 3a7b454 `check-new-code-en.mjs --mode error --base d868fea602` daje EXIT 1, `new-code-en: 5 hit(s)`. Na 504ae067 ten sam pomiar daje EXIT 0, 0 trafień (po ponownym uruchomieniu wymaganym przez zarzut). Korekta wpisu w raporcie operatora ma być zrobiona w 504ae067 wg opisu commita; jej treści FC nie weryfikował (zakaz czytania katalogu raportów).

---

## 3. Noty nieblokujące (PASS-WITH-NOTES, defenseNeeded=false)

- **N1 — 7 ostrzeżeń języka w nowym kodzie** (nie blokują, `mode=error`): `tools/dom-harness/mutate-k05b-units.mjs:106,118`, `run-k05b-dto.mjs:52,53,54`, `verify-k05b-copies.mjs:42,238` — polskie słowa bez diakrytyki („jednostk”, „kolejn”, „miast”, „brak”). Nie były w liście zarzutów. Rekomendacja na przyszłość: przepisać po angielsku.
- **N2 — liczba testów z raportu operatora.** Raport podaje „node --test pass 32”. FC zmierzył 357 pass / 0 fail na pełnym zestawie `tools/**/*.test.mjs` (362 testy, 5 skipped) oraz 101/101 w `dom-harness`. Liczby „32” nie udało się odtworzyć; nie wpływa na werdykt (brak porażek).
- **N3 — CI.** Harnessy `run-k05b-dto.mjs` i `run-k05b-units.mjs` nie są wpięte w CI; figurują w `tools/dom-harness-ci-exceptions.json` z opisem czerwieni przy pinie edb8fb56 (wpis niezmieniony, nadal zgodny z faktami dla edb8). Dopisek r2 wspominał „krok CI”, ale dispatch nie wymaga go do K1–K3. Do decyzji orkiestratora w kolejnej rundzie, bez blokady integracji.
- **N4 — usunięta asercja CONST `MAX_PROCENT_NAUKA`.** Uzasadniona przez brak stałej w porcie i brak maksimum w pinie `cityPanel.ts:4890`; porównanie tekstowe bloków nie zostało osłabione (TEXT/COVER bez zmian).
- **N5 — dwa polskie wiersze sprzed zmiany** w `verify-k05b-copies.mjs`: nagłówek `:3` i literał `:228` (`'NEG zmiana znaku w treści -> FAIL'`). Występują już w d868fea, więc są poza zakresem bramki języka (tylko dodane linie). Kosmetyka, bez wpływu na wynik.

---

## 4. Werdykt

**PASS-WITH-NOTES.** Wszystkie kryteria K1–K3 i dopiski r2/r3 są spełnione na 504ae067. Zarzuty 1–6 są rozstrzygnięte: 1–5 NAPRAW (wykonane w 475b7c5e16, zweryfikowane), 6 NAPRAW (wynik bramki zweryfikowany). Brak ustaleń wymagających poprawki przed integracją. Noty N1–N5 są nieblokujące.

DEPLOY/PUSH: NIE WYKONANO. Brak merge, PR i zmian w `gra/`.
