STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 3/5 (obrona na zarzuty Evaluatora r3, runs/.../19-evaluator-r3.md; baza be5cdb06e)

ZMIANY/COMMIT:
  Commit obrony: a9121eb6600d16c22bce136823fefd0e290600bd (gałąź claude-wip/d5-odmiana-reszta, worktree tematu).
  Allowlista (4 pliki, git add konkretnych plików):
  - src-tauri/frontend-v2/src/controller/fieldPower.ts (komentarze: 16–20 helper, 26–28 klasa; komunikat bez zmiany)
  - src-tauri/frontend-v2/src/controller/fieldPower.test.mjs (+1 test: formy liczby jednostek)
  - src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs (K3 przepisany, 377–421; usunięta martwa funkcja hasNumber)
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2c.mjs (nagłówek 4–17 i pole source ok. 814)
  Bez zmian: gra/, locales/, src/ui/, Rust, workflow, tools/i18n-web-divergence.json, expected-newgame-diffs.json, repin-*.json.
  Plik 19-evaluator-r3.md pozostaje nieśledzony (nie dodawany do commita). Ten raport (20-obrona-r3.md) też jest nieśledzony,
  żeby commit nie odwoływał się do własnego SHA.

ODPOWIEDZI NA ZARZUTY: patrz pole odpowiedzi w odpowiedzi strukturalnej (1–6, każdy z dowodem).

K7 (zarzut 1, D3): trzecie miejsce w interfejsie, kreator nowej gry
  Scena: krok 3 „Cywilizacja”, karta profilu rozwinięta (aria-expanded=true), przewinięta do .civ-matrix-profile-note (scrollIntoView block:center),
  liczba 93 (ng-matrix-note). Kod: src/ui/newGameFlow.ts:1409, locales/pl/newgame.ftl:78.
  Skrypt (poza repo): /tmp/claude-0/s/978716030049/scratchpad/k7c/run-k7-ng.mjs — kopia run-repin-ui2f.mjs, jedyna zmiana: przewinięcie dla scenariusza k3-cyw-profil-rozwiniety;
  ścieżki importów wskazują worktree. Uruchomienie: --web-dir /tmp/civ-newgame-pin-86d510c66 (pin z harness:newgame), --only k3-cyw-profil-rozwiniety.
  PRZED (web, pin 86d510c66):
    /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-web-1280x720.png
    /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-web-360x640.png
    odczyt: „93 wskaźników · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69”
  PRZED (port bazowy 405177390, git archive src + locales do /tmp/claude-0/s/978716030049/scratchpad/k7c/base):
    /tmp/claude-0/s/978716030049/scratchpad/k7c/png-base/k3-cyw-profil-rozwiniety-port-1280x720.png
    /tmp/claude-0/s/978716030049/scratchpad/k7c/png-base/k3-cyw-profil-rozwiniety-port-360x640.png
    PNG równe webowi (harness: różnic=0), czyli baza = web.
  PO (port WIP, a9121eb66; ponowny render po commicie):
    /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-port-1280x720.png
    /tmp/claude-0/s/978716030049/scratchpad/k7c/png/k3-cyw-profil-rozwiniety-port-360x640.png
    odczyt: „93 wskaźniki · mediana wszystkich 15 cywilizacji · aktywne domyślnie: 69”
  Obejrzane narzędziem Read: wszystkie cztery pliki. Napis w kadrze w obu rozmiarach (1280×720 ok. y=385; 360×640 ok. y=368).
  Zmiana widoczna tylko w tekście liczebnika; układ bez zmian. Uwaga poza zakresem: w 360×640 nagłówek „MENU GŁÓWNE” nachodzi na tytuł
  „THE GAME” zarówno w webie, jak i w porcie (wspólne zachowanie układu, nie ta runda).
  Wraz z dwoma wcześniejszymi zrzutami (armia, praca: karta imperium Rzym, liczby 2 i 3) są trzy różne miejsca interfejsu, przed i po.
  Uwaga do wyniku surowego porównania: `run-k7-ng.mjs` bez --expected kończy się kodem 1, bo porównuje surowo; 4 różnice (DOM i PIX,
  1280 i 360) to wyłącznie ng-matrix-note, zgodnie z wpisem expected-newgame-diffs.json.

TESTY (po ostatniej zmianie kodu, commit a9121eb66; wszystkie RC=0, logi w /tmp/claude-0/s/978716030049/scratchpad/obrona-r3-gates2/logs/):
  - npm run check: RC 0
  - npm run test:i18n: RC 0
  - npm run harness:i18n: RC 0
  - npm run typecheck:harness: RC 0
  - npm run harness:i18n:mutate: RC 0
  - npm run typecheck: RC 0
  - npm run harness:mapa-duza: RC 0
  - npm run harness:newgame: RC 0; oczekiwane=139 (ODMIANA_LICZEBNIKA=12), known_bug=6, nieoczekiwane=0, nieaktualne=0
  - node --test wszystkich *.test.mjs (46 plików, przepis z frontend-v2.yml): 361 testów, 361 pass, 0 fail (wcześniej 360; +1 test fieldPower)
  - git diff --check: czysto
  - Pierwszy przebieg bramki (przed korektą zarzutu 4) dał 1 fail: localizedError.test.mjs:52 „every controller error …”
    (logi: /tmp/claude-0/s/978716030049/scratchpad/obrona-r3-gates/logs/node-test-all.log). Zmiana została cofnięta, patrz odpowiedź 4.
  - K3 nowy: node --test tools/i18n-plural-odmiana.test.mjs: 5/5 pass (K1, K4, K3 x2, mutacja K1).
  - Cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie powstał.
  - Tymczasowe katalogi harnessów (TMPDIR) usunięte po bramkach; zostały logi i PNG w scratchpadzie.

BLOKADY:
  1. Zarzut 2 (trailer atrybucji) wymaga decyzji orkiestratora; kod i historia nietknięte (patrz odpowiedź 2).
  2. K8 (CI na gałęzi): NIE WYKONANO, po pushu przez dział (D5).
  3. ui2f (99 → 118) nie jest bramką (D2), bez zmian w tej rundzie.
  Pozostałe: brak.

RUNDY: 3/5 (obrona r3 wykonana; następna: Evaluator r4 z tym samym ID, potem Final Control).
NASTĘPNY KROK: Evaluator r4 sprawdza poprawki 1, 3, 4, 5, 6 i dowody PNG; orkiestrator rozstrzyga zarzut 2.
  Bez integracji i bez pusha przez operatora.
DEPLOY/PUSH: NIE WYKONANO
