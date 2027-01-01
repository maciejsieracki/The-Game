STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-K08B-NAGLOWEK-20270101
GOAL: Poz. 244: nagłówek skryptu verify-k08b-copies wymienia tylko partie rail|title, a skrypt ma 4 partie (uwaga z poz. 212). Opis w nagłówku i w README narzędzi ma zgadzać się z kodem.

ZMIANY/COMMIT: oceniany commit 502d9b375b2dd2f6be4cc9039c79b9e4b7bb9dbe (claude-wip/d5-k8hd).
- Diff względem bazy dispatchu 1e1ab75e1e: 2 pliki. (a) dyspozycje/autobot/runs/R-CLAUDE-D5-K08B-NAGLOWEK-20270101/00-dispatch.md (dokument runu, w allowliście katalogu runu). (b) src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs, 2 wiersze dodane / 1 usunięty, tylko komentarz: linia 16 usage `[--batch rail|title|owned|purchase]`, linia 17 nowa (domyślna partia rail; mapowanie partia -> plik).
- Zakres diffu mieści się w allowliście (plik skryptu, komentarz; katalog runu). Nie zmieniono gra/, kodu wykonywalnego, WERSJE.md ani innych plików. Allowlista wymienia tools/README.md, którego nie ma w repo (README narzędzi frontend-v2 ani tools/README.md nie wymieniają partii K08B, zweryfikowane grep-em) — rozbieżność nazewnicza dispatchu, bez wpływu na wynik.
- Źródło prawdy partii: tools/dom-harness/k08b-subs.mjs BATCH_RAIL/TITLE/OWNED/PURCHASE (pliki k08b-rail/title/owned/purchase.ts) i BATCHES (linia 108); batchByName (linie 111-113) rzuca dla nieznanej partii. Nagłówek po zmianie zgadza się z tym kodem; linia 17 poprawnie wskazuje default rail (verify linia 36: `argOf('--batch') ?? 'rail'`).

ZNALEZIONE USTALENIA (K1: „inne miejsca opisujące te partie sprawdzone” — nie w pełni):
1. src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs:33 — komunikat usage w console.error nadal brzmi `[--batch rail|title]`, choć linia 16 po zmianie wymienia cztery partie. To kod (string), nie komentarz, więc zmiana jest poza K2 („tylko komentarze”) i poza sensem minimalnej zmiany; operator też to odnotował (10-operator-r1.md, pozycja 2). Oczekiwana poprawka: zmienić string na `[--batch rail|title|owned|purchase]` (zmiana tylko stderr przy braku --pin-dir, kod wyjścia 2 bez zmian) albo jawnie zapisać w BLOKADACH, że to odłożone do osobnego tematu. Decyzja orkiestratora/właściciela, czy rozszerzyć allowlistę o tę linię.
2. src-tauri/frontend-v2/tools/dom-harness/gen-k08b-port.mjs:9 (usage) i :10 (opis domyślnego `--out`) — nadal `--batch rail|title`. Generator używa batchByName (linia 28), więc przyjmuje cztery partie; opis jest nieaktualny. Plik jest poza allowlistą dispatchu, więc nie zmieniany w tym commicie. Oczekiwana poprawka: rozszerzyć allowlistę o ten plik (komentarz w linii 9) albo odnotować jako zgłoszenie porządkowe. Ten sam typ błędu opisowego co w temacie.

POMIARY (własny świeży worktree na 502d9b375b, usunięty po pomiarach):
- K2 (zachowanie bez zmian, verify przed i po): `node tools/dom-harness/verify-k08b-copies.mjs --pin-dir <git archive 9b019a7d8 gra/src gra/data> --batch {rail,title,owned,purchase}` na HEAD: rc=0 ×4, „verify-k08b-copies: OK”. Na bazie 1e1ab75e1e: rc=0 ×4, identyczny wynik (diff wyjścia rail pusty). Uwaga: pin-dir wskazuje katalog nadrzędny względem gra/ (pin-dir/gra/src/ui/cityPanel.ts). Gate wymaga node_modules (npm ci --ignore-scripts w src-tauri/frontend-v2).
- K2 (diff tylko komentarze): `node --check verify-k08b-copies.mjs` OK; `git diff --check 1e1ab75e1e HEAD` czysty.
- K3 (testy): `node --test tools/*.test.mjs tools/i18n/*.test.mjs` w src-tauri/frontend-v2 z zainstalowanymi node_modules: tests 247, pass 242, fail 0, skipped 5. Bez node_modules 22 testy padają identycznie na bazie i na HEAD (ERR_MODULE_NOT_FOUND, np. @fluent/bundle) — to brak zależności środowiska, nie wada commita. Operator podał 955/955; liczba różni się od mojej (inny zakres globów lub liczenie), wynik zielony w obu przypadkach.
- K3 (bramka języka): `node tools/i18n/check-new-code-en.mjs --base 1e1ab75e1e --head HEAD` (plik w root repo, nie w frontend-v2): 0 trafień, 0 ostrzeżeń, 2 linie w zakresie, 1 plik. Bramka zielona.
- Czas: nie mierzono (zmiana tylko komentarza; K2 dotyczy wyniku).

BLOKADY: brak blokad technicznych. Ustalenia 1-2 wymagają decyzji o allowliście (poza zakresem tego commita), nie są DECISION_REQUIRED dla web (web nie ma tego pliku).

RUNDY: 1/10 (ocena rundy 1; ostatni werdykt: PASS-WITH-NOTES)
NASTĘPNY KROK: Final Control rundy 1 — ocena ustaleń 1-2 (rozszerzenie allowlisty lub odnotowanie jako zgłoszenie porządkowe); następnie integracja orkiestratora (nie w tym temacie).
DEPLOY/PUSH: NIE WYKONANO
