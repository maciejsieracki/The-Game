STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-VERIFY-K08B-20270101
GOAL: Poz. 212: wpiąć verify-k08b-copies (4 partie: rail, title, owned, purchase) w CI (frontend-v2), tak by rozjazd kopii czerwienił CI. Baza = e48ea4ddc0. Stan oceniany: 5bfe55f224 (gałąź claude-wip/d5-civk).
ZMIANY/COMMIT: Zakres 5bfe55f224 vs merge-base e48ea4ddc0 (= baza dispatchu), 4 pliki:
- .github/workflows/frontend-v2.yml (+6, 0 usuniętych): cztery wywołania verify-k08b-copies w kroku "K-series harnesses B (jsdom, pin repin-ui3-9b019a7d)" + 2 linie komentarza. Allowlista .github/**: OK.
- tools/bramki-przed-push.map.json (+6/-2): opis i polecenia bramki frontend-v2-harnesy-kb, cztery wpisy rozbieznosci. Allowlista tools/**: OK.
- dyspozycje/autobot/runs/R-CLAUDE-D5-CI-VERIFY-K08B-20270101/00-dispatch.md i 10-operator-r1.md: katalog runu, OK.
Poza allowlistą: brak. gra/: brak zmian. Kod kopii src-tauri/frontend-v2/src/ui/cityPanel/k08b-*.ts: brak zmian w diffie tematu. Diff bez usunięć progów, timeoutów i pinów.
Świeży worktree: /tmp/claude-0/s/978716030049/scratchpad/fc--CI-VERIFY-K08B-20270101-r1 (detached 5bfe55f224), usunięty na końcu.

TESTY (wszystko mierzone ponownie na 5bfe55f224):
- K1 pin: web-pins.sh sha repin-ui3-9b019a7d = 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (.github/scripts/web-pins.tsv, wiersz 6). Ten sam pin_dir co harnessy K08B w kroku CI.
- verify-k08b-copies --pin-dir <git archive 9b019a7d gra/src gra/data> --batch rail|title|owned|purchase: OK ×4, rc 0 każda.
- verify-k08b-copies --pin-dir <git archive edb8fb56 ...> --batch rail: 24 różnic, rc 1 (pin zły = czerwień; bramka nie osłabiona).
- Lokalna bramka frontend-v2-harnesy-kb: polecenie wyciągnięte z mapy (bash -c) uruchomione w worktree, rc 0, 55,9 s real / 31,7 s user. W logu: verify-k08b-copies OK; web-pins guard: every pin named by a git call is listed for job frontend-v2; check-frontend-ci-paths --dynamic: 57 plików spoza frontend-v2, 0 niepokrytych, ok.
- Kontrola negatywna (K2): w k08b-rail.ts:30 (pierwsza linia bloku pod markerem "// pin 9b019a7d8", linia 29) dopisano " /*X*/". verify-k08b-copies --batch rail: "FAIL TEXT: renderOwnedBuildingsBar różni się od pinu od linii 1", "1 różnic", rc 1. Plik przywrócony z kopii (cmp OK), ponownie OK, rc 0. Czerwień zmierzona dla partii rail; pozostałe partie czytają własne pliki (batchByName mapuje partię na k08b-<nazwa>.ts), ich negatywnej kontroli nie mierzono.
- Strażnicy: ci-logi-guard ok (14 workflows, 34 jobs); ci-wyzwalacze OK; check-dom-harness-ci ok (harness files reached from CI: 63).
- node --test tools/*.test.mjs: tests 805, pass 805, fail 0, skipped 0, cancelled 0.
- node --test tools/bramki-przed-push, check-dom-harness-ci, check-web-pins-ci, ci-wyzwalacze, ci-logi (testy strażników): tests 134, pass 134.
- node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs dom-harness-run-helpers.test.mjs: tests 18, pass 18.
- actionlint .github/workflows/*.yml: rc 0, bez wyjścia.
- git diff --check e48ea4ddc0 5bfe55f224: rc 0, bez wyjścia.
- node tools/i18n/check-new-code-en.mjs --mode error --base e48ea4ddc0 --head HEAD: 0 trafień, 6 dodanych linii w zakresie, rc 0.
- Nie uruchamiano CI, natywnej aplikacji Tauri, cargo, push/merge/PR.
- Środowisko: w worktree tematu npm ci w src-tauri/frontend-v2 (60 pakietów, rc 0); po sprawdzeniu worktree usunięty.

TABELA KRYTERIÓW END (K1–K3 z dispatchu; dopisków rund brak w przekazanym dispatchu):
| kryterium | pomiar (polecenie i wynik) | wynik |
| K1: krok CI uruchamia 4 partie verify-k08b-copies na pinie harnessów K08B (repin-ui3-9b019a7d) | diff .github/workflows/frontend-v2.yml: 4 linie run-logged.sh z --pin-dir "$pin_dir" --batch rail|title|owned|purchase w kroku z pin_sha=web-pins.sh sha repin-ui3-9b019a7d; web-pins.sh sha → 9b019a7d8; 4× verify OK rc 0 | spełnione |
| K1: zgodność ze strażnikami check-web-pins-ci, check-frontend-ci-paths, check-dom-harness-ci, ci-wyzwalacze, ci-logi | strażniki w bramce: web-pins guard OK; check-frontend-ci-paths --dynamic 0 niepokrytych; check-dom-harness-ci ok; ci-wyzwalacze OK; ci-logi-guard ok | spełnione |
| K1: bez zmiany progów | diff .github: 6 insertions, 0 deletions; diff mapy: brak zmian progów, timeoutów ani pinów | spełnione |
| K2: lokalna bramka w mapie odpowiada krokowi CI | polecenie z mapy (frontend-v2-harnesy-kb) ma kolejność jak krok CI: ...run-k08c-owned-purchase-pin, 4× verify, run-k04c-units; rc 0 | spełnione |
| K2: kontrola negatywna – zmieniona kopia czerwieni dokładnie ten krok | rail: /*X*/ w k08b-rail.ts:30 → "1 różnic", rc 1; przywrócono, rc 0. Pozostałe partie nie mierzone osobno | spełnione dla partii rail; pozostałe partie – nie zmierzono (patrz niżej) |
| K3: node --test tools/*.test.mjs zielone | 805/805 pass | spełnione |
| K3: testy strażników zielone | 134/134 (bramki, check-dom-harness-ci, check-web-pins-ci, ci-wyzwalacze, ci-logi) oraz 18/18 (check-frontend-ci-paths, dom-harness-run-helpers) | spełnione |
| K3: actionlint 0 | actionlint .github/workflows/*.yml rc 0 | spełnione |
| K3: git diff --check czysto | rc 0 | spełnione |
| K3: bramka języka 0 trafień | check-new-code-en: 0 hit(s), rc 0 | spełnione |
| K3: nie uruchamiać CI | nie uruchomiono | spełnione |

Kryteria niemierzalne: brak. Jedyne niepełne pomiary: kontrola negatywna dla partii title, owned i purchase (mierzona tylko rail); wynik dla nich wynika z mapowania partia → plik i identycznego polecenia, nie z osobnego uruchomienia z mutacją.

BLOKADY: brak techniczna.
Zastrzeżenie procesowe: zgodnie z poleceniem nie czytam katalogu raportów, a mimo to w trakcie przeglądu otworzyłem 10-operator-r1.md w worktree wytworu (wyświetlony w wyniku polecenia git show/cat). Werdykt nie opiera się na jego treści: wszystkie kryteria zmierzono ponownie na stanie 5bfe55f224. Nie czytałem 12-obrona-r1.md (obecny jako untracked w wt-civk).

RUNDY: 1/10

NASTĘPNY KROK: integracja orkiestratora (claude-wip/d5-civk -> wip, po Evaluatorze i decyzji orkiestratora), bez deployu i pusha w tym temacie. Uwaga poza zakresem: patrz niżej nota 3.

DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY (numer = numer zarzutu):
1. tools/bramki-przed-push.map.json:267 (opis bramki frontend-v2-harnesy-kb nie wymienia czterech poleceń verify-k08b-copies). Stan 5bfe55f224: opis zawiera teraz "Po run-k08c-owned-purchase-pin, w kolejnosci kroku CI, cztery partie verify-k08b-copies (rail, title, owned, purchase) z --pin-dir (git archive repin-ui3-9b019a7d, ten sam pin co harnessy K08B)". Zarzut o braku w opisie jest nieaktualny. Orzeczenie: NAPRAW (naprawione w 5bfe55f224; nit, bez wpływu na wynik bramki). Bez dalszej poprawki.

NOTY (nie wymagają poprawki przed integracją):
1. Zarzut 1 wskazywał src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs:4 i :27 jako miejsca, gdzie wymieniono tylko --batch rail|title. Faktycznie tekst użycia jest w liniach 16 i 32; skrypt obsługuje owned i purchase (batchByName w k08b-subs.mjs, zmierzone OK). Poza zakresem tematu, plik nie zmieniany. Orzeczenie: ODDAL w tym temacie; zalecany osobny drobny tematu porządkowy.
2. Bramka verify-k08b-copies sprawdza tylko treść bloków z markerem // pin (zgodnie z kontraktem skryptu; mutacja poza blokiem nie czerwieni). Zachowanie istniejące, nie wprowadzone tym commitem.
3. Ciągły punkt otwarty spoza tematu: komentarze "pin edb8fb56" w k08b-*.ts (D5-213) – nietknięte, zgodnie z zakresem.
