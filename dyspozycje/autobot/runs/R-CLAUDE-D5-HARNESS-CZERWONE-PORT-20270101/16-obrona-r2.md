STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
ZMIANY/COMMIT: Obrona r2 (zarzuty 1–5 z 11-evaluator-r1 / zlecenia rundy 2).
  Baza obrony: fd3513ef951ff06d370561efde927bf2bc38b2bb (commit operatora r2; to jest właściwy SHA — a8a1a48be4 to wcześniejsza wersja sprzed amend, nie jest przodkiem HEAD: `git merge-base --is-ancestor a8a1a48be4 HEAD` → exit 1).
  Zmienione pliki (allowlista: src-tauri/frontend-v2/tools/dom-harness/**, katalog runu):
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs
    - linie 207–213: komentarz H6 przepisany jako OBEJŚCIE FIXTURE (opis poniżej); kod fixtury bez zmian.
    - linia 570: pole `source` w JSON wyjściowym nie zawiera już stałego „86d510c66”; bierze nazwę katalogu z `--web-dir` i wskazuje `webVectorsSha256` jako identyfikację wersji (zarzut 4 / H7).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/16-obrona-r2.md (ten plik).
  - Commity obrony r2 na gałęzi claude-wip/d5-hcz: c5c73d7f5f (raport 16-obrona-r2.md + poprawki H6/H7/P5) oraz ae299924f3 (poprawka komentarzy do bramki języka, 2 trafienia → 0). Pełny SHA końcowego HEAD w polu `commit` odpowiedzi StructuredOutput.
  Nie zmieniano: src/** (port Rust), gra/, .github/, tools/i18n-web-divergence.json, WERSJE, parity-v2, 14-operator-r2.md.
  Plik 11-evaluator-r1.md pozostaje nieśledzony i NIE wchodzi do commita.
  Sondy H5 (zarzut 5) zostały usunięte z drzewa roboczego po pomiarze; wyniki w sekcji TESTY.
ODPOWIEDZI NA ZARZUTY:
  1. PRZYJMUJĘ — zarzut trafny w części opisowej. Fixture `moneyCost: o.surcharge` (run-repin-ui2b.mjs:213) jest obejściem: web 07d2fbd72 traktuje `moneyCost` jako PEŁNY koszt rekrutacji (gra/src/ui/unitReplacePicker.ts:22–23 „PEŁNY koszt rekrutacji nowej jednostki”, :158 „Koszt = pełna rekrutacja”, :181–183 dostępność, :211 tekst kosztu), a fixture nie ma pełnego kosztu. Wybrana poprawka: opisać jako obejście fixture (nowy komentarz run-repin-ui2b.mjs:207–212) i dopisać do H6 (sekcja WERDYKTY, poniżej). Po stronie web liczby i dostępność są dopłatą, nie pełnym kosztem; ta różnica semantyczna nie jest ukryta przez obejście — zgłoszona jako luka portu P5 (pkt 2).
  2. PRZYJMUJĘ — klasyfikacja: PORT (luka P5), właściciel D3 (kod portu: tekst i dostępność pickera) i D6 (słownik: brak wpisu). Nie HARNESS i nie zatwierdzone odstępstwo. Nie DO DECYZJI CZŁOWIEKA, bo web rozstrzyga: 07d2fbd72 gra/src/ui/unitReplacePicker.ts:22–23 (komentarz „D1 = C, właściciel 2026-11-09”) i :158 (tekst „pełna rekrutacja”). Strona portu: locales/pl/ui-panels.ftl:130 `urp-hint = Dopłata = koszt nowej − koszt starej · zużywa ruch tej tury`; locales/en/ui-panels.ftl:130 `Surcharge = new cost − old cost`; src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:169–170 `affordable = o.affordable && !o.blockedReason` (DTO liczy `skarb >= surcharge`). Brak wpisu: `grep -n "Dopłata\|rekrutacj\|urp-" src-tauri/frontend-v2/tools/i18n-web-divergence.json` → 0 trafień. Tekst i dostępność są jednym wpisem P5; w tej rundzie nie mierzono odrębnie wpływu samej dostępności (P5 obejmuje oba).
  3. PRZYJMUJĘ — SHA poprawiony: właściwy commit oceniany to fd3513ef951ff06d370561efde927bf2bc38b2bb (`git rev-parse HEAD` przed commitem obrony; `git branch --show-current` → claude-wip/d5-hcz). a8a1a48be4 istnieje w repo jako obiekt (`git cat-file -t` → commit), ale nie jest przodkiem HEAD. 14-operator-r2.md nie został przeze mnie przepisany; r3 operatora ma podać SHA fd3513ef951ff06d370561efde927bf2bc38b2bb.
  4. PRZYJMUJĘ — naprawione: run-repin-ui2b.mjs:570 `source: 'web --web-dir ' + resolve(WEB_DIR).split('/').pop() + ' (Chromium 141, git archive gra/src gra/data; version identity: webVectorsSha256)'`. Stała „web origin/main 86d510c66” usunięta z kodu wyjścia. Weryfikacja: `node --check` OK; pełnego przebiegu ui2b z `--out` nie powtarzano w tej rundzie (wymaga pełnego zestawu scen, koszt czasowy); zmiana dotyczy wyłącznie literału w stringu.
  5. PRZYJMUJĘ — sonda H5 zweryfikowana niezależnie, wyniki zgodne z tabelą r2 (szczegóły w sekcji TESTY, pkt 1). Komenda i log dołączone poniżej.
TESTY:
  Pkt 1 — niezależna weryfikacja sondy H5 (zarzut 5).
    Metoda: w katalogu tools/dom-harness tymczasowe kopie zz-probe-<h>.mjs (generator: /tmp/claude-0/s/978716030049/scratchpad/hcz-r2-probe/mkprobe.mjs; kopie usunięte po pomiarze) z jedną linią wstawioną przed `if (isApprovedText(a, b)) {` w record():
      `if (a !== b && ex(a) === b) process.stderr.write('H5PROBE\t' + mod + '\t' + label + '\n')`,
      gdzie `ex` zamienia `(\d+) hex\b` na `heks` (1), `heksy` (2–4 bez 12–14), `heksów` (pozostałe) — reguła pl dla liczebnika całkowitego. Rekord „czysto H5” = różnica, której JEDYNĄ przyczyną jest ta odmiana.
    Komenda (z katalogu src-tauri/frontend-v2): `node tools/dom-harness/zz-probe-<h>.mjs --pin-dir /tmp/claude-0/s/978716030049/scratchpad/pin-07d2fbd72 --json <plik>`; stderr → hcz-r2-probe/<h>.err, stdout → hcz-r2-probe/<h>.out.
    Wyniki (pin 07d2fbd72; exit 1 = są różnice, zgodnie z konwencją harnessu):
      | harness | czysto-H5 (sonda) | cases | diffs | zgodność z r2 |
      | level1a | 1 (culture#1, empireOverlayHud.ts) | 3618 | 153 | tak (1; 153/3618) |
      | c4 | 0 | 1670 | 1005 | tak (0; 1005) |
      | level2 | 0 | 1798 | 682 | tak (0; 682) |
      | cycles | 0 | 6448 | 1408 | tak (0; 1408) |
      | hud-empire | 0 | 925 | 825 | tak (0; 825) |
    Czas (obciążenie 4 rdzeni, równolegle inne tematy): level1a 11 s, c4 22 s, level2 86 s, cycles 253 s, hud-empire 173 s (wall).
    Uwaga: 4 trafienia ` hex` w logu cycles nie są rekordami czysto-H5 (sonda: 0); ich skład pozostaje NIEUSTALONY (U3). Sondy wykonano tylko na pinie 07d2fbd72; r2 podaje identyczne liczby na edb8fb56, nie powtarzano tego pomiaru.
  Pkt 2 — bramki (po wszystkich zmianach w tej rundzie):
    - `node --check tools/dom-harness/run-repin-ui2b.mjs`: OK.
    - `node --test tools/dom-harness/*.test.mjs` (w src-tauri/frontend-v2): pass 119, fail 0.
    - `node tools/check-dom-harness-ci.mjs`: ok; harness files reached from CI: 67; run-*.mjs outside CI with an entry: 17; exit 0.
    - `git diff --check` (worktree): czysto.
    - `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3`: po poprawce ae299924f3 — 0 trafień; 105 linii dodanych w 10 plikach, mode=error. Poprzedni wpis tej sekcji („0 trafień”) był BŁĘDNY: w c5c73d7f5f bramka zgłaszała 2 trafienia (polskie znaki w nowych komentarzach run-repin-ui2b.mjs:208 „pełna” i :211 „Dopłata”). Naprawiono w ae299924f3 (tylko komentarze, kod bez zmian); bramka czyta zacommitowaną treść, więc pomiar po commicie.
    - `node --test tools/dom-harness/*.test.mjs` po ae299924f3: pass 119, fail 0.
    - ui2b `--kinds picker` na pinie 07d2fbd72 (przed zmianą samego stringu `source`): scenariusze pickera przeszły; pierwsza linia PIX wypisana. Przebieg zakończył się błędem „--out wymaga pełnego zestawu scen” — to zachowanie zamierzone (--out nie działa z --kinds), nie błąd harnessu.
    - cargo: nie uruchamiano (brak zmian w Rust; CARGO_TARGET_DIR nie utworzony). Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY:
  - H5 (plural hex-liczba) NIE zastosowany w harnessach DOM w tej rundzie (decyzja r2: zadanie rundy = zliczyć; ekspansja w r3). Właściciel słownika: D6.
  - Luki portu do właściciela (nie do naprawy przez harness): P1 (D3, potwierdzenie D6), P2 (D3), P3 (D3 etykieta, D6 słownik), P5 (D3/D6, nowe w obronie: picker dopłata vs pełna rekrutacja). P4 — przyczyna nieustalona.
  - Nieustalone bez zmian w tej rundzie: U1–U8 (14-operator-r2.md, sekcja BLOKADY). Zarzuty nie wymagały ich analizy.
  - Pin harnessów ui2b/ui2d/ui2e-cycles: 86d510c jest starszy niż port (H4); przepięcie w r3.
WERDYKTY PRZYCZYN (aktualizacja H6 i nowa pozycja):
  - H6 (HARNESS, obejście fixture): fixture pickera dla strony web nie zawiera pełnego kosztu; `moneyCost: o.surcharge` (run-repin-ui2b.mjs:213) to obejście, które doprowadza dostępność do zgodności kosztem semantyki. Nie jest to naprawa; to opis. Prawdziwa różnica pickera = P5 (poniżej). Przyczyna dryfu pinu: 86d510c czytał `surcharge` (rozstrzygnięte z webu: 07d2fbd72 czyta `moneyCost`, pełny koszt).
  - P5 (PORT, owner D3/D6): picker — tekst (`urp-hint` „Dopłata = …”, ui-panels.ftl:130) i semantyka dostępności (`affordable = skarb >= surcharge`) vs web 07d2fbd72 gra/src/ui/unitReplacePicker.ts:158, :181–183, :211 („pełna rekrutacja”, `moneyCost`). Brak wpisu w i18n-web-divergence.json. Źródło decyzji: web D1 = C (właściciel 2026-11-09, unitReplacePicker.ts:22–23).
DECISION_REQUIRED: brak. P5 rozstrzyga web (D1 = C), więc to PORT, nie decyzja właściciela.
RUNDY: 2/10 (obrona r2)
NASTĘPNY KROK: Operator r3 — (1) zastosować ekspansję liczebnika H5 w harnessach DOM i policzyć różnice po niej; (2) klasyfikacja U1–U8 (najpierw ui2d i ui2e-cycles na edb8fb56: błędy harnessu/pinu); (3) zgłosić P1–P5 do D3/D6 z dowodami plik:linia z tej obrony; (4) podać właściwy SHA bazy fd3513ef951ff06d370561efde927bf2bc38b2bb; (5) przepięcie pinu ui2b/ui2d/ui2e-cycles; (6) wpięcie w CI dopiero po zerowych różnicach na przypiętym pinie (K2). Następnie Evaluator r3.
DEPLOY/PUSH: NIE WYKONANO
