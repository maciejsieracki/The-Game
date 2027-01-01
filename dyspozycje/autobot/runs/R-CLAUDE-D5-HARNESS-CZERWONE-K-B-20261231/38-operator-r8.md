STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Naprawić punkty 1-5 Final Control z rundy 7 (odwołanie do rejestru, decyzje właściciela dla etykiety i 19 przeżyć, opis „1 zabity”, nieblokujące) bez zmian gra/ i bez push.
ZMIANY/COMMIT: allowlista: src-tauri/frontend-v2/tools/i18n-web-divergence.json, src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231/38-operator-r8.md. Commit: SHA w polu commit raportu zwrotnego (po commicie w worktree claude-wip/d5-hkb).

Punkt 1 (ZROBIONE): odwołanie do REJESTR-RUST.md:4233 było fałszywe.
- Stan faktyczny rejestru: dyspozycje/rust-port/REJESTR-RUST.md:4233 to pozycja 4 sekcji „2026-12-23 — decyzje właściciela (ABC)”: „Teksty z nazwami z kodu (D5-41 → D5-44, decyzja właściciela 2026-12-23): 103 teksty widoczne dla gracza z nazwami z kodu dostają zwykłe słowa zamiast tych nazw (wariant B)”.
- Linia 4233 nie zawiera ciągów „rownowaga(W)”, „+=”, „−=”, „×=”, „cap” ani „Procent równowagi”. Słowo „rownowaga” nie występuje w rejestrze.
- Numer „poz. 44” nie występuje w REJESTR-RUST.md jako numer pozycji. Identyfikator w rejestrze to D5-41 → D5-44 (potwierdzone też tematem D5-44 I18N-NAZWY-Z-KODU w runie). Frazę „poz. 44” zastąpiono odwołaniem „REJESTR-RUST.md:4233 (pozycja 4, D5-41 → D5-44), wariant B” we wszystkich 90 wpisach reason w tools/i18n-web-divergence.json (0 pozostałych wystąpień „poz. 44”).
- Trzy wpisy k08d-wealth-rownowaga-w, k08d-wealth-pula-wplyw-z-daninalblgen, k08d-wealth-cap-w-1-pula: ciągi „rownowaga(W)”, „+=”, „−=”, „×=”, „cap” są teraz jawnie opisane jako opis zmiany tekstu, a nie cytat rejestru. Usunięto przypisanie „dopisek r6 wariantu (a)” do rejestru; zostaje „dopisek r6 harnessu, R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231”.
- tools/dom-harness/k-odstepstwa.mjs:5 i :70 (komentarz): odwołanie zmienione na REJESTR-RUST.md:4233, pozycja 4 = D5-41 → D5-44. `node --check` OK.

Punkt 2 (stan kodu sprawdzony, brak zmiany kodu): etykieta jest już „Procent równowagi”:
- src/ui/cityPanel/k08d-wealth.ts:176 używa t('k08d-wealth-rownowaga-w');
- locales/pl/ui-city3.ftl:308 = „k08d-wealth-rownowaga-w = Procent równowagi”;
- divergence value = „Procent równowagi”.
Nie znaleziono w rejestrze wpisu potwierdzającego tę decyzję (patrz punkt 2 w BLOKADACH). Zgodnie z dispatchem nie zmieniano kodu.

Punkt 3 (opis poprawiony, decyzja otwarta): zmierzone zabicia w batchu owned to 20 z 39 (FC), 19 przeżyć z nazwanym powodem w mutate-k08c-przezycia.json (klucz owned) zgadza się z tym (39 = 20 + 19). Nie rozstrzygnięto, czy domknąć 19 przeżyć w tym temacie, czy w D5-189 HARNESS-K08C-MUTANTY — to decyzja właściciela.
- Commit fa70c16a2f nosi w tytule „1 mutant zabity”. Nie zmieniam historii (brak autoryzacji na rewrite); poprawny stan: 20 z 39 zabitych w owned, 19 przeżyć z powodami. Korekta obowiązuje wg tego raportu.

Punkt 4 (nieblokujące, bez zmian, do świadomej akceptacji FC): mutate-k06a-units, mutate-k06a-wiring, mutate-k07a-units, mutate-k07a-keys, mutate-k08c-literals nie są wpięte w .github/workflows/frontend-v2.yml (tylko komentarz). Nie zmieniano workflow w tej rundzie.

Punkt 5 (nieblokujące, bez zmian): mutant equivalent *101 w k08d-wealth.ts:176 przeżywa na danych harnessu (Math.round); *300 czerwieni.

TESTY:
- node --check tools/dom-harness/k-odstepstwa.mjs: OK.
- JSON.parse tools/i18n-web-divergence.json: OK (3 wpisy top-level; zmiana tylko w polach reason).
- node --test tools/dom-harness/i18n-resztki-46.test.mjs: pass 28, fail 0.
- node --test tools/i18n-plural-odmiana.test.mjs: pass 5, fail 0.
- node --test tools/i18n-ticket-number.test.mjs: pass 8, fail 0.
- git diff --check: czysto.
- Cargo nie uruchamiano (zmiany tylko w JSON/komentarzu MJS); nie było czego usuwać z CARGO_TARGET_DIR. Natywnej aplikacji Tauri nie uruchamiano.
- gra/ nietknięte; web tylko przez odczyt.

BLOKADY:
1. Punkt 2: wymagana decyzja właściciela (poz. 44 / „Procent równowagi”) udokumentowana w rejestrze. W REJESTR-RUST.md nie ma takiego wpisu; kod już ma etykietę, więc READY_FOR_DEPLOY wymaga, by właściciel potwierdził ją w rejestrze albo zmienił.
2. Punkt 3: właściciel musi wybrać, gdzie domknąć 19 przeżyć k08c-owned (ten temat czy D5-189).
3. Untracked w worktree (nie dodawane do commita): runs/.../31-evaluator-r6.md, 33-final-control-r6.md, 35-evaluator-r7.md.

RUNDY: 8/10 (po limicie: nie dotyczy)
NASTĘPNY KROK: Evaluator r8 weryfikuje punkty 1 i 3 (opis), Final Control potwierdza blokady 1-2; właściciel decyduje o punktach 2 i 3.
DEPLOY/PUSH: NIE WYKONANO
