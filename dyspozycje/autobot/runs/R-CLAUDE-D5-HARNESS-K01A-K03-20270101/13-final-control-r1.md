# 13-final-control-r1 — R-CLAUDE-D5-HARNESS-K01A-K03-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K01A-K03-20270101
GOAL: Poz. 169: naprawić czerwone run-k01a i run-k03-units (pozostałość D5-144) albo nazwać przyczynę i właściciela.
ZMIANY/COMMIT: stan 1e378fab97d96ecac0911f05cbda02d6e28204e5 (gałąź claude-wip/d5-k01a), 3 commity od bazy 6ffc27538e (merge-base zweryfikowany). Diff 10 plików, 157+/20-. Wszystkie w allowliście (src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, tools/bramki-przed-push.map.json, katalog runu). Brak zmian w gra/, src/ui/**, locales/**, WERSJE.md, REJESTR-RUST.md, i18n-web-divergence.json. Brak zmian w Rust, więc cargo nie uruchamiano i nie ma katalogu target do usunięcia. git diff --check: rc=0.
TESTY: patrz tabela kryteriów poniżej.
BLOKADY: K1 nie zmierzone przez FC (szczegóły w tabeli). Poza tym brak.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora po Final Control (bez deployu i pusha). Opcjonalnie: doprecyzować K1 w raporcie Operatora (przyczyna plik:linia).
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów

1. frontend-v2.yml (komentarz nad krokiem K-series) — NAPRAW. Stan 1e378fa: komentarz dopisuje wyjątek dla run-k03-units i run-k01a na web 9b019a7d8 (linie ok. 244-246). actionlint rc=0.
2. run-k03-units.mjs:36 — NAPRAW. Komunikat użycia mówi „z 9b019a7d8”. Plik uruchamia się (node --check przez pełny przebieg rc=0).
3. run-k01a.mjs:111 — NAPRAW. Komunikat: „markers 86d510c66 or 9b019a7d8 — --sel-pin-dir ... is required”. Bramka języka: 0 trafień w tej linii. Nie blokuje.
4. k-odstepstwa.mjs:30 (klucz 'kcs-zdrowie-dodaje-do-wzrost') — ODDAL. Klucz jest identyczny w: src-tauri/frontend-v2/tools/i18n-web-divergence.json:1451 (wpis rejestru), src-tauri/frontend-v2/src/ui/cityPanel/k03-cards.ts:129 (wywołanie tx). Zmiana klucza zerwałaby zgodność z rejestrem. Bramka języka: 0 trafień, 1 ostrzeżenie nieblokujące na tej linii (słowo „dodaje” jako fragment identyfikatora). Uwaga nie do naprawy bez zmiany rejestru i kodu portu, które są poza zakresem tematu. Nit w odpowiedzi: ścieżka rejestru podana bez prefiksu src-tauri/frontend-v2/.
5. k-odstepstwa.mjs:3-4 (nagłówek, „pin 07d2fbd72”) — NAPRAW. Nagłówek przepisany bez wskazania starego pinu. grep „07d2fbd72” w pliku: brak trafień (rc=1).

## Tabela kryteriów końca (K1-K3, dispatch + dopiski rundy 1)

Pomiary wykonane na świeżym worktree FC (detached 1e378fab97), po `npm ci` w src-tauri/frontend-v2. Piny: edb8fb56115e9dec0a58614dfb23ca6173d60c9a oraz 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (repin-ui3-9b019a7d wg web-pins.sh), archiwum git gra/src gra/data.

K1 (przyczyna plik:linia dla każdego czerwonego harnessu) — NIE MIERZALNE przez FC. Powód: przyczyny są zapisane w raporcie Operatora (10-operator-r1.md), a zadanie FC zakazuje czytania katalogu raportów. Nie orzekam o K1.

K2.a Harnessy K01A i K03 zielone na pinie web 9b019a7d8 (kroki CI, te same argumenty):
- `node tools/dom-harness/run-k03-units.mjs --pin-dir <web9b>` → rc=0, „asercji=34 roznic=0 jsdomErrors=0”. Spelnione.
- `node tools/dom-harness/run-k01a.mjs --pin-dir <web9b> --sel-pin-dir <edb8>` → rc=0, „WYNIK: ZIELONE (A,B,C,D,S,T,I,V,E,F)”. Spelnione.
- Brak komunikatu o martwych wpisach odstępstw w logu run-k03-units. Spelnione.

K2.b Pozostałe K-series w tym samym kroku CI nadal zielone:
- run-k03 → rc=0, roznic=0. run-k02-breakdown → rc=0, różnic=0. run-k02-units → rc=0, roznic=0. run-k04-units → rc=0, ROZNICA=0 (ROZNICA_ZALOZONA=1, exit=0). run-k04-units-b2 → rc=0, ROZNICA=0. Spelnione.

K2.c Wyjątki usunięte z dom-harness-ci-exceptions.json:
- diff: usunięte wpisy run-k01a.mjs i run-k03-units.mjs. `node tools/check-dom-harness-ci.mjs` → rc=0, „ok; harness files reached from CI: 64”. Spelnione.

K2.d Wpięcie w CI przez run-logged.sh:
- frontend-v2.yml: dwa nowe kroki (dom-k03-units, dom-k01a) przez run-logged.sh, z web9b_dir z `web-pins.sh sha repin-ui3-9b019a7d`. actionlint frontend-v2.yml → rc=0. Spelnione.

K2.e Bramka w tools/bramki-przed-push.map.json:
- wpis frontend-v2-harnesy-k zawiera run-k03-units i run-k01a z pinem 9b019a7d8; JSON parsuje się (node require rc=0); dopisane rozbieżności dla obu kroków. Spelnione.

K2.f Port 1:1 poza rejestrem odstępstw:
- Odstępstwa tylko z k-odstepstwa.mjs (klucze z rejestru i18n-web-divergence.json, nieruszonego). REJESTR-RUST.md i rejestr nie zmienione w diffie. Wynik zielony (K2.a). Spelnione w zakresie pomiaru (roznic=0).

K3.a tools/**/*.test.mjs i src/**/*.test.mjs (108 plików, bez check-frontend-ci-paths.test.mjs, jak w bramce frontend-v2-testy-node):
- `node --test <pliki>` → rc=0, tests 1057, pass 1050, fail 0, skipped 7. Spelnione. Uwaga: nie uruchamiałem bramki w formie z sondą NODE_OPTIONS i `check-frontend-ci-paths.mjs --dynamic` (patrz „nie zmierzone”).

K3.b check-dom-harness-ci: rc=0; check-dom-harness-ci.test.mjs → pass 22, fail 0. Spelnione.

K3.c actionlint: rc=0 dla zmienionego workflow. Spelnione.

K3.d Mutacja czerwieni:
- mutate-k03-units.mjs --pin-dir <web9b> → mutacji=16, wykrytych=16, niewykrytych=0, rc=0. Spelnione.
- mutate-k01a.mjs --pin-dir <web9b> --sel-pin-dir <edb8> → wykrytych 9/9, linia zielona: true, rc=0. Spelnione.

K3.e Bramka języka (tools/i18n/check-new-code-en.mjs --base 6ffc27538e --head HEAD):
- „new-code-en: 0 hit(s); 1 warning(s); 56 in-scope added line(s) in 6 file(s) checked”, rc=0. 0 trafień. Spelnione. Ostrzeżenie: k-odstepstwa.mjs:30 (patrz zarzut 4).

K3.f Hygiena: git diff --check 6ffc27538e HEAD → rc=0. Spelnione.

## Nie zmierzone

- K1 (przyczyny plik:linia): powód jak wyżej (raport Operatora poza zakresem czytania FC).
- Bramka frontend-v2-testy-node w pełnej formie (NODE_OPTIONS z sondą check-frontend-ci-paths.probe.mjs oraz check-frontend-ci-paths.mjs --dynamic): nie uruchamiana. Powód: wymaga logu sondy z pełnego przebiegu; zakres zmian nie dotyka tych plików. Zwykły `node --test` na tych samych plikach jest zielony.
- Cargo/Tauri: nie dotyczy (DOMAIN INFRA, zero zmian w Rust; natywnej aplikacji nie uruchamiano).

## Uwagi (nie blokują integracji)

- Opis bramki frontend-v2-harnesy-k w tools/bramki-przed-push.map.json podaje „3,7 s wall” (czas sprzed repinu); nieweryfikowany pomiar, nit.
- Ostrzeżenie języka w k-odstepstwa.mjs:30 pozostaje (nieblokujące, klucz rejestru).
- Ścieżka rejestru w odpowiedzi 4 (tools/i18n-web-divergence.json) bez prefiksu src-tauri/frontend-v2/ — nit w odpowiedzi, nie w kodzie.

## Werdykt

PASS-WITH-NOTES. Pięć zarzutów rozstrzygniętych (4 NAPRAW, 1 ODDAL). Wszystkie mierzalne kryteria K2 i K3 spełnione na 1e378fab97. K1 nie zmierzone przez FC, wymienione osobno. defenseNeeded=false.
