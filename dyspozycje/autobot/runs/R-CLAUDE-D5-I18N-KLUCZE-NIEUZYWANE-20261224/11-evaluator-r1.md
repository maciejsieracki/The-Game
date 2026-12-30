# 11-evaluator-r1 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: narzędzie raportu kluczy locales/ bez użycia, z podziałem na klasy a–e (pewne i niepewne); niczego nie usuwa (dispatch, GOAL).
ZMIANY/COMMIT: oceniany commit 0461901a2676e4fd532f54ae795f7a8496b99c06 (baza d86cc2de092a1414e03ceed181b736e68ca9fa9f, commit dispatchu b578a4b19). Diff: 7 plików, +1129/-1.
- src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (+234)
- src-tauri/frontend-v2/tools/i18n-unused-keys.test.mjs (+76)
- src-tauri/frontend-v2/tools/i18n-keys.mjs (1 linia: `translatorNames` z `export`; zachowanie bez zmian)
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/: 00-dispatch.md, keys.tsv (411 w.), prefixes.tsv (216 w.), unexplained-calls.tsv (151 w.)
Allowlista: zachowana. Brak zmian w locales/, src/, gra/, workflow, mapie bramek ani w istniejących testach.

TESTY (własny worktree /tmp/claude-0/s/978716030049/scratchpad/eval-UCZE-NIEUZYWANE-20261224-r1 @ 0461901a2; usunięty na końcu):
- npm ci w src-tauri/frontend-v2: OK (53 pakiety).
- node --test tools/i18n-unused-keys.test.mjs: 6/6 OK.
- node --test tools/i18n-overlay.test.mjs + nowy test (importujące i18n-keys.mjs): 16/16 OK.
- npm run test:i18n: 7/7 OK.
- npm run typecheck: exit 0.
- npm run check: exit 0 (wszystkie verify-* OK).
- tools/i18n/check-new-code-en.mjs --mode error --base d86cc2de0: 0 trafień, 311 dodanych linii w 3 plikach, exit 0. (Bez --base skrypt kończy się błędem wymaganego argumentu; to nie defekt commita.)
- git diff --check d86cc2de0..0461901a2: exit 0.
- node tools/i18n-unused-keys.mjs --out <katalog>: exit 0. Wynik: keys (pl+en) 5059; klasa a 4649, b 0, c 406, d 3, e 1; prefiksy 215 (front 100, rust 115); niewyjaśnione wywołania translatora 150.
- Kontrola klasy e: jedyny klucz e = ttvw-zelazo (locales/pl i en/ui-cards.ftl:115). `git grep` poza locales/ i dyspozycje/ daje 0 trafień; klucz wprowadzony w commicie 5e0845a87. Wynik zgodny z U4 dla tego klucza.
- Kontrola klasy b: `grep -F -f` z 5059 nazwami po wszystkich nietestowych .rs (rust-port/, src-tauri/) daje 0 trafień. Klasa b = 0 jest więc poprawna. Uwaga do dispatchu: pliki common.ftl i menu.ftl nie leżą w rust-port/i18n/; są w locales/{pl,en}/ i ładuje je include_str w rust-port/i18n/src/lib.rs:20-25.
- Kontrola klasy d: common.ftl turn-counter, units-count i menu.ftl menu-quit występują wyłącznie w testach (rust-port/i18n/tests/i18n.rs, src-tauri/frontend-v2/src/i18n/i18n.test.mjs, tools/i18n-parity.*).
- Pliki >2 MB pominięte przez narzędzie (patrz ustalenie 2).

BLOKADY: brak blokad technicznych. Braki w artefaktach opisane w ustaleniach 3.

RUNDY: 1/5. Werdykt rundy 1: FAIL.
NASTĘPNY KROK: Operator r2 wykonuje ustalenia 1–3 (U1, limit rozmiaru w listSources, brakujące raporty), ustalenia 4–6 są do odnotowania w raporcie; potem Evaluator r2 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (plik:linia, poprawka)

1. [U1, ważne] src-tauri/frontend-v2/tools/i18n-unused-keys.mjs:23, 56–100, 140–181. Narzędzie importuje z i18n-keys.mjs tylko `translatorNames`. Własny walker TS (staticHead, frontPrefixes, visit) oraz tekstowy skan klasy a są nowym parserem, a istniejące funkcje zbierania użyć w i18n-keys.mjs (keyUses w linii 151, keyUse, valueUse) nie są używane. Dispatch U1 wymaga korzystania z istniejącego zbierania i niepisania parsera od nowa; wymaga też rzędu 150 linii z testem, a jest 234 + 76. Poprawka: przepiąć zbieranie użyć i prefiksów na funkcje z i18n-keys.mjs albo zapisać odstępstwo w raporcie i zgłosić zmianę U1 przed Obroną; podać rozmiar po zmianie.

2. [U4, ważne] src-tauri/frontend-v2/tools/i18n-unused-keys.mjs:200 (`st.size > 2e6`, pominięcie po cichu). Pomijane są m.in. gra/src/main.ts (2 007 646 B), Gra-FINALNA.html (10 MB), Gra-podglad-POLE-BITWY.html, gra-robocza/Gra-ROBOCZA.html (70 MB) i gra-robocza/Gra-ROBOCZA-POLE-BITWY.html. W nich są literały kluczy (np. menu-play, menu-settings, cup-cancel, ast-merge). Klucz, którego jedyne wystąpienie jest w takim pliku, dostałby klasę e, co przeczy U4 („grep po całym repo"). Obecnie bez skutku: jedyny klucz e nie występuje w git grep. Poprawka: test klasy e wykonywać przez `git grep -F` bez limitu rozmiaru albo wypisać w raporcie liczbę i listę pominiętych plików i nie zaliczać do e kluczy, które trafiają w takie pliki.

3. [U3/U4/U6, ważne: brak artefaktów] dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/. Brakuje: 10-operator-r1.md (wymagany dispatchem); podsumowania liczb na klasę i na plik .ftl (U6; istnieją tylko na stdout); wyników bramek (TESTY) zapisanych w repo; próbki 30 kluczy (U4), a przy e=1 Operator musi napisać, czego próbka dotyczy (np. 30 kluczy klasy c/d ze sprawdzeniem ręcznym), zamiast ją pominąć; opisu prefiksów: 215 wpisów automatycznych (100 front, 115 Rust format), a U3 dopuszcza do ok. 15 wpisów z powodem; prefixes.tsv podaje tylko origin, bez powodu. Poprawka: Operator r2 dopisuje 10-operator-r1.md z komendami i wynikami bramek z tego raportu, liczbami na klasę i plik, opisem prefiksów (215; decyzja, że klasa c jest niepewna) i ustaleniem o 150 niewyjaśnionych wywołaniach.

4. [treść raportu, ważne] locales/pl/ui-cards.ftl:115 (ttvw-zelazo, także en). Narzędzie podpowiada dla klasy e „orphan: candidate for removal" (i18n-unused-keys.mjs:186). Tymczasem src-tauri/frontend-v2/src/ui/techTreeView.ts:145 ma zaszyte `epoka: 'Żelazo'` zamiast klucza, a sąsiednie ttvw-kamien, ttvw-braz i ttvw-antyk są używane (techTreeView.ts:157). To prawdopodobnie brakujące tłumaczenie, nie martwy tekst. Poprawka: w raporcie oznaczyć klucz jako „do sprawdzenia: zaszyty tekst w techTreeView.ts:145", nie jako kandydata do usunięcia.

5. [nit] src-tauri/frontend-v2/tools/i18n-unused-keys.mjs:185. Tekst „keep: used only by tests/harnesses (panel not yet connected)" jest zaszyty dla każdego klucza klasy d, używanego tylko w testach. Dla menu-quit (locales/pl/menu.ftl:4) to nieprawda: klucz występuje tylko w rust-port/i18n/tests/i18n.rs:9,16, a produkcyjny kod go nie używa, więc przyczyną nie jest niepodłączony panel. Poprawka: neutralny tekst, np. „tylko testy: sprawdzić ręcznie, czy panel lub menu go używa", bez przypisywania przyczyny.

6. [nit, zakres wyniku] Klasa e to „brak literału nazwy w repo poza locales/ i dyspozycje/", nie dowód nieużycia. Powody: (a) 150 niewyjaśnionych wywołań translatora (unexplained-calls.tsv) jest tylko ostrzeżeniem i nie zawęża klasy e; (b) klasa a liczy też trafienia w komentarzach (nagłówek narzędzia, linie 11–12), więc klucz wzmiankowany wyłącznie w komentarzu ukrywa się jako użyty. Poprawka: opisać to w nagłówku raportu i w 10-operator-r1.md; liczbę kluczy a z trafieniem wyłącznie w komentarzu można podać jako informację.

## Co zgadza się z dispatchem (sprawdzone niezależnie)

- Allowlista i zakres diffu: zgodne. Testy i bramki: zielone (patrz TESTY).
- U2: klasy a–e zdefiniowane i liczone; klasa c ze źródeł (prefiksy z szablonów, konkatenacji, wywołań translatora i literałów-argumentów helperów; Rust z format!). Przykład: data-setting-${setting}-label (src-tauri/frontend-v2/src/ui/dataText.ts:26) daje prefiks data-setting- i 102 klucze klasy c.
- U5: exit 0; nowe narzędzie nie jest podpięte do CI i nie blokuje; test na małych danych pokrywa klucz nieużywany, dynamiczny (c) i klucz w dłuższej nazwie.
- Reguła przeciw samooszukiwaniu: klasa e wymaga braku nazwy w całym repo (`substring` przenosi do d), zgodnie z dispatchem.
- Żadnego zapisu do gra/ ani push/merge/PR.

Ścieżka raportu: /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/11-evaluator-r1.md
