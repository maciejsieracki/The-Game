# 24-obrona-r4 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę względem weba, a linie wyłączone z bramki są policzone, uzasadnione i nie mogą rosnąć po cichu. Runda 4: naprawa zarzutów Evaluatora r4 (23-evaluator-r4.md), pkt 1–4.
BAZA: 2ba4dfb214c711adda6830950370d145a0b4e8c5 (claude-wip/d5-i18n-manifest-2); baza tematu 5e86f9b.
COMMIT: pełny SHA w polu `commit` wyniku (commit tej obrony na gałęzi claude-wip/d5-i18n-manifest-2).

## ZMIANY/COMMIT

Allowlista (dodane konkretnymi ścieżkami, bez `git add -A`):

- `src-tauri/frontend-v2/tools/i18n-overlay.mjs`: `pinnedBytes(buf, localesDir)` z opcjonalnym katalogiem `locales/`; cache per katalog (`polishByDir`), zamiast globalnego `polish ??=`. Wywołania bez drugiego argumentu zachowują dotychczasowe zachowanie (domyślny katalog `locales/`).
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.mjs`: `checkEntry` i `checkLedger` przekazują `localesDir` (z `io.localesDir`; w `main()` brak = domyślny katalog). Logika bramki bez zmian.
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs`: nowe testy kontrolny i M12 (patrz pkt 1); razem 17 testów (było 15).
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs`: helper `pinnedOrFail(abs, label)` (try/catch → nazwana czerwień `…: nakładka i18n nie odwraca się (…)`, zwraca null); osiem wywołań `pinnedBytes(readFileSync(…))` zamienionych na helper, z `continue` (lub przerwaniem bloku `keCheck`) przy null (patrz pkt 2).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/22-operator-r4.md`: dopisany blok „UZUPEŁNIENIE PO OBRONIE r4” (miary K3 i metoda K1; pkt 3 i 4). Istniejąca treść nietknięta.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/24-obrona-r4.md`: ten raport.

Nie zmieniano: `src-tauri/frontend-v2/src/`, `locales/`, `gra/`, `tools/dom-harness/`, `tools/i18n-panels*`, żadnego manifestu, sha, liczby wyłączeń ani ledgera `repin-r4-exclusions.json`. `git diff --stat HEAD -- src-tauri/frontend-v2/src src-tauri/frontend-v2/locales gra locales` jest pusty. Plik `23-evaluator-r4.md` pozostaje nieśledzony (nie jest częścią tej obrony).

## ODPOWIEDZI NA ZARZUTY EVALUATORA r4

1. PRZYJMUJĘ. Zarzut trafny: test M2 zmieniał literał w porcie, nie plik `.ftl`. Naprawiono:
   - `tools/i18n-overlay.mjs:102–113`: `pinnedBytes(buf, localesDir)`, cache `polishByDir` per katalog.
   - `tools/verify-repin-r4-exclusions.test.mjs`: helper `polishCopy(edit)` kopiuje `locales/pl` do katalogu tymczasowego (`mkdtempSync`, usuwany w `finally`) i w kopii dopisuje `!` do linii `bmhd-wlacz-automatyzacje-budowy-w = …` w `ui-panels2.ftl` (klucz w `locales/pl/ui-panels2.ftl:4`). Testy:
     - „kontrola kopii .ftl: locales/pl skopiowane bez zmian daje zero błędów” — `errs = []`;
     - „M12 zmieniony polski tekst w .ftl … czerwień SHA z nazwą pliku” — oczekuje `SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się`.
   - Wynik: `node --test tools/verify-repin-r4-exclusions.test.mjs` → 17 pass / 0 fail (M12 i kontrola zielone).
   - Dodatkowo ręczna mutacja CLI (plik przywrócony, `cmp` OK, `git status -- locales` puste): `sed -i '4s/$/!/' locales/pl/ui-panels2.ftl` → `verify-repin-r4-exclusions.mjs` rc=1 z `SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się (i18n-overlay: bmhd-wlacz-automatyzacje-budowy-w: constant AUTO_BUILD_DISABLED_HINT does not hold the PL text of this message)`; `verify-repin-ui3-copies.mjs` rc=1 z nazwaną czerwienią `SHA portDomUI3C src/ui/buildModeHud.ts: nakładka i18n nie odwraca się (…)` i kontynuacją kolejnych sekcji (podsumowania `portDomUI3B`, `overlayDomPorts`, `pin` wypisane, `niezgodnych=1`); `verify-pin-copies.mjs` i `verify-repin-ui2-copies.mjs` rc=0.

2. PRZYJMUJĘ. Zarzut trafny; naprawiono także dwa miejsca, których zarzut nie wymienił (ten sam defekt):
   - `tools/verify-repin-ui3-copies.mjs:48` helper `pinnedOrFail(abs, label)`: `try { return pinnedBytes(readFileSync(abs)); } catch (e) { fail(\`${label}: nakładka i18n nie odwraca się (${e.message})\`); return null; }`.
   - Wszystkie wywołania `pinnedBytes(readFileSync(…))` w pliku (przed zmianą: 8 miejsc: linie 84, 92, 102, 144, 205, 252, 307, 400) zastąpione helperem. Po zmianie w pliku zostaje jedno wywołanie, wewnątrz helpera (`grep -n "pinnedBytes(readFileSync" … | wc -l` = 1).
   - Miejsca: pętla `files`/`adapters` (`continue`), `GIT` (sprawdzenie istnienia i porównanie w `else`), `ADAPTER` (`continue`), `ui3d.portDom` (`continue`), `kblocksE.adapter` (blok `keCheck:` z `break keCheck`, bo to nie pętla), `portDom*` (`continue`), `portDomUI3B` i `overlayDomPorts` (`continue`).
   - Dowód: mutacja z pkt 1 (kopia `.ftl` zepsuta w pliku, przywrócona) — `verify-repin-ui3-copies.mjs` nie wyrzuca wyjątku: wypisuje nazwaną czerwień i przechodzi do kolejnych sekcji (zob. pkt 1). Przed zmianą ten sam stan dawał niezłapany wyjątek ze stosem z `tools/i18n-overlay.mjs` i przerywał bramkę (wg Evaluatora r4).
   - Zielona bramka po zmianie: `npm run check` rc=0 (ui3: `niezgodnych=0`).

3. PRZYJMUJĘ. Miary zmierzone w tej rundzie (skrypt poza repo, wielozbiór linii, web = `9b019a7d8:gra/src/ui/newGameFlow.ts`, 124356 B), dopisane do `22-operator-r4.md` (blok „UZUPEŁNIENIE PO OBRONIE r4”, sekcja K3):
   - PRZED: surowy port `5e86f9b` bez odwrócenia nakładki — **848** linii (zgodne z Evaluatorem);
   - PO: `pinnedBytes` — **620** linii (zgodne z sumą z raportu 18).
   - 467 w `portDomUI3B` (onlyPort/onlyPortCount) — potwierdzone jako miara DELTA względem `portBase` (`dde5e90`), nie względem weba: DELTA portBase→port = **474** linie; **7** z nich wyjaśnia zmiana weba `86d510c6→9b019a7d8` (dWeb = 7 linii, multizbiór równy resztce); pozostałe **467** to wyjątki `onlyPort`. Zarzut dotyczył tylko dopisania obu miar, co jest zrobione.

4. PRZYJMUJĘ (z korektą premisy). Metoda K1 nie była opisana w r4 — opisano ją w `22-operator-r4.md` (blok K1). Korekta: zarzut podaje, że 139 to „zliczenie wywołań”. To nieprawda: 139 to liczba PLIKÓW (`18-operator-r3.md`: „Pliki z t() (alias uwzględniony): 139”; `22-operator-r4.md` mówi „139 plików”). Odtworzona metoda (wynik 139 zgodny):
   - pliki `src/**/*.ts` i `*.tsx` bez `*.test.*`, z wywołaniem `t(` (109 plików) albo z aliasem `t as tx` / `t as i18nT` z importu i18n, wywoływanym w pliku (30 plików, rozłącznych); suma 139;
   - wywołań `(t|tryT|tx)(` w `src`: 4267 wystąpień (`grep -o`), to inna miara;
   - 131 plików importuje z `i18n` (dowolna forma importu) — osobna miara, nieużyta do 139.
   Liczby w manifestach i ledgerze bez zmian.

## K1–K7 (stan po obronie)

- K1: metoda opisana (pkt 4); liczby bez zmian (139 plików; 103 w manifestach, 36 bez).
- K2: bez zmian; nie dodano drugiego mechanizmu.
- K3: 848 przed / 620 po (pkt 3); onlyPort newGameFlow 467 = wyjątki DELTA względem portBase.
- K4: wzrost czerwieni z nazwą pliku i liczbami; test node --test obejmuje teraz trzy rodzaje mutacji wymagane przez dispatch: linia bez wpisu (M1), zmieniony polski tekst w `.ftl` (M12), obcy kod za znacznikiem (M3) — oraz literał w porcie (M2).
- K5: wszystkie bramki zielone (zob. TESTY).
- K6: `gra/` nietknięte; web czytany wyłącznie przez `git show` pinów z manifestów.
- K7: bez zmian w tej rundzie (klasyfikacja 29 literałów newGameFlow z r1/r3). Poza zakresem obrony.

## TESTY (po zmianach, worktree claude-wip/d5-i18n-manifest-2, node_modules obecne)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0 (pin 426/0; ui2 zielone; ui3 kopii 12/0, `niezgodnych=0`; overlayDomPorts 14 plików / 287 wyłączeń; r4: 12 plików, 946 wyłączeń, `niezgodnych=0`) |
| `npm run test:i18n` | rc 0 |
| `npm run harness:i18n` | rc 0, WYNIK PASS, klucze en 4707 / pl 4603, użyte w src 4463, brak w en 0, brak w pl 0 |
| `npm run harness:newgame` | rc 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0` (jak przed zmianą) |
| `node --test $(find src tools -name '*.test.mjs')` | rc 0, 248 pass / 0 fail / 0 skipped (przed: 246; +2 nowe testy: kontrola kopii .ftl i M12) |
| `node --test tools/verify-repin-r4-exclusions.test.mjs` | 17 pass / 0 fail |
| mutacja `.ftl` (CLI, plik przywrócony, cmp OK) | r4 rc=1 i ui3 rc=1, nazwane czerwienie, bez wyjątku |
| `git diff --check` | rc 0 |

Cargo nie uruchamiano (brak zmian w Rust); natywnej aplikacji Tauri nie uruchamiano (zakaz z dispatchu); katalog `.target` nie powstał.

## ATRYBUCJA COMMITA

Trailer commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, zgodnie z atrybucją sesji. Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; wersja systemowa została użyta jak w r3 i w 22-operator-r4 (DECYZJA-6 nie jest podstawą do FAIL). Do potwierdzenia przez orkiestrator.

## BLOKADY

Brak. Nie rozstrzygano decyzji produktowych; progi i liczby wyłączeń bez zmian.

## NOTATKI (PASS-WITH-NOTES)

1. Zarzut 4 zawierał błędną premisę (139 = pliki, nie wywołania); opisano metodę, nie zmieniano liczb.
2. Bramka nadal sprawdza liczności i uzasadnienia, nie semantykę pojedynczej linii (jak w 22-operator-r4, notatka 2); próbkowy przegląd `kod_portu_lokalny` zalecany przez Evaluatora.
3. Dwa miejsca ui3 poza listą zarzutu (GIT i ADAPTER) naprawiono tym samym mechanizmem (pkt 2).
4. Zakres DECYZJA-5 (10 niepinowanych kopii, różnica zachowania GEN_STATUS) bez zmian; poza tematem, do rejestru.

RUNDY: 4/5 (ta obrona). Limit 5/5 nie został osiągnięty.
NASTĘPNY KROK: Final Control r4 (weryfikacja commita, bramek i odpowiedzi 1–4), następnie integracja przez orkiestratora. Bez deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO
