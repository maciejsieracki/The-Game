STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DOM-BAZA-20261231
GOAL: Poz. 172: 6 różnic harnessu DOM obecnych także na bazie (z FC D6 53+54): przyczyna i naprawa albo lista.
ZMIANY/COMMIT: Stan oceniony: 237d4bcae8cc00536a3ce5e64caedb30e88135c4 (gałąź claude-wip/d5-dbaz). Merge-base z bazą f0a3bb73e2 (dispatch) = f0a3bb73e2. Własne zmiany tematu względem 1ffb780d1a (scalony wip, zawiera go w całości) to 9 plików, wszystkie w allowliście: src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs, tools/dom-harness/approved-text.mjs (nowy), tools/dom-harness/pin-label.mjs (nowy), tools/dom-harness/run.mjs, oraz 5 plików katalogu runu. Poza allowlistą: brak (gra/, .github/, tools/ w korzeniu nietknięte). git diff --check: czysto. Commit 237d4bcae8 dotyczy wyłącznie testu rejestru (usunięty literał 156, zostaje porównanie z liczbą policzoną z rejestru i warunek > 0).
TESTY: (środowisko: świeży worktree /tmp/claude-0/s/978716030049/scratchpad/fc-ARNESS-DOM-BAZA-20261231-r2, npm ci w src-tauri/frontend-v2; bez natywnej aplikacji Tauri; bez cargo; worktree usunięty po pomiarach)
- node --test tools/dom-harness-run-helpers.test.mjs: 7/7 pass
- node --test tools/*.test.mjs (22 plików): 22/22 pass, 0 fail
- node --test src/**/*.test.mjs (72 plików): 72/72 pass, 0 fail
- node tools/check-dom-harness-ci.mjs: ok; harness files reached from CI: 61; run-*.mjs outside CI with an entry: 20 (exit 0)
- npm run check: exit 0 (verify-port-completeness: src=308 z_odpowiednikiem_w_webie=123 bez_wpisu=0)
- Mutacja 1 (approved-text.mjs: zmiana mapowania par, cudzysłów): helpers test 1 fail (czerwień), przywrócono kopią pliku
- Mutacja 2 (approved-text.mjs: pominięcie ostatniej pary rejestru): helpers test 1 fail (czerwień), przywrócono kopią pliku; po przywróceniu 7/7 pass
- Harness DOM (node tools/dom-harness/run.mjs --pin-dir <katalog z gra/ z edb8fb56>, pin archiwalny git archive edb8fb56 gra; jsdom, nie natywna aplikacja):
  - baza 1ffb780d1a: dom-harness: pin=edb8fb56 modułów=15 przypadków=3861 różnic=6
  - 237d4bcae8: dom-harness: pin=<etykieta katalogu> modułów=15 przypadków=3861 różnic=2 (odstepstwa_tekstu_zatwierdzone=2 w mapLoadingOverlay i 2 w saveLoadDialog)
  - Uwaga: w wyniku gałęzi etykieta pinu to nazwa katalogu (fc-r2-pin-edb8), bo nie podano --pin-label; to zamierzone zachowanie pin-label.mjs.

BLOKADY: brak blokad formalnych. Nierozstrzygnięte poza zakresem: właściciel dwóch pozostałych różnic minimapHud (patrz K2).
RUNDY: 2/10 (nowa runda FC; zarzuty: brak, brak odpowiedzi do rozstrzygnięcia)
NASTĘPNY KROK: integracja decyzją orkiestratora po zamknięciu uwagi poniżej (nie blokuje FC); bez deployu i pusha.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
Brak zarzutów i odpowiedzi w dispatchu; nic do rozstrzygnięcia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: brak pozycji).

## Tabela kryteriów końca (K1, K2, K3 z dispatchu + dopisek r2)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista 6 różnic z poleceniem odtworzenia i przyczyną plik:linia | Pomiar na bazie 1ffb780d1a: `node tools/dom-harness/run.mjs --pin-dir <pin>` → różnic=6: (1) mapLoadingOverlay formatCaughtError(null) @21 i (2) formatCaughtError(undefined) @21: pin „nieznany błąd (odrzucone null/undefined)” vs v2 „nieznany błąd (brak wartości błędu)”, wpis rejestru mlo-unknown-error; (3) saveLoadDialog showLoadGameDialog(pusto) @3184 i (4) showLoadGameDialog(3 sloty) @3184: tekst ostrzeżenia IndexedDB, wpis rejestru sld-idb-warning; (5) minimapHud createMinimapHud(data) @8105 i (6) createMinimapHud(data+layers) @8740: różnica sekwencji wywołań canvas 2D (pin: fillRect/beginPath pikseli mapy; v2: drawImage({},0,0) z frame.base, src/ui/minimapHud.ts:315). Przyczyna plik:linia dla 1–4: rejestr tools/i18n-web-divergence.json (wpisy mlo-unknown-error, sld-idb-warning); dla 5–6: src/ui/minimapHud.ts:315 vs gra/src/ui/minimapHud.ts:250–256 (strona pin). | spełnione (lista 6 różnic, polecenie i przyczyny podane; dokładną przyczynę minimapHud uznaję za wskazaną na poziomie plik:linia, nie za naprawioną) |
| K2a: naprawa błędów harnessu w allowliście | Na 237d4bcae8: różnica tekstowa 1–4 zwolniona przez approved-text.mjs z rejestru (pary z pl, webValue != value), odstepstwa_tekstu_zatwierdzone=2 (mapLoadingOverlay) i =2 (saveLoadDialog), różnice=0 w obu modułach. Zmiany tylko w allowliście (9 plików). | spełnione |
| K2b: zatwierdzone odstępstwa tylko przez rejestr | Zwolnienie działa wyłącznie przez wpisy pl z tools/i18n-web-divergence.json; gałąź nie zmienia rejestru (brak diffa tego pliku względem 1ffb780d1a). node --test tools/k-odstepstwa.test.mjs: 12/12 pass. | spełnione |
| K2c: różnice portu od weba poza allowlistą nazwane i z właścicielem | Pozostałe 2 różnice (minimapHud, canvas-log) leżą w src/ui/minimapHud.ts, poza allowlistą. Nazwane w K1. Właściciel nie został wskazany w dispatchu ani w dostępnym mi materiale bez czytania katalogu raportów (czego nie robię z polecenia). | niespełnione w części: właściciel do wskazania (uwaga, nie blokuje) |
| K3: tools/*.test.mjs, check-dom-harness-ci, npm run check zielone | node --test tools/*.test.mjs: 22/22 pass; check-dom-harness-ci: ok (exit 0); npm run check: exit 0. | spełnione |
| K3 mutacja czerwieni | Mutacja 1 i 2 na approved-text.mjs: helpers test 1 fail każda; plik przywrócony kopią; po przywróceniu 7/7 pass. | spełnione |
| dopisek r2: literał 156 usunięty, test rejestru zielony | git show 237d4bcae8 -- tools/dom-harness-run-helpers.test.mjs: usunięto literał 156; tekst testu „każdy wpis pl z odstępstwem daje parę”; helpers 7/7 pass. | spełnione |
| dopisek r2: merge wip, merge-tree | origin/rust-port-wip/civ3-claude-20261220 = 1ffb780d1a, zawarty w HEAD; git merge-tree --write-tree HEAD wip: czysto (no-op). | spełnione |
| dopisek r2: wszystkie frontend-v2 testy | src/**/*.test.mjs 72/72 pass; tools/*.test.mjs 22/22 pass. | spełnione |

Kryteria niemierzalne: brak. Uwaga o zakresie: lista 6 różnic została zweryfikowana przez pomiar harnessu na bazie, a nie przez czytanie raportów FC D6 53+54 (katalog raportów poza zakresem tej oceny).

## Ustalenia (uwagi, bez poprawki przed integracją)
1. Dwie różnice minimapHud (createMinimapHud data / data+layers) pozostają w harnessie na obu stanach. Są to różnice wywołań canvas 2D (rejestrator), nie pikseli (NIE_ZMIERZONO w harnessie). Gałąź ich nie rusza, co jest zgodne z allowlistą. Wymagane: nazwać właściciela portu minimapHud w raporcie orchestratora i zdecydować, czy to odstępstwo zatwierdzić w rejestrze, czy naprawić w src/ui/minimapHud.ts (poza tym tematem).
2. Zwolnienie tekstu jest dosłownym dopasowaniem substringu (udokumentowane w approved-text.mjs). Każdy string zawierający parę webValue→value jest zwolniony we wszystkich modułach. Akceptowalne dla tego tematu, ale warto mieć na uwadze przy kolejnych wpisach rejestru.

## Ocena
PASS-WITH-NOTES: defenseNeeded=false. Cel tematu (przyczyna i naprawa albo lista 6 różnic) jest spełniony: 4 z 6 różnic zwolnione przez rejestr z udokumentowaną przyczyną, 2 pozostałe nazwane z plik:linia. Testy, bramki i mutacje są zielone na 237d4bcae8. Uwagi z pkt 1 dotyczą właściciela, nie wady kodu tematu.

DEPLOY/PUSH: NIE WYKONANO. Nie merge'owano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri, nie użyto cargo.
