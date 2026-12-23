# 14-operator-r2 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 2/5 (poprawka po ustaleniach Final Control R1)

## ZMIANY/COMMIT

- Kod, test i pomiar K7: `3751a9267` (gałąź `claude-wip/d5-kod-en-regula`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula`). Pliki: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/k7-pomiar.mjs` (nowy, powtarzalny pomiar K7).
- Commit tego raportu: commit `runs:` po `3751a9267`; SHA końcowego commita tematu podany w polu `commit` wyniku.
- Allowlista (`tools/i18n/**`, `.github/workflows/code-language.yml` bez zmian, `runs/`): spełniona. Pliki stage'owane po nazwie, bez `git add -A`. `gra/` nietknięte. `.github/workflows/` nietknięte w tej rundzie.
- Trailery commita: użyto wersji z wytycznych systemowych (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`), nie wersji z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). Odstępstwo jak w R1, do potwierdzenia przez orkiestratora.

## ODPOWIEDZI NA USTALENIA FINAL CONTROL R1

1. **Naprawiono (important).** Przyczyna potwierdzona w kodzie: gdy zakres zawiera merge i `origin/<default>` == head (push na gałąź domyślną), kotwica `merge-base(anchor, head)` to sama głowa, więc diff był pusty. Poprawka (`check-new-code-en.mjs`, blok kotwicy): jeśli head jest przodkiem gałęzi domyślnej (`git merge-base --is-ancestor head default`), kotwicą jest base; w pozostałych przypadkach bez zmian. Dodano notę w wyniku. Komentarz nagłówka (linie 24–34) opisuje teraz przypadek pusha.
   - Test: `K4 merge, push to the default branch (default = head): a direct main commit is still checked`. Scenariusz z FC (root, czysty commit na feature, bezpośredni commit na main z „Obsługa gracza”, merge feature do main, `--base root --default-branch main`): oczekiwane 1 trafienie w `tools/a.mjs:2`, notatka „already contains head; linting against base”.
   - Mutacja (usunięcie sprawdzenia przodka): test czerwony, 1 fail. Przywrócono plik bitowo identyczny (`cmp`).
   - Testy: `node --test tools/i18n/check-new-code-en.test.mjs`: 38 pass, 0 fail (R1: 37).
   - Samosprawdzenie commita `3751a9267` względem `684e46eee`: `--mode error`, 0 trafień, 40 linii w zakresie w 2 plikach, kod 0.

2. **K7 — pomiar przeliczony, definicja podana. Wynik K7: niespełnione jako sformułowane, uzupełnione.** Pełna analiza w sekcji K7 niżej. Krótko:
   - Liczby R1 (260 commitów bez merge, 5 root, 13 trafień, 14 226 linii, okno 20: 3 trafienia i 4415/5082 linii) zostają wycofane. Klon był płytki (8 granic `shallow`), a „5 root” to commity graniczne, nie prawdziwe root. Na pełnej historii inne są wszystkie liczby.
   - Liczby FC (44/47/51, 14 993/15 422, okno 5 467/5 597) pochodzą z zakresu gałęzi tematu (`684e46eee`), który w oknie zawiera własne commity tematu (`ad8ba58ce`, `9bd6d4adb`). Ten pomiar mierzy wyłącznie historię wip.
   - Okno 20 ostatnich kod-commitów ma 3 trafienia, nie 20; próby 20 trafień z okna nie da się pobrać. Z tego powodu próbę 20 trafień pobrano systematycznie z całej historii (sekcja K7).
   - Ręczny przegląd: wszystkie 3 trafienia z okna 20 oraz 20 trafień z próby systematycznej (klasy poniżej).

3. **Decyzja właściciela, bez zmiany kodu.** Trafienia w testach są dużą częścią szumu: na pełnej historii 3 912 z 23 440 trafień (17%) jest w plikach testowych (nazwa z `test`/`fixture`/`vector` albo katalog `tests/`). W `src-tauri/frontend-v2/src/ui/i18nValues.test.mjs` jest 12 trafień na pełnej historii. Wyjątki K2 nie obejmują tych testów. Właściciel wybiera: wyjątek ścieżkowy dla testów i18n, marker `i18n-allow` z powodem albo akceptację szumu. Nie zmieniano wyłączeń (reguła przeciw samooszukiwaniu).

4. **Uwaga, bez działania.** Cytowane przez git ścieżki (znaki `"`, `\`, sterujące) nadal są pomijane przez `outOfScopeReason`. W śledzonych plikach katalogów zakresu nie ma takich znaków (ryzyko szczątkowe, bez zmiany). Spacja w nazwie ścieżki jest obsłużona (poprawka R1).

5. **Uwaga operacyjna, bez zmiany kodu.** Force-push z nieosiągalnym `before` daje czerwony job (exit 2), zgodnie z K3 i komentarzem w `.github/workflows/code-language.yml`. Czy ten check jest wymagany, decyduje właściciel. Nie uruchomiono na GitHub Actions (agenci nie pushują i nie uruchamiają CI).

## K7 — POMIAR (definicja, polecenie, wynik)

**Definicja.** Historia: gałąź `rust-port-wip/civ3-claude-20261220` przypięta do tipu `b8c8bdfc7f6ca95ddedf9dfbfb0817ba426c7376` (tip z R1). Kod-commit: commit nie-merge z rodzicem, którego zmiana (z wykrywaniem renames) dotyka ścieżki z `SCOPE_DIRS` (`rust-port/`, `src-tauri/`, `tools/`, `.github/`) z rozszerzeniem z `SCOPE_EXTENSIONS` (`.rs .ts .tsx .mjs .js .sh .yml`). Każdy kod-commit lintowany względem rodzica (`--base <rodzic> --head <commit> --json`). Poza pomiarem: merge'y (934) i root (1).

**Klon pomiarowy.** Pełna historia ze względu na płytki klon roboczy: `git clone --filter=blob:none --no-checkout --single-branch --branch rust-port-wip/civ3-claude-20261220 https://github.com/maciejsieracki/The-Game /tmp/claude-0/s/978716030049/scratchpad/k7-full` (partial clone, 286 MB, bez `shallow`). Sprawdzono: `b8c8bdfc7` jest commitem; `git rev-list --no-merges --count` = 8618; merge'y 934; roots 1.

**Polecenie (powtarzalne):**
```
REPO=/tmp/claude-0/s/978716030049/scratchpad/k7-full \
TIP=b8c8bdfc7f6ca95ddedf9dfbfb0817ba426c7376 \
LINT=/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula/tools/i18n/check-new-code-en.mjs \
node /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula/dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/k7-pomiar.mjs <plik-wyjscia.jsonl>
```
Pomiar uruchomiono dwukrotnie (jednorazowy skrypt, potem `k7-pomiar.mjs`): wyniki identyczne, także próba systematyczna.

**Populacja i wynik (pełna historia, tip `b8c8bdfc7`):**

| Wielkość | Wartość |
|---|---|
| Commity wszystkich (nie-merge / merge) | 8 618 / 934 |
| Commity nie-merge z rodzicem / root | 8 617 / 1 |
| Kod-commity w zakresie lintu (definicja powyżej) | 1 478 |
| Kod-commity z dowolnym rozszerzeniem z listy, wszystkie ścieżki (wariant informacyjny) | 3 370 |
| Zlintowane kod-commity / błędy lintu | 1 478 / 0 |
| Commity z trafieniem | 738 |
| Trafienia | 23 440 (komentarze 15 886; kod/literały 7 554) |
| Dodane linie w zakresie | 856 789 |
| Linie przeniesione (pominięte) / web / allowed | 6 177 / 4 / 0 (przeliczone po poprawce 4 z R2: usunięte linie liczone tylko z plików w zakresie; poprzednio 6 371) |
| Trafienia na katalog | src-tauri/frontend-v2 15 541; rust-port/engine 7 638; rust-port/renderer 136; src-tauri/frontend 67; rust-port/view-model 33; rust-port/spike-gpu-embed 12; rust-port/client 9; rust-port/i18n 2; .github/workflows 2 |
| Trafienia w plikach testowych | 3 912 (17%) |
| Odsetek trafień w dodanych liniach zakresu | 2,7% |

**Okno 20 ostatnich kod-commitów** (od `85128744a` do `d0f04240f`): 20 commitów, 3 trafienia, 5 082 dodane linie w zakresie. Wszystkie trafienia są w `85128744a`.

**Próba systematyczna 20 trafień z całej historii** (pozycje `floor((k+0.5)·N/20)` w kolejności lintu, N = 23 440). Klasy ręcznego przeglądu: K = komentarz po polsku; L-UI = polski tekst UI poza Fluent; L-TOOL = polska etykieta w narzędziu (`tools/`); L-TEST = polski komunikat lub selektor w teście; F-DANE = polska wartość danych gry w fixture albo oczekiwanie testu (kandydat na fałszywy alarm).

| # | Commit | Plik:linia | Klasa | Ocena |
|---|---|---|---|---|
| 1 | 4a165e3d2 | src-tauri/frontend-v2/src/controller/foundFirstCity.test.mjs:51 | K | prawdziwe |
| 2 | fb64cd745 | rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:1731 | L-TEST | prawdziwe |
| 3 | 39d39ae0a | rust-port/engine/tests/p6_zdobycie_miasta_a_bridge.rs:273 | K | prawdziwe |
| 4 | 478836ba2 | rust-port/engine/src/domain/siege_tactics_loop.rs:5246 | K (komentarz dokumentacyjny, bez znacznika `web:`) | prawdziwe |
| 5 | facb6f3d5 | rust-port/engine/tests/p4_1i3_actions.rs:468 (`"tył"` w liście danych testu) | F-DANE | trafienie wg reguły; fałszywy alarm wg F-DANE (kandydat) |
| 6 | 73ad43f25 | rust-port/engine/tests/p6_siege_tactics_loop.rs:8 | K | prawdziwe |
| 7 | 4306ccbc9 | src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3c.mjs:495 | K | prawdziwe |
| 8 | aaf1d4966 | src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2c.mjs:17 | K | prawdziwe |
| 9 | 598da6429 | rust-port/engine/tests/p6_8h2_capital_labels.rs:102 (`("zelazo", "Żelazo")`) | F-DANE | trafienie wg reguły; fałszywy alarm wg F-DANE (kandydat) |
| 10 | b6366b92c | src-tauri/frontend-v2/src/ui/cityPanel/k08d-wealth.ts:182 | L-UI (tekst widoczny dla gracza poza Fluent) | prawdziwe |
| 11 | e7f873ec0 | src-tauri/frontend-v2/tools/dom-harness/run-k08a-units.mjs:5 | K | prawdziwe |
| 12 | 90a3125b7 | src-tauri/frontend-v2/tools/dom-harness/mutate-k06a-units.mjs:50 | L-TOOL | prawdziwe (w zakresie `tools/`) |
| 13 | 8a54bc9a0 | src-tauri/frontend-v2/tools/dom-harness/run-k02-styles.mjs:87 | K | prawdziwe |
| 14 | 4debc04ff | src-tauri/frontend-v2/src/ui/empireDetailPanel.ts:1902 | K (linia komentarza blokowego; klasyfikator podał code-or-literal) | prawdziwe |
| 15 | 4debc04ff | src-tauri/frontend-v2/tools/dom-harness/mutate-hud-empire.mjs:28 | L-TOOL | prawdziwe |
| 16 | 27433c61e | src-tauri/frontend-v2/src/ui/sidePanelHud.ts:96 | K | prawdziwe |
| 17 | 9436292b1 | src-tauri/frontend-v2/src/ui/unitInfoCard.ts:392 | K (komentarz blokowy) | prawdziwe |
| 18 | a5548ab6f | src-tauri/frontend-v2/src/ui/techDiscoveryNotice.ts:123 | K | prawdziwe |
| 19 | cd69a8fbf | src-tauri/frontend-v2/src/ui/leaderPortraits.ts:10 | K | prawdziwe |
| 20 | e3dcf5bee | rust-port/engine/tests/derived_values.rs:348 | K | prawdziwe |

Wynik próby, dwa odczyty (poprawka R2 wg ustaleń Evaluatora, pkt 5):
- **Wg reguły jak napisano** (K2 wyklucza tylko wymienione ścieżki i wiersze `web:`; polskie słowo w literale testu nie jest wyjątkiem): 20 z 20 trafień jest trafieniami zgodnymi z regułą, fałszywe alarmy 0/20.
- **Wg klasyfikacji F-DANE** (polska wartość danych gry w literale testu, nie tekst kodu ani UI): 2 z 20 (pozycje 5 i 9: `"tył"`, `"Żelazo"`), czyli 10%. Przedział 95% (Wilson) ok. 3%–30%, więc próba jest mała.
- Który odczyt jest właściwą miarą, zależy od tego, czy literały z danymi gry w testach mają być wyjątkiem. To decyzja właściciela (patrz odpowiedź 3), nie wytwór tematu.

Okno 20: 3/3 prawdziwe (za mała próba do oszacowania odsetka).

Uwaga o klasyfikatorze: linie komentarza blokowego bez prefiksu `//`/`*` (pozycje 14 i 17) dostają etykietę `code-or-literal` zamiast `comment`. To tylko etykieta; wykrywanie i liczba trafień są bez zmian. Nie poprawiano (poza zakresem rundy).

**Wnioski dla K8 (kandydaci, bez wdrażania).**
- Tryb `error` nadal nie jest gotowy. Na pełnej historii 738 z 1 478 kod-commitów ma trafienie; sam fakt istnienia szumu w historii nie blokuje trybu `warn`, ale tryb `error` wymaga wyjątków (sekcja 3 odpowiedzi) i decyzji co do kluczy danych gry (F-DANE).
- **Słownik polskich rdzeni (identyfikatory bez ogonków): kryterium K8 dla słownika NIESPEŁNIONE w tej rundzie.** Powód: K8 wymaga liczb z K7 (ile trafień dałby słownik, ile z próby jest prawdziwych), a pomiar wymaga listy rdzeni. Ta lista nie istnieje w repo i jej zawartość to decyzja produktowa, nie wytwór tematu, więc nie została zmierzona ani zdefiniowana. Pomiar możliwy po zatwierdzeniu listy przez właściciela (przebieg po pełnej historii jak w K7). Decyzja właściciela: czy taka lista ma powstać i czy będzie podstawą trybu `error`.
- Liczba 23 440 dotyczy historii, nie pojedynczego pusha. W CI liczy się tylko zakres pusha/PR.

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs`: 38 pass, 0 fail.
- Mutacja anchora (usunięcie sprawdzania przodka): 1 fail (test „push to the default branch”).
- `actionlint` (`/tmp/claude-0/s/978716030049/scratchpad/tools-bin/actionlint`) na `.github/workflows/code-language.yml`: 0 błędów (workflow bez zmian).
- `git diff --check`: czysto.
- Skan polskich liter (ten sam zestaw co w skrypcie) w trzech zmienianych plikach: 0 linii.
- Samosprawdzenie lintu na `3751a9267` (`--base 684e46eee --head HEAD --mode error`): 0 trafień, kod 0.
- K7: pełna historia (1 478 kod-commitów, 0 błędów lintu), dwa przebiegi identyczne. Czas: około 12 min na pełnym przebiegu (~0,45 s na commit, klon z lazy blobami).

## BLOKADY

- Brak blokad po stronie tematu.
- Lokalny klon `/home/user/The-Game` pozostaje płytki (8 granic). Pomiar K7 wykonano na osobnym klonie pełnej historii (`k7-full`), nie na klonie roboczym.
- Nie wykonywano push, PR, merge ani rerunów CI. Worktree tematu nie usunięto.
- Decyzje właściciela (nie blokują zamknięcia rundy): wyjątki dla testów i18n (3 912 trafień w testach), klucze danych gry (F-DANE), wymagalność checka przy force-pushu, tryb `error` i słownik rdzeni.

## NOTATKI DLA EWALUATORA

1. Korekta R1 jest istotna: liczby z `10-operator-r1.md` pochodzą z płytkiego klonu i są nieprawdziwe (w tym „13 trafień” i „260 commitów”). Ten raport je zastępuje. Raportu R1 nie edytowano (plik historyczny).
2. Liczby FC (44/47/51, 14 993/15 422, 5 467/5 597) nie są sprzeczne z tym pomiarem; mierzą inny zakres (gałąź tematu z własnymi commitami). Definicja tego pomiaru jest podana powyżej i w `k7-pomiar.mjs`.
3. Próba systematyczna nie jest losowa; jest powtarzalna. Przy N = 23 440 pozycje 1..20 są wyznaczone wzorem, nie wyborem ręcznym.
4. Trailery commita: wersja systemowa, do potwierdzenia (patrz ZMIANY/COMMIT).

## RUNDY

2/5

## NASTĘPNY KROK

Evaluator weryfikuje odpowiedzi 1–5, mutację anchora (test), pomiar K7 (polecenie, klasyfikację 20 + 3 trafień) i korektę liczb R1. Final Control decyduje o zamknięciu rundy 2. Decyzje właściciela: wyjątki testów i18n, klucze danych, wymagalność checka przy force-pushu, tryb `error` i pomiar słownika rdzeni (K8). Po Final Control integracja przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
