# 26-operator-r5 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: gałąź claude-wip/d5-resztki-46, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-resztki-46. Commity tej rundy:
  - 87211c78c4 — KOD-EN (ustalenie 1), inwentarz i komentarz strażnika (ustalenie 2b, 2c). Plik: src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs.
  - 350f2a1bf7 — buildModeHud.ts:557 dopisany jako forma liczbowa (ustalenie 2b). Ten sam plik.
  - commit tego raportu: patrz StructuredOutput (commit: pełny SHA), plik 26-operator-r5.md.
  Kod produkcyjny, locales, manifesty i listy wyjątków NIE zmienione w tej rundzie. Allowlista zachowana (tools/ w allowliście). Poza allowlistą: nic. gra/ i WERSJE.md bez zmian. Pliki untracked 15/17/19/21/23 (cudze raporty z poprzednich rund) NIE dodane do commita.
TESTY: (wykonane w worktree tematu; po commitach 87211c78c4 i 350f2a1bf7)
  - KOD-EN: `node tools/i18n/check-new-code-en.mjs --mode error --base e5fad4d3f` → 0 trafień, rc 0 (przed poprawką: 8 trafień, rc 1). Ostrzeżenia nieblokujące: 6 (k05b-jednostki.ts:130, :131, :134; i18n-resztki-46.test.mjs:60, :61, :265 — słowo „jednostk” w identyfikatorach istniejących kluczy i nazwie pliku).
  - KOD-EN, baza zerowa z bramki (`--base 099b82819a`): 0 trafień, rc 0.
  - `node --test src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs`: 28/28 pass (przed rundą: 23/23 wg Evaluatora r4; dodane testy inwentarza).
  - `npm run test:i18n` (frontend-v2): rc 0, fail 0.
  - `npm run typecheck:harness`: rc 0.
  - `npm run check` (frontend-v2): rc 0 (verify-port-completeness bez_wpisu=0; verify-repin-r4-exclusions niezgodnych=0; verify-repin-ui3-copies niezgodnych=0).
  - `npm run harness:i18n`: rc 0, WYNIK: PASS.
  - `node --test tools/bramki-przed-push.test.mjs`: 65 pass, 0 fail.
  - `git diff --check 099b82819a HEAD`: rc 0.
  - NIE wykonano: `tools/bramki-przed-push.mjs --pelne` (pełna wersja: clippy, testy silnika, harnessy przeglądarkowe, Tauri probe). Powód: runda zmienia wyłącznie plik testu node (bez Rust, bez locales, bez kluczy, bez kodu produkcyjnego), więc bramki Cargo i repin nie mają czego sprawdzać. Uruchomiony `--plan` pokazuje 418 zmienionych plików względem 099b82819a (cała gałąź, nie tylko ta runda); pełnego przebiegu nie robiłem.
  - NIE wykonano: `cargo test` (brak zmian w Rust i kluczach, CARGO_TARGET_DIR nie utworzony, nic do usunięcia), run-repin-ui2c/ui2e/ui3b/ui3c/ui3d (brak zmian w kodzie i ledgerze; wyniki Evaluatora r4 pozostają aktualne).
  - Cargo nie uruchamiano, więc nie usuwano prywatnego target.
BLOKADY: brak blokad tej rundy. Pozostałe ustalenia nieblokujące w sekcji „Ustalenia Final Control r4 — status”.
RUNDY: 5/5 (ostatnia runda). Po tej rundzie limit wyczerpany: jeśli Evaluator r5 lub Final Control wystawi FAIL, wynik to LIMIT-5-EXCEEDED z decyzją wymaganą od właściciela.
NASTĘPNY KROK: Evaluator r5 (niezależna ocena tego samego ID i gałęzi), potem Final Control. Brak integracji w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia Final Control r4 — status

### 1. KOD-EN (ważne, blokuje R6) — ZROBIONE
- SITES, wiersze 150–154 i 159 (literały PL wartości testu): dopisany `// i18n-allow: PL value under test (...)` na każdej linii (wzór z reszty pliku).
- Komentarz w linii 158 (zawierał „BRĄZ”) przepisany po angielsku; bez polskich znaków poza dopuszczeniami.
- Nazwa testu w linii 170 przepisana po angielsku (bez „Brąz”).
- Pomiar: 8 trafień → 0 trafień, rc 1 → rc 0.

### 2. Lista miejsc i komentarz „pełna lista” — ZROBIONE (a, b, c)

(a) Liczba. Obrona r4 (24-obrona-r4.md, pkt 4) i operator r4 (22-operator-r4.md, sekcja 1) podały „9 wywołań”. To była pomyłka. Tabela r4 wymieniała 10 pozycji wywołań dla 8 kluczy (tdne-epoka ×3, ttvw-epoka, tar-epoka-podtytul, iar-epoka, war-epoka, bar-epoka, k04b-stock-epoka, k05b-karty-epoka). Poprawny inwentarz składania nazwy epoki po etykiecie (pomiar grepem i przeglądem `tx|t|i18nT(…epoka…)` oraz `+ valueLabel` w src/ui), bez wyjątku spr-epoka:
- 18 wywołań: tdne-epoka ×3 (techDiscoveryNotice.ts:378, :551, :897); tdne-awans-do-epoki ×2 (:535, :893); tdne-kamien-milowy-awans-do ×2 (:554, :901); shhd-awans-do-epoki ×1 (scienceHubHud.ts:364); shhd-technologie-epoki ×2 (:371, :375); ttvw-epoka ×1 (techTreeView.ts:615); tar-epoka-podtytul ×1 (technologyAdapter.ts:369); iar-epoka ×1 (improvementAdapter.ts:251); war-epoka ×1 (wonderAdapter.ts:137); bar-epoka ×1 (buildingAdapter.ts:336); k04b-stock-epoka ×1 (k04b-stock.ts:97); k05b-karty-epoka ×1 (k05b-karty.ts:176); hd-epoka ×1 (hud.ts:1639).
- Wyjątek: spr-epoka, sciencePicker.ts:938, nagłówek SVG wielkimi literami (GUARD_EXCEPTIONS).
- Uwaga: tabela r4 pokrywała 10 z 18 wywołań. Pozostałe 8 (hud.ts:1639 oraz 7 wywołań T5 w techDiscoveryNotice.ts i scienceHubHud.ts) były sprawdzane w teście tylko ręcznie składanymi napisami, nie przez miejsce w kodzie. Od tej rundy są w NAME_SITES (pin źródła + liczba wystąpień + wynik EN/PL).

(b) Składania liczbowe i hud.ts:1639.
- hud.ts:1639 (hd-epoka + valueLabel(s.epoka)): nazwa, dwukropek już jest w kluczu. Wynik EN „Era: Bronze”, PL „Epoka: Brąz” (zgodny z webem: gra/src/ui/hud.ts:1611 @07d2fbd72, `'Epoka: ' + s.epoka`). Dodany do NAME_SITES. Bez zmiany kodu i kluczy.
- Liczbowe (etykieta + numer, nie nazwa), 10 miejsc, dodane do NUMERIC_SITES z pinem źródła i liczbą wystąpień:
  - k01a-fundament.ts:726 („Era 4”, bez dwukropka: k01a-fundament-epoka EN = „Era”), k06b-kolejki.ts:419 i k07a-fundament.ts:254 („Era 3”, klucze EN = „Era”); k04b-stock.ts:94 daje w EN „Era: 3” (k04b-stock-epoka EN = „Era:” od tej rundy; wcześniejszy zapis „Era 3” bez dwukropka był błędny, poprawka w Obronie r5, zarzut 1b);
  - buildingAdapter.ts:91 (fallback liczbowy z bar-epoka, który po r4 ma dwukropek, więc wynik to „Era: 4”);
  - k03-cards.ts:312 (kcs-epoka, mp.epoka: number, typ z k03-cards.ts:292), k08e-karty-a.ts:124 (k08e-karty-a-epoka, mp.epoka), k05b-jednostki.ts:194 i :196 (k05b-jednostki-epoka-2 + mpSnap.epoka / epoch);
  - buildModeHud.ts:557 (bmhd-epoka + w.epokaWejscia: number, małe „era” w atrybucie title; nie na allowlist, nie zmieniane).
- Rozstrzygnięcie: liczby nie są nazwami epoki, więc nie dostają dwukropka wymaganego przy nazwie. Podstawa: web wypisuje numeryczny fallback jako `'Epoka ' + era` bez dwukropka (gra/src/game/era-gate-ui.ts:30 @07d2fbd72). Wszystkie te formy mają pin źródła i test „Era 3”.
- Jawnie odnotowana niekonsekwencja, nieblokująca: fallback buildingAdapter.ts:91 daje „Era: 4” (dwukropek z bar-epoka EN = „Era:”), a fallbacki k01a/k06b/k07a dają „Era N” bez dwukropka. Pozostałe miejsca nie zmieniane.
- Podwójna etykieta (poprawka w Obronie r5, zarzut 1; nieosiągalna przy 3 epokach, EPOCH_LABEL k01a-fundament.ts:721 ma 1–3): fallback liczbowy wchodzi do składania z drugą etykietą. Wynik EN dla epoki spoza zakresu: k04b-stock.ts:97 „Era: Era: 3”; buildingAdapter.ts:336 (`${tx('bar-epoka')} ${epochLabelNum(...)}`) „Era: Era: 4”; k05b-karty.ts:176 przez k01a-fundament.ts:726 „Era: era 4”. Naprawa wymaga zmiany fallbacku na samą liczbę w czterech plikach spoza allowlisty tematu (k04b-stock.ts, buildingAdapter.ts, k05b-karty.ts, k01a-fundament.ts); sama zmiana klucza fallbacku nie wystarcza (k04b-stock.ts:97 dopisuje etykietę ponownie). Nie wykonano w tym temacie — DO DECYZJI CZŁOWIEKA (osobny temat lub rozszerzenie allowlisty).

(c) Komentarz nad SITES był fałszywy (strażnik COMP: tylko forma szablonu `tx(…epoka…)} ${nazwa}`, klucze zawierające „epoka”, nazwa w NAME). Poprawka: komentarz zawęża, co strażnik skanuje; formy konkatenacji i liczbowe są w NAME_SITES i NUMERIC_SITES (pin źródła + liczba). Nie zmieniono zachowania strażnika.

### 3. unitInfoCard.ts:299 `${unit.Ruch} hex` — NIE ZMIENIONE (poza tematem)
Ta sama klasa defektu co T2, poza allowlistą i poza wymienionymi miejscami. Do osobnego tematu. Ten sam defekt, który Evaluator r4 wymienił w ustaleniu 4: entityCards/unitAdapter.ts:186, :187, :197, :199 oraz empireDetailPanel.ts:4235 (`N hex` bez odmiany). Proponowany osobny temat dla orkiestratora: odmiana „hex” w jednostkach.

### 4. tests/bridge_contract.cjs rc 1 — NIE ZMIENIONE (pre-existing, zgłoszenie orkiestratorowi)
Potwierdzone: `node tests/bridge_contract.cjs` → AssertionError „Tauri handler list differs from EXPECTED_TAURI_HANDLERS”; w różnicy są m.in. `save_slots::allocate_save_slot`, `save_slots::delete_save`. `git diff e5fad4d3f HEAD -- tests src-tauri/src` jest pusty, więc nie wynika z tej gałęzi. Poza tematem.

### 5. Domyślna wartość domK4 false — NOTA, bez poprawki
Bez zmian. Odnotować przy integracji: domK4 false przy ng-sum-easy wyłącza porównanie DOM wiersza Barbarzyńców w k4-dom-expand.mjs, run-repin-ui2e.mjs i harnessach ui2c/ui3b/ui3c; udokumentowane w polu reason tools/i18n-web-divergence.json; test i18n-resztki-46.test.mjs (T4 harness DOM) to pilnuje.

## Uwagi do polecenia (odstępstwa od dispatchu)
- Trailery commitów: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowałem trailery z atrybucji systemowej tej sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`). Orkiestrator może zmienić, jeśli chce dosłownej wersji z dispatchu.
- Ostrzeżenia KOD-EN (6, nieblokujące) pozostają: identyfikatory istniejących kluczy i nazwa pliku k05b-jednostki.ts — zmiana wymagałaby zmiany kluczy/pliku, poza GOAL.
- Mutacje R5 nie były powtarzane w tej rundzie (dodane testy inwentarza nie zmieniają kodu produkcyjnego, ich czerwienie przy przywróceniu nazwy/formy sprawdza pin źródła, nie mutacja).

## Pliki
- src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs (commity 87211c78c4, 350f2a1bf7)
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/26-operator-r5.md (ten raport)
